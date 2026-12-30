import {nearestBubble} from './hit-test.mjs';
import {comicOrderedWords,joinComicParagraphs,reconcileComicReadings,numericReadingConflict} from './comic-ocr.mjs';
import {detectLines,missedLines,suspectLines} from './comic-lines.mjs';

/** Find a closed, light or dark speech balloon containing or adjoining a tap.
 * No document data leaves the device. Pixels outside the balloon are masked.
 * A component touching the crop edge is not a safely isolated balloon. */
export function locateBubble(rgba, width, height, tx, ty, strict=false) {
  const size=width*height, luma=new Uint8Array(size);
  for(let i=0;i<size;i++)luma[i]=(rgba[4*i]*3+rgba[4*i+1]*6+rgba[4*i+2])/10;
  const stack=new Int32Array(size), seen=new Uint8Array(size);
  const candidates=[],clipped=[];
  const step=Math.max(2,Math.round(width*.012));
  const seeds=[[tx,ty]];
  for(let d=step;d<=step*5;d+=step)for(const [dx,dy] of [[d,0],[-d,0],[0,d],[0,-d],[d,d],[-d,d],[d,-d],[-d,-d]])seeds.push([tx+dx,ty+dy]);
  for(const [sx,sy] of seeds) {
    const x=Math.round(sx),y=Math.round(sy);
    if(x<1||y<1||x>=width-1||y>=height-1)continue;
    const start=y*width+x, dark=luma[start]<(strict?54:70);
    if(!dark&&luma[start]<(strict?215:185)||seen[start])continue;
    const qualifies=i=>dark?luma[i]<(strict?65:90):luma[i]>(strict?205:175);
    seen[start]=1;stack[0]=start;
    let end=1,count=0,left=width,right=0,top=height,bottom=0;
    const rowLeft=new Int32Array(height).fill(width),rowRight=new Int32Array(height).fill(-1);
    while(count<end) {
      const i=stack[count++],r=Math.floor(i/width),c=i-r*width;
      left=Math.min(left,c);right=Math.max(right,c);top=Math.min(top,r);bottom=Math.max(bottom,r);
      rowLeft[r]=Math.min(rowLeft[r],c);rowRight[r]=Math.max(rowRight[r],c);
      const add=j=>{if(!seen[j]&&qualifies(j)){seen[j]=1;stack[end++]=j;}};
      if(c>0)add(i-1);if(c<width-1)add(i+1);if(r>0)add(i-width);if(r<height-1)add(i+width);
    }
    const w=right-left+1,h=bottom-top+1;
    if(w<width*.15||h<height*.07||end<Math.max(300,size*.022)||end>w*h*.995||end<w*h*.30)continue;
    if(tx<left-4||tx>right+4||ty<top-4||ty>bottom+4)continue;
    const row=Math.min(bottom,Math.max(top,Math.round(ty)));
    if(tx<rowLeft[row]-step*2||tx>rowRight[row]+step*2)continue;
    const edges={left:left<2,right:right>=width-2,top:top<2,bottom:bottom>=height-2};
    const touches=Object.values(edges).filter(Boolean).length;
    if(touches){
      // A mostly uniform page background is not a clipped speech balloon.
      // A plausible tap-connected component touching one or two edges gets
      // exactly one wider crop attempt, never a falsely complete mask.
      if(touches<4&&end<size*.91)clipped.push({edges,score:end});
      continue;
    }
    // Preserve the actual shape (including concave corners). Flood the
    // complement from outside, keeping enclosed glyph holes. Erode the
    // balloon boundary slightly so outlines and artwork cannot become text.
    const filled=new Uint8Array(size);
    for(let i=0;i<end;i++)filled[stack[i]]=1;
    let tail=0,head=0;
    const exterior=i=>{if(filled[i]===0){filled[i]=2;stack[tail++]=i;}};
    for(let i=0;i<width;i++){exterior(i);exterior((height-1)*width+i);}
    for(let i=0;i<height;i++){exterior(i*width);exterior(i*width+width-1);}
    while(head<tail){
      const i=stack[head++],r=Math.floor(i/width),c=i-r*width;
      if(c>0)exterior(i-1);if(c<width-1)exterior(i+1);if(r>0)exterior(i-width);if(r<height-1)exterior(i+width);
    }
    const inside=new Uint8Array(size),edge=2;
    for(let r=top+edge;r<=bottom-edge;r++)for(let c=left+edge;c<=right-edge;c++){
      const i=r*width+c;
      if(filled[i]!==2&&[-edge,0,edge].every(dy=>[-edge,0,edge].every(dx=>filled[i+dy*width+dx]!==2)))inside[i]=1;
    }
    candidates.push({left,top,right:right+1,bottom:bottom+1,dark,inside,score:end});
  }
  const result={mask:candidates.sort((a,b)=>b.score-a.score)[0]||null,
    clipped:clipped.sort((a,b)=>b.score-a.score)[0]?.edges||null};
  // Thin antialiased outlines may leak at the ordinary threshold into a
  // similarly colored neighboring panel. Try a stricter threshold once
  // before spending the wider-crop retry. A truly open component remains
  // open; the fallback still needs a bounded shape around the user's tap.
  if(!strict&&!result.mask){
    const alternate=locateBubble(rgba,width,height,tx,ty,true);
    if(alternate.mask)return alternate;
  }
  return result;
}

