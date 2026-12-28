import {addLine, detectLines, missedLines} from './comic-lines.mjs';
import {isAndroidNative} from './native-android.mjs';
import {nativeComicPlugin,scanNativeComic} from './native-comic-ocr.mjs';
import {createWarmWorkerPool} from './ocr-worker-pool.mjs';
import {nearestBubble} from './hit-test.mjs';
import {boostComicContrast, comicDetailRegion, comicPageRegions, comicTextScore, comicWords,
  joinComicParagraphs, mergeComicRegions, recoverShortLine, sameComicWord} from './comic-ocr.mjs';
import {bookLanguage,japaneseWords, languages, verticalJapaneseGroups} from './languages.mjs';
import {getDocument, GlobalWorkerOptions, PDFDataRangeTransport, Util} from './vendor/pdf.min.mjs';

const vendor = new URL('./vendor/', import.meta.url);
GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.mjs', vendor).href;
const chunk = 256 * 1024;

class LocalPdf extends PDFDataRangeTransport {
  constructor(blob, initial) {
    super(blob.size, initial, false, null);
    this.blob = blob;
  }
  requestDataRange(begin, end) {
    const blob = this.blob;
    if (!blob) return;
    blob.slice(begin, end).arrayBuffer().then(buffer => {
      if (this.blob) this.onDataRange(begin, new Uint8Array(buffer));
    }).catch(error => {
      if (this.blob) this.onError(error);
    });
  }
  abort() { this.blob = null; }
}

export async function openPdf(blob) {
  // Small local PDFs benefit from a single transfer instead of repeated slices
  // through Android's WebView/IndexedDB boundary. Keep large files range-based.
  const nativeSmall=isAndroidNative() && blob.size<=24*1024*1024;
  const initial = new Uint8Array(await blob.slice(0, nativeSmall?blob.size:Math.min(chunk,blob.size)).arrayBuffer());
  const options = {isEvalSupported:false,disableAutoFetch:true,disableStream:true,rangeChunkSize:chunk,
    ...(isAndroidNative()?{canvasMaxAreaInBytes:64*1024*1024}:{})};
  if (blob.size > chunk && !nativeSmall) {
    const range = new LocalPdf(blob, initial);
    const task = getDocument({range, ...options});
    const promise = new Promise((resolve, reject) => {
      range.onError = reject;
      task.promise.then(resolve, reject);
    });
    try { return await promise; } catch (error) {
      await task.destroy();
      throw error;
    }
  }
  const task = getDocument({data: initial, ...options});
  try { return await task.promise; } catch (error) {
    await task.destroy();
    throw error;
  }
}

// Safari/WebKit versions without ReadableStream's async iterator cannot use
// PDF.js getTextContent(), which internally uses `for await ... of`.
// Read the same public PDF.js stream with its standard reader instead.
async function readPdfTextContent(pg) {
  if(typeof ReadableStream.prototype[Symbol.asyncIterator]==='function'||!pg.streamTextContent||await pg.getXfa?.())return pg.getTextContent();
  const reader=pg.streamTextContent().getReader();
  const content={items:[],styles:Object.create(null),lang:null};
  try{
    while(true){
      const {done,value}=await reader.read();if(done)break;
      content.lang??=value.lang;
      Object.assign(content.styles,value.styles);
      content.items.push(...value.items);
    }
  }finally{reader.releaseLock();}
  return content;
}

