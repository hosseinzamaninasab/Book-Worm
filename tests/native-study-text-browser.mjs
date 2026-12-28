// Exercise ordinary text PDFs and EPUBs, not just comic Study layouts.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {chromium,webkit} from 'playwright';
import {epub} from './archive-fixtures.mjs';

// A fictional, selectable-text page, no private or copyrighted book content.
const content='BT /F1 28 Tf 70 1320 Td (Original textbook sample) Tj 0 -45 Td (The reader can fit this page.) Tj ET\n';
const objects=[
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R 6 0 R 7 0 R] /Count 3 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 1450] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}endstream`,
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 1450] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 1450] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>'
];
let pdf='%PDF-1.4\n';const offsets=[];
for(const [i,obj] of objects.entries()){offsets.push(Buffer.byteLength(pdf));pdf+=`${i+1} 0 obj\n${obj}\nendobj\n`;}
const xref=Buffer.byteLength(pdf);pdf+=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n${offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size ${objects.length+1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
const root=resolve('work/android-web');
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.ttf':'font/ttf','.png':'image/png'};
const server=createServer(async(req,res)=>{
 try{const path=new URL(req.url,'http://127.0.0.1').pathname;
 const file=resolve(root,'.'+(path==='/'?'/index.html':path));if(!file.startsWith(root+sep))throw Error();
 res.writeHead(200,{'content-type':mime[extname(file)]||'application/octet-stream'}).end(await readFile(file));}
 catch{res.writeHead(404).end();}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port;
const names=['chromium'];
try{
 for(const name of names){
  const type={chromium,webkit}[name];
  const browser=await type.launch(name==='chromium'&&process.env.BW_CHROMIUM?{executablePath:process.env.BW_CHROMIUM,args:['--no-sandbox']}:{});
  try{
   for(const mobile of [true]){
    const ctx=await browser.newContext({hasTouch:mobile,isMobile:mobile,viewport:mobile?{width:390,height:520}:{width:1100,height:540},deviceScaleFactor:mobile?2:1,serviceWorkers:'block'});
    try{
     const requests=[];
     await ctx.addInitScript(()=>{globalThis.__testOcrCalls=0;globalThis.Capacitor={isNativePlatform:()=>true,getPlatform:()=> 'android',Plugins:{ComicOcrNative:{warm:async()=>{},recognize:async()=>{++globalThis.__testOcrCalls;throw Error('Unexpected OCR for selectable text');}}}};});
     await ctx.route('**/*',async route=>{
      const url=new URL(route.request().url());if(url.origin===origin)return route.continue();
      if(url.hostname!=='api.mymemory.translated.net')return route.abort();
      if(route.request().method()==='HEAD')return route.fulfill({status:200,headers:{'access-control-allow-origin':'*'},body:''});
      requests.push(url.searchParams.get('q'));return route.fulfill({status:200,headers:{'access-control-allow-origin':'*','content-type':'application/json'},body:JSON.stringify({responseStatus:200,responseData:{translatedText:'ترجمه آزمایشی'}})});
     });
     const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(name,'page error',e.message)});if(process.env.BW_DEBUG)page.on('console',m=>console.log(name,m.type(),m.text().slice(0,500)));
     await page.goto(origin+'/');await page.waitForFunction(()=>document.querySelector('#translation-setup')?.dataset.configured==='true');
     const click=locator=>mobile?locator.tap():locator.click();
     await click(page.locator('#settings'));await click(page.locator('[data-settings-page=translation]'));
     // Only mocked translation requests; keep automatic background OCR off.
     if(await page.locator('#auto-ocr').isChecked())await click(page.locator('#auto-ocr'));
     if(!await page.locator('#online-permission').isChecked())await click(page.locator('#online-permission'));
     await click(page.locator('#preferences [data-close]'));
     const gesture=async value=>{
      await click(page.locator('#settings'));await click(page.locator('[data-settings-page=translation]'));
      if(mobile){await click(page.locator('#native-translate-tap'));const menu=page.locator('#native-select-menu');await menu.waitFor();await click(menu.locator('.native-select-option').nth(value==='double'?1:0));await menu.waitFor({state:'hidden'});}
      else await page.locator('#native-translate-tap').selectOption(value);
      await page.waitForFunction(async v=>(await (await import('./storage.mjs')).get('prefs','nativeComicTapGesture'))?.value===v,value);
      await click(page.locator('#preferences [data-close]'));
     };
     const wordPoint=async word=>{const hit=page.locator('#sheet .hit[aria-label="'+word+'"]').first();await hit.scrollIntoViewIfNeeded();const b=await hit.boundingBox();assert.ok(b);return {x:b.x+b.width/2,y:b.y+b.height/2};};
     const tapPoint=async p=>{if(mobile)await page.touchscreen.tap(p.x,p.y);else await page.mouse.click(p.x,p.y);};
     for(const [kind,buffer,mime,word,other] of [['PDF',Buffer.from(pdf),'application/pdf','textbook','sample'],['EPUB',epub,'application/epub+zip','reader','Hello']]){
      await page.locator('#import-file').setInputFiles({name:`Synthetic textbook.${kind.toLowerCase()}`,buffer,mimeType:mime});
      await page.locator('#import-layout').waitFor();await page.locator('#import-layout').evaluate(el=>{el.value='study';el.dispatchEvent(new Event('change',{bubbles:true}));});
      await page.locator('#source-language').evaluate(el=>{el.value='en';el.dispatchEvent(new Event('change',{bubbles:true}));});
      await page.locator('#import-target').evaluate(el=>{el.value='fa';el.dispatchEvent(new Event('change',{bubbles:true}));});
      await click(page.locator('#import-language .primary'));
      await page.locator('#sheet[data-page="1"] .hit[aria-label="'+word+'"]').waitFor({timeout:30000}).catch(async e=>{console.log('Import failed',name,mobile,kind,await page.evaluate(()=>({notice:document.querySelector('#notice').textContent,dialog:document.querySelector('#import-language').open,reader:document.querySelector('#reader').hidden,sheet:document.querySelector('#sheet').outerHTML.slice(0,1000),state:document.documentElement.dataset.comicContext,secure:isSecureContext})));throw e;});
      if(await page.locator('#dismiss').isVisible())await click(page.locator('#dismiss'));
      await page.waitForFunction(()=>document.querySelector('#sheet canvas').width>0);
      // Reset prior book zoom if necessary; verify width -> page -> width.
      const fit=page.locator('#fit');assert.match(await fit.textContent(),/^Fit/);
      if(await fit.getAttribute('aria-label')==='Fit width')await click(fit);
      await page.waitForFunction(()=>document.querySelector('#fit').getAttribute('aria-label')==='Fit page');
      const geom=()=>page.evaluate(()=>{const s=document.querySelector('#sheet'),v=document.querySelector('#scroll'),r=s.getBoundingClientRect(),c=getComputedStyle(v);return {w:r.width,h:r.height,vh:v.clientHeight-parseFloat(c.paddingTop)-parseFloat(c.paddingBottom),vw:v.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight),scale:visualViewport.scale,fit:document.querySelector('#fit').textContent};});
      await page.waitForFunction(()=>{const s=document.querySelector('#sheet'),v=document.querySelector('#scroll'),c=getComputedStyle(v);return Math.abs(s.getBoundingClientRect().width-Math.min(920,v.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight)))<2;});
      await page.waitForTimeout(200);
      const before=await geom();assert.ok(before.h>before.vh+10,`${kind} fixture must require height fit: ${JSON.stringify(before)}`);
      await click(fit);await page.waitForFunction(()=>{const s=document.querySelector('#sheet'),v=document.querySelector('#scroll'),c=getComputedStyle(v);return s.getBoundingClientRect().height<=v.clientHeight-parseFloat(c.paddingTop)-parseFloat(c.paddingBottom)+1;});
      const fitted=await geom();assert.ok(fitted.w<before.w-10,`${kind} Fit page must change actual geometry`);assert.equal(await fit.getAttribute('aria-label'),'Fit width');
      await click(fit);await page.waitForFunction(w=>Math.abs(document.querySelector('#sheet').getBoundingClientRect().width-w)<2,before.w).catch(async e=>{console.log('Fit restore',kind,mobile,before,await geom(),await fit.getAttribute('aria-label'));throw e;});
      await click(page.locator('#plus'));await page.waitForFunction(w=>document.querySelector('#sheet').getBoundingClientRect().width>w+10,before.w);
      await click(fit);await page.waitForFunction(w=>Math.abs(document.querySelector('#sheet').getBoundingClientRect().width-w)<2,before.w).catch(async e=>{console.log('Fit restore',kind,mobile,before,await geom(),await fit.getAttribute('aria-label'));throw e;});
      const blank=await page.locator('#sheet').evaluate(s=>{const r=s.getBoundingClientRect(),v=document.querySelector('#scroll').getBoundingClientRect();return {x:r.left+r.width*.04,y:Math.min(r.top+Math.min(r.height*.35,100),v.bottom-8)};});
      assert.equal(await page.evaluate(p=>Boolean(document.elementFromPoint(p.x,p.y)?.closest('.hit')),blank),false);
      const zoomBefore=await geom();
      if(mobile){await page.touchscreen.tap(blank.x,blank.y);await page.touchscreen.tap(blank.x,blank.y);}else await page.mouse.dblclick(blank.x,blank.y);
      await page.waitForTimeout(500);const zoomAfter=await geom();assert.ok(Math.abs(zoomAfter.w-zoomBefore.w)<2&&zoomAfter.scale===zoomBefore.scale&&zoomAfter.fit===zoomBefore.fit,`${kind} blank double tap changed zoom ${JSON.stringify([zoomBefore,zoomAfter])}`);
      // The toolbar is outside #scroll; explicitly suppress browser double-tap zoom.
      const navPolicy=await page.evaluate(()=>[...document.querySelectorAll('.controls,.controls button,.comic-tools button,.head-actions button')].map(e=>[e.id||e.className,getComputedStyle(e).touchAction]));
      assert.ok(navPolicy.every(([,value])=>value==='manipulation'),JSON.stringify(navPolicy));
      const twice=async(selector)=>{const box=await page.locator(selector).boundingBox();assert.ok(box);const x=box.x+box.width/2,y=box.y+box.height/2;if(mobile){await page.touchscreen.tap(x,y);await page.touchscreen.tap(x,y);}else await page.mouse.dblclick(x,y);};
      const expectedLast=kind==='PDF'?3:2;
      await twice('#next');await page.waitForFunction(n=>Number(document.querySelector('#page').value)===n&&Number(document.querySelector('#sheet').dataset.page)===n,expectedLast);
      await page.waitForTimeout(350);const nextGeom=await geom();assert.equal(nextGeom.scale,zoomBefore.scale,'next arrow browser zoom');assert.equal(nextGeom.fit,zoomBefore.fit,'next arrow reader zoom');
      await twice('#prev');await page.waitForFunction(()=>document.querySelector('#page').value==='1'&&document.querySelector('#sheet').dataset.page==='1');
      await page.waitForTimeout(350);const prevGeom=await geom();assert.equal(prevGeom.scale,zoomBefore.scale,'previous arrow browser zoom');assert.equal(prevGeom.fit,zoomBefore.fit,'previous arrow reader zoom');assert.ok(Math.abs(prevGeom.w-zoomBefore.w)<2,'round trip reader width unchanged');
      // Real translation behavior, rather than only the settings value:
      // one physical tap must make no request in double-tap mode.
      await gesture('double');await page.waitForTimeout(140);
      const p=await wordPoint(word),count=requests.length;
      await tapPoint(blank);await tapPoint(p);await page.waitForTimeout(100);
      assert.equal(requests.length,count,`${kind} first tap must not translate`);
      assert.ok(!(await page.locator('#term').textContent()).toLowerCase().includes(word.toLowerCase()),`${kind} first tap must not select`);
      await tapPoint(p);await page.waitForFunction(w=>document.querySelector('#term').textContent.toLowerCase().includes(w.toLowerCase()),word);
      await page.locator('#meaning').filter({hasText:'ترجمه آزمایشی'}).waitFor();await page.waitForTimeout(180);
      assert.equal(requests.length,count+1,`${kind} exactly one request after the second tap`);
      if(await page.locator('#dismiss').isVisible())await click(page.locator('#dismiss'));
      // Reverting to single-tap mode must immediately restore one-tap translation.
      await gesture('single');await page.waitForTimeout(120);
      const one=await wordPoint(other),prior=requests.length;await tapPoint(one);
      await page.waitForFunction(w=>document.querySelector('#term').textContent.toLowerCase().includes(w.toLowerCase()),other);
      await page.locator('#meaning').filter({hasText:'ترجمه آزمایشی'}).waitFor();await page.waitForTimeout(180);
      assert.equal(requests.length,prior+1,`${kind} single tap makes one translation request`);
      if(await page.locator('#dismiss').isVisible())await click(page.locator('#dismiss'));
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'no toolbar overflow');
      console.log(`${name} ${mobile?'touch':'mouse'} ${kind}: ${before.w.toFixed(1)} → ${fitted.w.toFixed(1)} → ${zoomAfter.w.toFixed(1)}; blank/navigation double taps unchanged; double-tap and single-tap translation request counts passed`);
     }
     assert.deepEqual(errors,[],'no page errors');
     assert.equal(await page.evaluate(()=>__testOcrCalls),0,'known text pages did not require OCR');
    }finally{await ctx.close();}
   }
  }finally{await browser.close();}
 }
}finally{await new Promise(ok=>server.close(ok));}