/** Repair tiny breaks in a light balloon outline for geometry only. The
 * original, unmodified pixels still feed OCR; never alter the page image.
 * A 2px dark dilation on a <=720px preview closes thin printing gaps. */
export function repairLightBubble(rgba,width,height,tx,ty){
  const size=width*height,gray=new Uint8Array(size),horizontal=new Uint8Array(size),pixels=new Uint8ClampedArray(size*4);
  for(let i=0;i<size;i++)gray[i]=(rgba[4*i]*3+rgba[4*i+1]*6+rgba[4*i+2])/10;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x;let min=255;
    for(let xx=Math.max(0,x-2);xx<=Math.min(width-1,x+2);xx++)min=Math.min(min,gray[y*width+xx]);
    horizontal[i]=min;
  }
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    let min=255;for(let yy=Math.max(0,y-2);yy<=Math.min(height-1,y+2);yy++)min=Math.min(min,horizontal[yy*width+x]);
    const i=(y*width+x)*4;pixels[i]=pixels[i+1]=pixels[i+2]=min;pixels[i+3]=255;
  }
  const result=locateBubble(pixels,width,height,tx,ty);
  return result.mask&&!result.mask.dark?result.mask:null;
}

// Short ink notches at the edge can be part of a printed word (the
// lettering occasionally contacts or crosses the balloon outline). Close
// only vertically bounded gaps, never inflate the outer box or join an
// independent component. The text is still measured on original pixels.
export function fillBalloonNotches(mask,width){
  const inside=mask.inside.slice(),limit=Math.min(24,Math.max(3,Math.round((mask.bottom-mask.top)*.075)));
  for(let x=mask.left;x<mask.right;x++){
    let last=-1,run=0;
    for(let y=mask.top;y<mask.bottom;y++){
      if(!mask.inside[y*width+x])continue;
      if(last>=0&&y>last+1){
        if(y-last-1<=limit&&run>=3&&y+2<mask.bottom&&mask.inside[(y+1)*width+x]&&mask.inside[(y+2)*width+x])
          for(let row=last+1;row<y;row++)inside[row*width+x]=1;
        run=0;
      }
      run++;last=y;
    }
  }
  return {...mask,inside};
}

export function bubbleMask(rgba,width,height,tx,ty){
  return locateBubble(rgba,width,height,tx,ty).mask;
}

export function expandBubbleRegion(region,edges,aspect){
  const dx=Math.max(.10,region.w*.28),dy=Math.max(.16/aspect,region.h*.38);
  const x=Math.max(0,region.x-(edges.left?dx:0)),y=Math.max(0,region.y-(edges.top?dy:0));
  const right=Math.min(1,region.x+region.w+(edges.right?dx:0));
  const bottom=Math.min(1,region.y+region.h+(edges.bottom?dy:0));
  return right-x>region.w+1e-6||bottom-y>region.h+1e-6?{x,y,w:right-x,h:bottom-y}:null;
}