export async function nativeText(pg, language = 'de') {
  if (pg.groups) return {page:pg.pageNumber,method:'epub-text',groups:pg.groups};
  if (!pg.getTextContent || language === 'ja-vertical' || language === 'en-comic') return null;
  const vp = pg.getViewport({scale: 1});
  const content = await readPdfTextContent(pg);
  const measure = document.createElement('canvas').getContext('2d');
  const groups = [];
  let words = [];
  let currentY, previousHeight;
  const flush = () => {
    if (words.length) groups.push({kind: 'paragraph', words});
    words = [];
  };
  for (const item of content.items) {
    if (!item.str?.trim() || item.dir === 'ttb') continue;
    const transform = Util.transform(vp.transform, item.transform);
    const size = Math.hypot(transform[2], transform[3]);
    const width = Math.abs(item.width);
    if (!size || !width || Math.abs(transform[1]) > Math.abs(transform[0]) * .15) continue;
    const [, , , , left, baseline] = transform;
    const y = Math.max(0, (baseline - size * .85) / vp.height);
    if (currentY !== undefined && Math.abs(y - currentY) > size * .7 / vp.height) {
      if (language === 'de' || y < currentY || y - currentY > previousHeight * 1.8) flush();
    }
    currentY = y;
    previousHeight = size / vp.height;
    const tokens = [];
    // Match PDF.js font metrics, then scale advances to the exact PDF run width.
    const style = content.styles[item.fontName];
    measure.font = '100px ' + (style?.fontFamily || 'sans-serif');
    const runs = item.str.match(/\s+|\S+/gu).map(text => ({text, advance:measure.measureText(text).width || text.length}));
    const total = runs.reduce((n,run)=>n+run.advance,0);
    let cursor = 0;
    for (const {text,advance} of runs) {
      const start = cursor;
      cursor += advance;
      if (!text.trim()) continue;
      const x = Math.max(0, (left + width * (item.dir === "rtl" ? total-cursor : start) / total) / vp.width);
      const w = Math.min(1 - x, width * advance / total / vp.width);
      const h = Math.min(1 - y, size / vp.height);
      if (w > 0 && h > 0) tokens.push([text, x, y, w, h, 85]);
    }
    words.push(...(['ja','zh'].includes(bookLanguage(language)) ? japaneseWords(tokens,false,bookLanguage(language)) : tokens));
    if (language === 'de' && item.hasEOL) flush();
  }
  flush();
  return groups.length ? {page: pg.pageNumber, method: 'pdf-text-v2', groups} : null;
}