// A compact conservative shape map lets a later tap in the balloon margin
// (not directly on a letter) select the same group after scrolling or zoom.
export function bubbleGeometry(mask,region,pw,ph){
  const x=region.x+mask.left/pw*region.w,y=region.y+mask.top/ph*region.h;
  const w=(mask.right-mask.left)/pw*region.w,h=(mask.bottom-mask.top)/ph*region.h;
  const bands=[],height=Math.max(1,Math.ceil((mask.bottom-mask.top)/28));
  for(let a=mask.top;a<mask.bottom&&bands.length<64;a+=height){
    const b=Math.min(mask.bottom,a+height);
    let start=-1;
    for(let col=mask.left;col<=mask.right;col++){
      let inside=col<mask.right;
      for(let row=a;inside&&row<b;row++)inside=!!mask.inside[row*pw+col];
      if(inside&&start<0)start=col;
      if(!inside&&start>=0){
        bands.push([region.y+a/ph*region.h,region.y+b/ph*region.h,
          region.x+start/pw*region.w,region.x+col/pw*region.w]);
        start=-1;
      }
    }
  }
  return {x,y,w,h,bands:bands.slice(0,64)};
}

/** Tighten the masked OCR bitmap around dense ink, keeping a margin and
 * using the unthresholded luminance for recognition (punctuation matters). */
export function inkBounds(rgba,w,h){
  const rows=new Int32Array(h),cols=new Int32Array(w);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(rgba[(y*w+x)*4]<110)rows[y]++;
  const relevant=[];for(let y=0;y<h;y++)if(rows[y]>=Math.max(2,w*.0025))relevant.push(y);
  if(relevant.length<5)return null;
  for(const y of relevant)for(let x=0;x<w;x++)if(rgba[(y*w+x)*4]<110)cols[x]++;
  const xs=[];for(let x=0;x<w;x++)if(cols[x]>=Math.max(2,h*.0025))xs.push(x);
  if(xs.length<8)return null;
  const margin=Math.max(8,Math.round(Math.min(w,h)*.035));
  return {x:Math.max(0,xs[0]-margin),y:Math.max(0,relevant[0]-margin),
    right:Math.min(w,xs.at(-1)+1+margin),bottom:Math.min(h,relevant.at(-1)+1+margin)};
}
function canvasFor(w,h){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  return {canvas,ctx:canvas.getContext('2d',{willReadFrequently:true})};
}
function normalizedWords(words,area,width,height,pad=0){
  return words.flatMap(word=>{
    const {text,confidence,x0,y0,x1,y1}=word;
    const symbol=typeof text==='string'&&/^[*★☆!?….]+$/u.test(text);
    if(typeof text!=='string'||!(/[A-Za-z0-9]/.test(text)||symbol)||!Number.isFinite(confidence)||confidence<(symbol?50:35))return [];
    const x=Math.max(0,(x0-pad)/(width-2*pad)),y=Math.max(0,(y0-pad)/(height-2*pad));
    const right=Math.min(1,(x1-pad)/(width-2*pad)),bottom=Math.min(1,(y1-pad)/(height-2*pad));
    if(!(right>x&&bottom>y))return [];
    return [[text,area.x+x*area.w,area.y+y*area.h,(right-x)*area.w,(bottom-y)*area.h,Math.round(confidence)]];
  });
}
export function nativeComicGroups(words,area,width,height,pad,aspect,isolated){
  return groupMapped(normalizedWords(words,area,width,height,pad),aspect,isolated);
}
function groupMapped(mapped,aspect,isolated){
  // Tesseract sparse mode returns a reading order that can span independent
  // balloons; group geometrically instead of joining unrelated text.
  const groups=joinComicParagraphs(mapped.length?[{kind:'paragraph',words:mapped}]:[],aspect);
  if(!isolated)return groups;
  const joined=[];
  for(const group of groups){
    const previous=joined.at(-1);
    const top=Math.min(...group.words.map(w=>w[2])),bottom=previous&&Math.max(...previous.words.map(w=>w[2]+w[4]));
    const height=Math.max(...group.words.map(w=>w[4]));
    const left=Math.min(...group.words.map(w=>w[1])),right=Math.max(...group.words.map(w=>w[1]+w[3]));
    const oldLeft=previous&&Math.min(...previous.words.map(w=>w[1])),oldRight=previous&&Math.max(...previous.words.map(w=>w[1]+w[3]));
    if(previous&&top>=bottom-.2*height&&top-bottom<=height*1.35&&Math.min(right,oldRight)-Math.max(left,oldLeft)>.55*Math.min(right-left,oldRight-oldLeft))
      previous.words.push(...group.words);
    else joined.push(group);
  }
  return joined;
}
export function nativeComicPlugin(host=globalThis){
  return host.Capacitor?.isNativePlatform?.()&&host.Capacitor?.getPlatform?.()==='android'
    ? host.Capacitor?.Plugins?.ComicOcrNative : undefined;
}
let lastStats=null;
export const nativeComicStats=()=>lastStats;
export const setNativeComicStats=stats=>{lastStats=stats;};
export const nativeComicLimits=Object.freeze({maxPasses:5,maxRenders:2,deadlineMs:9500,maxSide:1400});