let engineScript;
const nativeWorkers=createWarmWorkerPool();
export const nativeOcrStats=()=>nativeWorkers.stats();
export const releaseNativeOcr=()=>nativeWorkers.close();
if(typeof document!=='undefined') document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='hidden')releaseNativeOcr();
});
export function ocrJob(pg, onProgress, language = 'de', region, tapPoint, preferNative = true) {
  let worker, lease, render, nativeComic, rejectCancel, cancelled = false, succeeded=false, cancelError,deadlineTimer;
  const native=isAndroidNative();
  const began=performance.now(),boundedTap=Boolean(region&&tapPoint),maxPasses=boundedTap?(native?9:16):Infinity;
  let renderMs=0,recognizeMs=0,setupMs=0,passes=0,renders=0;
  const checkedRows=[];
  const cancellation = new Promise((_, reject) => { rejectCancel = reject; });
  const canvas = document.createElement('canvas');
  const requireActive = () => {
    if (cancelled) throw cancelError||new DOMException('OCR cancelled', 'AbortError');
  };
  function stopJob(error){
    if(cancelled)return;
    cancelled=true;cancelError=error;clearTimeout(deadlineTimer);
    rejectCancel(error);
    render?.cancel();
    if(nativeComic)void Promise.resolve(nativeComic.cancel?.()).catch(()=>{});
    if(lease){nativeWorkers.release(lease,false);lease=null;worker=undefined;}
    else if(worker){void worker.terminate();worker=undefined;}
    canvas.width=canvas.height=0;
  }
  if(boundedTap)deadlineTimer=setTimeout(()=>stopJob(new DOMException('OCR timed out','TimeoutError')),native?14000:42000);
  const promise = (async () => {
    const bounds=pg.getViewport({scale:1});
    if(preferNative && native && region && tapPoint && (language==='en-comic'||language==='en'&&bounds.height/bounds.width>=5)){
      nativeComic=nativeComicPlugin();
      if(nativeComic){
        try {
          const result=await scanNativeComic(pg,region,tapPoint,nativeComic,requireActive,value=>render=value,onProgress);
          requireActive();
          if(result){succeeded=true;return result;}
        }catch(error){requireActive();if(error?.name==='TimeoutError')throw error;} // Bounded local fallback, never send an image.
        finally{nativeComic=null;}
      }
    }
    engineScript ||= new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL('tesseract.min.js', vendor).href;
      script.onload = resolve;
      script.onerror = () => {
        engineScript = undefined;
        script.remove();
        reject(new Error('OCR engine unavailable'));
      };
      document.head.append(script);
    });
    await engineScript;
    requireActive();
    const base = pg.getViewport({scale: 1});
    const comic = language === 'en-comic' || (language === 'en' && ((!native&&Boolean(region)) || base.height/base.width>=5));
    const vertical = language === 'ja-vertical';
    const locale=bookLanguage(language),cjk=['ja','zh','ko'].includes(locale);
    const tall=base.height/base.width>=5;
    const report=event=>{
      if(!cancelled && event.status==='recognizing text')onProgress(event.progress);
    };
    const create=logger=>globalThis.Tesseract.createWorker(languages[language],1,{
      workerPath:new URL('worker.min.js',vendor).href,
      // Let the pinned Tesseract 5.1.1 detector choose SIMD or its fallback
      // from native-only local assets; Web keeps its original exact core.
      corePath:native?vendor.href.replace(/\/$/,''):new URL('tesseract-core-lstm.wasm.js',vendor).href,
      langPath:vendor.href.replace(/\/$/,''),
      gzip:!native,workerBlobURL:false,cacheMethod:'none',logger
    });
    const setupStart=performance.now();
    lease=await nativeWorkers.acquire(languages[language],create,report);worker=lease.worker;
    setupMs=performance.now()-setupStart;
    requireActive();

    async function scan(area, focused = false, contrastOnly = false, singleLine = false, borders = []) {
      const {x, y, w, h} = area || {x: 0, y: 0, w: 1, h: 1};
      const maxPixels = comic ? (focused ? (native?1700:1450) : 2800) : 1950;
      const scale = Math.min(singleLine ? (area?.short ? 88 : 64)/(base.height*h) : area ? 9 : comic ? 4 : 2.5,
        maxPixels / Math.max(base.width * w, base.height * h));
      const vp = pg.getViewport({scale});
      const pad = area ? 12 : 0;
      canvas.width = Math.ceil(vp.width * w) + 2 * pad;
      canvas.height = Math.ceil(vp.height * h) + 2 * pad;
      const context = canvas.getContext('2d', comic ? {willReadFrequently:true} : undefined);
      const renderStart=performance.now();
      render = pg.render({canvasContext: context, viewport: vp,
        transform: [1, 0, 0, 1, pad - vp.width * x, pad - vp.height * y]});
      await render.promise;
      renderMs+=performance.now()-renderStart;renders++;
      requireActive();
      if (pad) {
        // PDF.js can paint past the selection. Keep the OCR border clear.
        context.fillStyle = '#fff';
        context.fillRect(0, 0, canvas.width, pad);
        context.fillRect(0, canvas.height-pad, canvas.width, pad);
        context.fillRect(0, 0, pad, canvas.height);
        context.fillRect(canvas.width-pad, 0, pad, canvas.height);
      }

      const detection = comic && !singleLine && !contrastOnly
        ? detectLines(canvas, {x,y,w,h}, pad) : {regions:[], borders};
      if(boundedTap&&comic&&!singleLine)checkedRows.push(...detection.regions);
      for (const [left,top,right,bottom,edge] of detection.borders) {
        context.strokeStyle='#fff';
        context.lineWidth=2*edge*vp.width;
        context.strokeRect(pad+(left-x)*vp.width,pad+(top-y)*vp.height,
          (right-left)*vp.width,(bottom-top)*vp.height);
      }
      const psm = singleLine ? '7' : vertical ? (focused ? '5' : '3') : focused ? '6' : comic ? '3' : native?'6':null;
      await worker.setParameters({tessedit_pageseg_mode: psm || '3'});
      requireActive();
      function boxFor(text, {x0,y0,x1,y1}, confidence) {
        const left = Math.max(x, x + (x0 - pad) / vp.width);
        const top = Math.max(y, y + (y0 - pad) / vp.height);
        const right = Math.min(x + w, x + (x1 - pad) / vp.width);
        const bottom = Math.min(y + h, y + (y1 - pad) / vp.height);
        return text && right > left && bottom > top ? [[text, left, top,
          right - left, bottom - top, Math.max(0, Math.round(confidence))]] : [];
      }
      const lineBoxes = (line,tentative=false) => {
        const words = comic ? comicWords(line.words, canvas.width, canvas.height, focused || canvas.width > canvas.height * 2.5, Boolean(singleLine),tentative) : line.words;
        return words.flatMap(word => {
          const text = word.text.trim();
          if (vertical && word.symbols?.length && word.symbols.map(symbol => symbol.text).join('') === text) {
            const symbols = word.symbols.flatMap(symbol => boxFor(symbol.text, symbol.bbox, word.confidence));
            if (symbols.length === word.symbols.length) return symbols;
          }
          return boxFor(text, word.bbox, word.confidence);
        });
      };
      const shortPasses=[];
      async function readGroups() {
        if(passes>=maxPasses)return [];
        const readStart=performance.now();passes++;
        const {data} = await worker.recognize(canvas, {}, {blocks: true});
        recognizeMs+=performance.now()-readStart;
        requireActive();
        const blocks = data.blocks || [{paragraphs: data.paragraphs || []}];
        const boxesFor = (tentative=false) => blocks.flatMap(block => vertical
          ? verticalJapaneseGroups(block.paragraphs.flatMap(paragraph => paragraph.lines.map(line=>lineBoxes(line,tentative))))
          : block.paragraphs.map(paragraph => ({kind:'paragraph', words: paragraph.lines.flatMap(line => {
            const boxes = lineBoxes(line,tentative);
            return ['ja','zh'].includes(locale) ? japaneseWords(boxes,false,locale) : boxes;
          })}))).filter(group => group.words.length);
        // Tentative low-confidence results are never returned directly. They
        // are limited to a geometrically supported short-line rescue crop.
        if(comic && singleLine && area?.short)shortPasses.push(boxesFor(true));
        return boxesFor();
      }
      let groups = contrastOnly ? [] : await readGroups();
      if((comic||cjk||native) && focused && !singleLine && !groups.length){
        await worker.setParameters({tessedit_pageseg_mode:'11'});
        groups=await readGroups();
      }
      const firstWords=groups.flatMap(g=>g.words);
      const strongNativeScan=native && firstWords.length>=3 &&
        firstWords.every(word=>word[5]>=88) && !missedLines(detection.regions,groups).length;
      const usedContrast = comic && (contrastOnly || (focused && !singleLine && !strongNativeScan) || (singleLine && area?.short) || !groups.length);
      if (usedContrast) {
        boostComicContrast(context, canvas.width, canvas.height);
        const contrast = await readGroups();
        if (comicTextScore(contrast) > comicTextScore(groups)) groups = contrast;
      }
      if (comic && singleLine && !groups.length) {
        for (const psm of ['13','6']) {
          await worker.setParameters({tessedit_pageseg_mode:psm});
          groups=await readGroups();
          if(groups.length)break;
        }
      }
      if(!groups.length && shortPasses.length>=2)groups=recoverShortLine(shortPasses);
      return {groups, usedContrast, retries:missedLines(detection.regions,groups), borders:detection.borders};
    }

    // A tight native fallback used to return a plausible partial paragraph
    // before checking the original neighborhood. Always scan the broad
    // source crop first; the bounded targeted passes below supplement it.
    const areas = (comic||tall) && !region ? comicPageRegions(base.width, base.height) : [region];
    let groups = [];
    for (const area of areas) {
      let {groups: found, usedContrast, retries, borders} = await scan(area, Boolean(region));
      // A contrast fallback can recover only one line of a crowded bubble.
      // Zoom in around a reliable line and keep the result if it adds text there.
      const detail = comic && !region && usedContrast && comicDetailRegion(found);
      if (detail) {
        const {groups: enlarged} = await scan(detail, true, true);
        const matching = enlarged.filter(group =>
          found[0].words.every(word => group.words.some(candidate => sameComicWord(word, candidate))));
        if (matching.some(group => group.words.length > found[0].words.length)) found = matching;
      }
      for (const crop of retries.slice(0, areas.length>1 ? 2 : 5)) {
        if(passes>=maxPasses)break;
        const rescan = await scan(crop, true, false, true, borders);
        for (const line of rescan.groups) addLine(found, line);
      }
      // On a phone, a tap neighbourhood can span almost the full strip.
      // Read its central bubble again at higher effective resolution, and
      // merge complementary words instead of discarding the first scan.
      if(comic && region && passes<maxPasses && (region.w>.7 || region.h*base.height>base.width*.42)) {
        const w=Math.min(region.w,.62),h=Math.min(region.h,.36*base.width/base.height);
        if(w<region.w*.95 || h<region.h*.95) {
          const tight={x:region.x+(region.w-w)/2,y:region.y+(region.h-h)/2,w,h};
          const refined=await scan(tight,true);
          for(const group of refined.groups)addLine(found,group);
          for(const crop of refined.retries.slice(0,3)){
            if(passes>=maxPasses)break;
            const rescan=await scan(crop,true,false,true,refined.borders);
            for(const line of rescan.groups)addLine(found,line);
          }
        }
      }
      if (comic) found.sort((a,b)=>a.words[0][2]-b.words[0][2]);
      groups = mergeComicRegions(groups, found);
    }
    const method = comic ? (native?'eng-comic-ocr-v10':'eng-comic-ocr-v6') : languages[language] + '-ocr';
    const result={page:pg.pageNumber,method,groups:comic?joinComicParagraphs(groups,base.height/base.width):groups};
    if(boundedTap&&comic){
      const hit=nearestBubble(result,tapPoint,language),selected=hit&&result.groups[hit.g];
      let missingRows=0,clipped=false,uncertainWords=0;
      if(selected){
        const left=Math.min(...selected.words.map(w=>w[1])),right=Math.max(...selected.words.map(w=>w[1]+w[3]));
        const top=Math.min(...selected.words.map(w=>w[2])),bottom=Math.max(...selected.words.map(w=>w[2]+w[4]));
        const lh=Math.max(...selected.words.map(w=>w[4]));
        clipped=left-region.x<region.w*.035||region.x+region.w-right<region.w*.035||
          top-region.y<region.h*.035||region.y+region.h-bottom<region.h*.035;
        const relevant=checkedRows.filter(row=>row.y<bottom+lh*2.2&&row.y+row.h>top-lh*2.2&&
          Math.min(right,row.x+row.w)-Math.max(left,row.x)>.45*Math.min(right-left,row.w));
        missingRows=missedLines(relevant,[selected]).length;
        uncertainWords=selected.words.filter(w=>w[5]<75).length;
      }
      const quality={complete:!!selected&&!clipped&&missingRows===0,clipped,isolated:false,missingRows,uncertainWords,
        disagreements:0,corrected:0,engine:'wasm',renderMs:Math.round(renderMs),recognizeMs:Math.round(recognizeMs),
        setupMs:Math.round(setupMs),prepMs:Math.max(0,Math.round(performance.now()-began-renderMs-recognizeMs-setupMs)),
        totalMs:Math.round(performance.now()-began),passes,renders,retries:Math.max(0,passes-1),expanded:false};
      result.quality=quality;if(selected)selected.quality=quality;
    }
    succeeded=true;
    return result;
  })().finally(() => {
    clearTimeout(deadlineTimer);
    canvas.width = canvas.height = 0;
    if(lease){nativeWorkers.release(lease,succeeded&&!cancelled);lease=null;worker=undefined;}
    else if(worker){void worker.terminate();worker=undefined;}
  });
  return {promise: Promise.race([promise, cancellation]), cancel() {
    stopJob(new DOMException('OCR cancelled','AbortError'));
  }};
}