function polarityContrast(ctx,width,height,binary=false){
  const px=ctx.getImageData(0,0,width,height),hist=new Uint32Array(256);
  let edge=0,edgeCount=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const k=(y*width+x)*4,v=Math.round((3*px.data[k]+6*px.data[k+1]+px.data[k+2])/10);
    hist[v]++;
    if(x<3||y<3||x>=width-3||y>=height-3){edge+=v;edgeCount++;}
  }
  const total=width*height;
  const dark=edgeCount&&edge/edgeCount<110||hist.slice(0,110).reduce((a,b)=>a+b,0)>total*.55;
  let low=0,high=255,sum=0;
  for(;low<255;low++){sum+=hist[low];if(sum>=total*.015)break;}
  sum=0;
  for(;high>low;high--){sum+=hist[high];if(sum>=total*.015)break;}
  const span=Math.max(30,high-low);
  for(let i=0;i<px.data.length;i+=4){
    let v=(3*px.data[i]+6*px.data[i+1]+px.data[i+2])/10;
    v=Math.max(0,Math.min(255,(v-low)/span*255));
    if(dark)v=255-v;
    if(binary)v=v>=145?255:0;
    px.data[i]=px.data[i+1]=px.data[i+2]=v;
  }
  ctx.putImageData(px,0,0);
}

function punctuation(words,aspect){
  const ordered=comicOrderedWords(words,aspect),out=[];
  for(const word of ordered){
    if(/^[!?….]+$/u.test(word[0])){
      const old=out.at(-1);
      if(!old)continue;
      const gap=word[1]-old[1]-old[3],height=Math.max(word[4],old[4]);
      if(gap>=-old[3]*.2&&gap<=height*aspect*.75&&Math.abs(word[2]+word[4]/2-old[2]-old[4]/2)<=height*.65){
        const left=Math.min(old[1],word[1]),top=Math.min(old[2],word[2]);
        out[out.length-1]=[old[0]+word[0],left,top,Math.max(old[1]+old[3],word[1]+word[3])-left,
          Math.max(old[2]+old[4],word[2]+word[4])-top,Math.min(old[5],word[5])];
      }
    }else out.push(word);
  }
  return out;
}

/** A short mixed alpha/digit token or an uncertain digit group in a dialogue
 * is a *reason to remeasure*, not a spelling substitution. This independent
 * row construction preserves the surrounding words even when edge/glyph
 * projection fragments a highly stylized italic row. */
export function numericReviewRows(group,area,aspect){
  const words=group?.words||[];
  if(!words.some(a=>/[A-Za-z]/.test(a[0])))return [];
  const numeric=words.filter(a=>/\d/.test(a[0])&&a[5]<=90&&(
    /[A-Za-z]/.test(a[0])||/^0\d/.test(a[0])||a[5]<84));
  if(!numeric.length)return [];
  const lines=[];
  for(const a of words){const cy=a[2]+a[4]/2;if(!lines.some(l=>Math.abs(l.cy-cy)<.50*Math.max(l.h,a[4])))lines.push({cy,h:a[4]});}
  // When the whole short dialogue is available, use it for the two
  // context-preserving rereads. This can repair other nearby stylized
  // glyphs and avoids wasting separate passes on fragments of one line.
  if(lines.length>=2&&lines.length<=8){
    const heights=words.map(a=>a[4]).sort((a,b)=>a-b),lh=heights[Math.floor(heights.length/2)];
    const top=Math.min(...words.map(a=>a[2])),bottom=Math.max(...words.map(a=>a[2]+a[4]));
    const left=Math.min(...words.map(a=>a[1])),right=Math.max(...words.map(a=>a[1]+a[3]));
    if(bottom-top<lh*12){
      const x=Math.max(area.x,left-.36*lh*aspect),y=Math.max(area.y,top-.24*lh);
      const w=Math.min(area.x+area.w,right+.36*lh*aspect)-x,h=Math.min(area.y+area.h,bottom+.28*lh)-y;
      if(w>0&&h>0)return [{x,y,w,h,numeric:true,block:true}];
    }
  }
  const rows=[];
  for(const token of numeric.sort((a,b)=>a[5]-b[5])){
    const cy=token[2]+token[4]/2;
    if(rows.some(r=>cy>=r.y&&cy<=r.y+r.h))continue;
    const line=words.filter(a=>Math.abs(a[2]+a[4]/2-cy)<.50*Math.max(a[4],token[4]));
    const top=Math.min(...line.map(a=>a[2])),bottom=Math.max(...line.map(a=>a[2]+a[4]));
    const lh=bottom-top,left=Math.min(...line.map(a=>a[1])),right=Math.max(...line.map(a=>a[1]+a[3]));
    const x=Math.max(area.x,left-.32*lh*aspect),y=Math.max(area.y,top-.14*lh);
    const w=Math.min(area.x+area.w,right+.32*lh*aspect)-x,h=Math.min(area.y+area.h,bottom+.17*lh)-y;
    if(w>0&&h>0)rows.push({x,y,w,h,numeric:true});
  }
  return rows;
}

/** Undo a forward italic slant in a second OCR view; map each measured word
 * back into the original raster, keeping geometry stable for highlighting. */
export function unshearWords(words,shear,pad){
  if(!shear)return words;
  return words.map(word=>{
    const shift=shear*((word.y0+word.y1)/2-pad);
    return {...word,x0:word.x0-shift,x1:word.x1-shift};
  });
}

export async function scanNativeComic(pg,region,tapPoint,plugin,check,assignRender,onProgress,options={}){
  const limits=options.limits||nativeComicLimits,engine=options.engine||'native',method=options.method||'eng-comic-ocr-v10';
  lastStats=null;
  const began=performance.now(),base=pg.getViewport({scale:1}),pageAspect=base.height/base.width;
  const deadline=began+limits.deadlineMs;
  let renderMs=0,prepMs=0,setupMs=0,recognizeMs=0,passes=0,renders=0,expanded=false;
  let workingRegion=region;
  const allocated=new Set();
  const make=(w,h)=>{
    const entry=canvasFor(Math.max(1,Math.ceil(w)),Math.max(1,Math.ceil(h)));allocated.add(entry);return entry;
  };
  const release=entry=>{if(entry){entry.canvas.width=entry.canvas.height=0;allocated.delete(entry);}};
  const releaseAll=()=>{for(const entry of [...allocated])release(entry);};
  const remaining=()=>deadline-performance.now();
  const canRead=()=>passes<limits.maxPasses&&remaining()>300;
  const recognize=async(image,psm)=>{
    check();
    if(!canRead())return [];
    passes++;
    let timer;
    try{
      const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(new DOMException('OCR timed out','TimeoutError')),Math.max(1,remaining()));});
      const result=await Promise.race([plugin.recognizeCanvas ? plugin.recognizeCanvas(image.canvas,psm) : plugin.recognize({base64:image.canvas.toDataURL('image/png').split(',')[1],psm}),timeout]);
      check();
      if(engine==='paddle-v6'&&result.engine!=='paddle-v6')throw Error('PaddleOCR engine mismatch');
      setupMs+=Number(result.setupMs)||0;recognizeMs+=Number(result.recognizeMs)||0;
      return result.words||[];
    }catch(error){
      if(error?.name==='TimeoutError')void Promise.resolve(plugin.cancel?.()).catch(()=>{});
      throw error;
    }finally{clearTimeout(timer);}
  };
  const edgeFor=(group,area)=>{
    const words=group?.words||[];
    if(!words.length)return null;
    const edges={
      left:words.some(a=>a[1]-area.x<area.w*.035),
      right:words.some(a=>area.x+area.w-a[1]-a[3]<area.w*.035),
      top:words.some(a=>a[2]-area.y<area.h*.035),
      bottom:words.some(a=>area.y+area.h-a[2]-a[4]<area.h*.035)
    };
    return Object.values(edges).some(Boolean)?edges:null;
  };
  try{
    for(let attempt=0;attempt<limits.maxRenders;attempt++){
    check();releaseAll();
    const renderStart=performance.now(),crop=workingRegion;
    const scale=Math.min(3,limits.maxSide/Math.max(base.width*crop.w,base.height*crop.h));
    const vp=pg.getViewport({scale}),source=make(vp.width*crop.w,vp.height*crop.h);
    const render=pg.render({canvasContext:source.ctx,viewport:vp,transform:[1,0,0,1,-vp.width*crop.x,-vp.height*crop.y]});
    renders++;assignRender(render);await render.promise;check();renderMs+=performance.now()-renderStart;
    const prepStart=performance.now(),shrink=Math.min(1,720/Math.max(source.canvas.width,source.canvas.height));
    const preview=make(Math.round(source.canvas.width*shrink),Math.round(source.canvas.height*shrink));
    const pw=preview.canvas.width,ph=preview.canvas.height;
    preview.ctx.drawImage(source.canvas,0,0,pw,ph);
    const tapX=(tapPoint.x-crop.x)/crop.w*pw,tapY=(tapPoint.y-crop.y)/crop.h*ph;
    const previewPixels=preview.ctx.getImageData(0,0,pw,ph).data;
    const located=locateBubble(previewPixels,pw,ph,tapX,tapY);
    const initialMask=located.mask||(options.repairOutline?repairLightBubble(previewPixels,pw,ph,tapX,tapY):null);
    const mask=initialMask&&!initialMask.dark&&options.repairOutline?fillBalloonNotches(initialMask,pw):initialMask;
    if(!mask&&located.clipped&&!expanded){
      const wider=expandBubbleRegion(crop,located.clipped,pageAspect);
      if(wider){expanded=true;workingRegion=wider;prepMs+=performance.now()-prepStart;continue;}
    }
    if(options.isolationOnly&&!mask)return null;
    const geometry=mask?bubbleGeometry(mask,crop,pw,ph):null;
    const inside=word=>{
      if(!mask)return true;
      const px=Math.floor((word[1]+word[3]/2-crop.x)/crop.w*pw),py=Math.floor((word[2]+word[4]/2-crop.y)/crop.h*ph);
      return px>=0&&py>=0&&px<pw&&py<ph&&!!mask.inside[py*pw+px];
    };
    let area=crop,image=source,pad=0;
    if(mask){
      const x=Math.floor(mask.left/pw*source.canvas.width),y=Math.floor(mask.top/ph*source.canvas.height);
      const w=Math.min(source.canvas.width-x,Math.ceil(mask.right/pw*source.canvas.width)-x);
      const h=Math.min(source.canvas.height-y,Math.ceil(mask.bottom/ph*source.canvas.height)-y);
      area={x:crop.x+x/source.canvas.width*crop.w,y:crop.y+y/source.canvas.height*crop.h,
        w:w/source.canvas.width*crop.w,h:h/source.canvas.height*crop.h};
      pad=12;image=make(w+2*pad,h+2*pad);
      image.ctx.fillStyle='#fff';image.ctx.fillRect(0,0,image.canvas.width,image.canvas.height);
      image.ctx.drawImage(source.canvas,x,y,w,h,pad,pad,w,h);
      const pixels=image.ctx.getImageData(pad,pad,w,h);
      for(let j=0;j<h;j++){
        const row=Math.min(ph-1,Math.floor((y+j)/source.canvas.height*ph));
        for(let i=0;i<w;i++){
          const col=(x+i)/source.canvas.width*pw;
          const offset=(j*w+i)*4;
          let value=255;
          if(mask.inside[row*pw+Math.min(pw-1,Math.floor(col))]){
            const lum=(pixels.data[offset]*3+pixels.data[offset+1]*6+pixels.data[offset+2])/10;
            value=mask.dark?255-lum:lum;
          }
          pixels.data[offset]=pixels.data[offset+1]=pixels.data[offset+2]=value;pixels.data[offset+3]=255;
        }
      }
      image.ctx.putImageData(pixels,pad,pad);
      const ink=inkBounds(pixels.data,w,h);
      if(ink){
        const bw=ink.right-ink.x,bh=ink.bottom-ink.y;
        const factor=Math.min(2,1200/Math.max(bw,bh));
        const tight=make(Math.ceil(bw*factor)+2*pad,Math.ceil(bh*factor)+2*pad);
        tight.ctx.fillStyle='#fff';tight.ctx.fillRect(0,0,tight.canvas.width,tight.canvas.height);
        tight.ctx.drawImage(image.canvas,pad+ink.x,pad+ink.y,bw,bh,pad,pad,tight.canvas.width-2*pad,tight.canvas.height-2*pad);
        area={x:area.x+ink.x/w*area.w,y:area.y+ink.y/h*area.h,w:bw/w*area.w,h:bh/h*area.h};
        image=tight;
      }
    }
    prepMs+=performance.now()-prepStart;release(preview);
    check();onProgress(.25);
    const primary=normalizedWords(await recognize(image,mask?6:11),area,image.canvas.width,image.canvas.height,pad).filter(inside);
    const grouped=words=>{
      if(!mask)return groupMapped(words,pageAspect,false);
      const ordered=punctuation(words,pageAspect);
      return ordered.length?[{kind:'paragraph',words:ordered,...(geometry?.bands.length&&{bubble:geometry})}]:[];
    };
    let groups=grouped(primary),data={page:pg.pageNumber,method,groups};
    let hit=nearestBubble(data,tapPoint,'en-comic'),selected=hit&&groups[hit.g];
    const edges=!mask&&edgeFor(selected,crop);
    if(edges&&!expanded&&canRead()){
      const wider=expandBubbleRegion(crop,edges,pageAspect);
      if(wider){expanded=true;workingRegion=wider;continue;}
    }
    const detection=detectLines(image.canvas,area,pad,{isolated:!!mask});
    // Only inspect the target text neighborhood in an unmasked image. An
    // adjacent, independent balloon must not take the retry budget.
    const relevant=detection.regions.filter(row=>{
      if(mask)return true;
      if(!selected)return Math.abs(row.x+row.w/2-tapPoint.x)<.20&&Math.abs(row.y+row.h/2-tapPoint.y)<.28/pageAspect;
      const left=Math.min(...selected.words.map(a=>a[1])),right=Math.max(...selected.words.map(a=>a[1]+a[3]));
      const top=Math.min(...selected.words.map(a=>a[2])),bottom=Math.max(...selected.words.map(a=>a[2]+a[4]));
      const lh=Math.max(...selected.words.map(a=>a[4]));
      return row.y<bottom+lh*2.2&&row.y+row.h>top-lh*2.2&&
        Math.min(right,row.x+row.w)-Math.max(left,row.x)>.45*Math.min(right-left,row.w);
    });
    const alternatives=[];
    let merged={words:primary,disagreements:0,corrected:0};
    const refresh=()=>{merged=reconcileComicReadings(primary,alternatives);groups=grouped(merged.words);};
    const readRow=async(row,binary=false,shear=0)=>{
      if(!canRead())return [];
        const sw=image.canvas.width-2*pad,sh=image.canvas.height-2*pad;
        const x=pad+(row.x-area.x)/area.w*sw,y=pad+(row.y-area.y)/area.h*sh;
        const w=row.w/area.w*sw,h=row.h/area.h*sh;
        if(!(w>0&&h>0))return [];
        const factor=Math.min(2.6,1300/Math.max(w+shear*h,h)),rp=14;
        const rw=Math.ceil(w*factor),rh=Math.ceil(h*factor);
        const line=make(rw+2*rp+Math.ceil(shear*rh),rh+2*rp);
        try{
          line.ctx.fillStyle='#fff';line.ctx.fillRect(0,0,line.canvas.width,line.canvas.height);
          line.ctx.save();
          line.ctx.transform(1,0,shear,1,rp,rp);
          line.ctx.drawImage(image.canvas,x,y,w,h,0,0,rw,rh);
          line.ctx.restore();
          polarityContrast(line.ctx,line.canvas.width,line.canvas.height,binary);
          const recognized=await recognize(line,row.block?6:7);
          return normalizedWords(unshearWords(recognized,shear,rp),row,rw+2*rp,rh+2*rp,rp).filter(inside);
        }finally{release(line);}
    };
    // A numeric/letter confusion must not be starved by speculative artwork
    // line rescans. Two distinctly deskewed grayscale measurements retain
    // the original characters unless both independently support a stronger
    // reading. Keep the global time/pass/render limits unchanged.
    const numericRows=numericReviewRows(selected,area,pageAspect);
    const reviewed=[];
    for(const row of numericRows){
      if(!canRead())break;
      alternatives.push(await readRow(row,false,.18));refresh();
      if(canRead()){alternatives.push(await readRow(row,false,.26));refresh();}
      reviewed.push(row);
      if(reviewed.length>=1)break; // reserve passes for genuinely missing rows
    }
    const missing=missedLines(relevant,groups);
    const suspicious=suspectLines(relevant,groups).filter(row=>!missing.some(m=>Math.abs(m.y-row.y)<1e-8&&Math.abs(m.x-row.x)<1e-8)&&!reviewed.some(r=>Math.min(r.y+r.h,row.y+row.h)-Math.max(r.y,row.y)>.55*Math.min(r.h,row.h)&&Math.min(r.x+r.w,row.x+row.w)-Math.max(r.x,row.x)>.55*Math.min(r.w,row.w)));
    for(const row of [...missing,...suspicious]){
      if(!canRead())break;
      const result=await readRow(row);
      alternatives.push(result);refresh();
      // A short low-confidence rescue or conflicting numeric token needs a
      // genuinely independent binary reading before promotion.
      const old=primary.filter(a=>a[2]<row.y+row.h&&a[2]+a[4]>row.y&&a[1]<row.x+row.w&&a[1]+a[3]>row.x);
      const numericConflict=result.some(a=>old.some(b=>Math.abs(a[1]-b[1])<Math.max(a[3],b[3])*.55&&numericReadingConflict(a,b)));
      const stillMissing=missedLines([row],groups).length;
      if(canRead()&&(numericConflict||stillMissing||result.some(a=>a[5]<72))){
        alternatives.push(await readRow(row,true));refresh();
      }
    }
    // If geometry did not identify an ink row but a coherent selection is
    // weak, one local alternate polarity/contrast measurement can recover it.
    if(canRead()&&(!groups.length||selected&&selected.words.some(a=>a[5]<72))&&!alternatives.length){
      const alternate=make(image.canvas.width,image.canvas.height);
      try{alternate.ctx.drawImage(image.canvas,0,0);polarityContrast(alternate.ctx,alternate.canvas.width,alternate.canvas.height,true);
        alternatives.push(normalizedWords(await recognize(alternate,mask?6:11),area,alternate.canvas.width,alternate.canvas.height,pad).filter(inside));refresh();
      }finally{release(alternate);}
    }
    data={page:pg.pageNumber,method,groups};
    hit=nearestBubble(data,tapPoint,'en-comic');selected=hit&&groups[hit.g];
    const missingRows=missedLines(relevant,groups).length,uncertainWords=selected?.words.filter(a=>a[5]<75).length||0;
    const clipped=!mask&&Boolean(located.clipped||edgeFor(selected,crop));
    const valid=selected&&selected.words.some(w=>/[A-Za-z0-9]/.test(w[0]))&&
      (!!mask||selected.words.some(w=>w[5]>=75)&&selected.words.reduce((a,w)=>a+w[5],0)/selected.words.length>=58);
    const quality={complete:!!valid&&!clipped&&missingRows===0,clipped,isolated:!!mask,missingRows,uncertainWords,
      disagreements:merged.disagreements,corrected:merged.corrected,engine,
      renderMs:Math.round(renderMs),prepMs:Math.round(prepMs),setupMs,recognizeMs,totalMs:Math.round(performance.now()-began),
      retries:Math.max(0,passes-1),passes,renders,expanded};
    if(selected)selected.quality=quality;
    if(engine==='native'||engine==='paddle-v6')lastStats={...quality,accepted:!!valid};
    onProgress(1);
    return valid?{...data,quality}:null;
    }
    return null;
  }finally{
    releaseAll();
  }
}
