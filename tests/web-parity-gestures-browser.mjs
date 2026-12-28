// Real touch integration through the packaged Android web reader and its
// themed Settings. The native bridge is instrumented only to prove idle warm
// and no accidental OCR; cached text isolates the navigation regression.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {chromium,webkit} from 'playwright';
import {imagePdf} from './webtoon-browser.mjs';
const root=resolve('dist');
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.ttf':'font/ttf','.png':'image/png'};
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://127.0.0.1').pathname;
  const file=resolve(root,'.'+(path==='/'?'/index.html':path));if(!file.startsWith(root+sep))throw Error();
  res.writeHead(200,{'content-type':mime[extname(file)]||'application/octet-stream'}).end(await readFile(file));
 }catch{res.writeHead(404).end();}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const webkitRun=process.env.BW_COMIC_BROWSER==='webkit';
const browser=await (webkitRun?webkit:chromium).launch(!webkitRun&&process.env.BW_CHROMIUM?{executablePath:process.env.BW_CHROMIUM,args:['--no-sandbox']}:{});
const context=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:844},deviceScaleFactor:2,serviceWorkers:'block'});
try{
 const origin='http://127.0.0.1:'+server.address().port;
 const requests=[];
 await context.route('**/*',async route=>{
  const url=new URL(route.request().url());if(url.origin===origin)return route.continue();
  if(url.hostname!=='api.mymemory.translated.net')return route.abort();
  if(route.request().method()==='HEAD')return route.fulfill({status:200,headers:{'access-control-allow-origin':'*'},body:''});
  const text=url.searchParams.get('q');requests.push(text);
  await route.fulfill({status:200,headers:{'access-control-allow-origin':'*','content-type':'application/json'},body:JSON.stringify({responseStatus:200,responseData:{translatedText:text==='HELLO WORLD'?'سلام دنیا':text==='HELLO'?'سلام':'آماده‌ام'}})}).catch(()=>{});
 });
 const page=await context.newPage();await page.goto(origin+'/');
 await page.waitForFunction(()=>document.querySelector('#translation-setup')?.dataset.configured==='true');
 const fixture=await page.evaluate(()=>{
  const c=document.createElement('canvas');c.width=800;c.height=15000;
  const x=c.getContext('2d');x.fillStyle='#ded9cc';x.fillRect(0,0,c.width,c.height);x.font='bold 34px sans-serif';x.textAlign='center';
  for(const [text,y] of [['HELLO WORLD',250],['READY NOW',515]]){
    x.fillStyle='white';x.strokeStyle='#222';x.lineWidth=3;x.beginPath();x.ellipse(400,y-11,210,90,0,0,Math.PI*2);x.fill();x.stroke();
    x.fillStyle='#161616';x.fillText(text,400,y);
  }
  return c.toDataURL('image/jpeg',.97).split(',')[1];
 });
 await page.locator('#import-file').setInputFiles({name:'Original synthetic gesture fixture.pdf',buffer:imagePdf(Buffer.from(fixture,'base64'),800,15000),mimeType:'application/pdf'});
 await page.locator('#import-layout').waitFor();
 assert.equal(await page.locator('#source-language').inputValue(),'en-comic');assert.equal(await page.locator('#import-layout').inputValue(),'webtoon');
 await page.locator('#import-target').evaluate(el=>{el.value='fa';el.dispatchEvent(new Event('change',{bubbles:true}));});
 await page.locator('#import-language .primary').tap();
 await page.locator('#comic-deck .page-tile canvas').first().waitFor({timeout:30000});
 await page.evaluate(async()=>{
  const {put,get}=await import('./storage.mjs');const id=(await get('prefs','active')).value;
  const make=(a,b,y)=>({kind:'paragraph',ocrRevision:'eng-comic-ocr-v10',words:[[a,.25,(y-32)/15000,.24,45/15000,97],[b,.51,(y-32)/15000,.24,45/15000,97]],bubble:{x:.2375,y:(y-100)/15000,w:.525,h:180/15000,bands:[[(y-93)/15000,(y+75)/15000,.24,.76]]}});
  await put('pages',{key:[id,1],id:1,book:id,active:'ocr',ocr:{page:1,method:'eng-comic-ocr-v10',groups:[make('HELLO','WORLD',250),make('READY','NOW',515)]}});
 });
 await page.waitForTimeout(1400);
 assert.equal(requests.length,0,'idle model preparation must never transmit text');
 const card=page.locator('#quick-translation');
 const settings=async()=>{await page.locator('#settings').tap();await page.locator('[data-settings-page=translation]').tap();};
 const select=async(value)=>{
  await page.locator('#native-translate-tap').tap();
  const menu=page.locator('#native-select-menu');await menu.waitFor();
  await menu.locator('.native-select-option').nth(value==='double'?1:0).tap();await menu.waitFor({state:'hidden'});
  await page.waitForFunction(async v=>(await (await import('./storage.mjs')).get('prefs','nativeComicTapGesture'))?.value===v,value);
 };
 const closeSettings=()=>page.locator('#preferences [data-close]').tap();
 const coords=async(y,x=.5)=>page.locator('#comic-deck .comic-page').first().evaluate((f,[y,x])=>{const r=f.getBoundingClientRect();return {x:r.left+r.width*x,y:r.top+r.height*y/15000};},[y,x]);
 await settings();assert.equal(await page.locator('#auto-ocr').isChecked(),true);assert.equal(await page.locator('#native-translate-tap').inputValue(),'single');
 assert.equal(await page.locator('#native-auto-ocr-help').isVisible(),true);assert.equal(await page.locator('#auto-ocr-help').isVisible(),false);
 // Choose double using a real touch on themed selector. First tap is inert.
 await select('double');await closeSettings();
 let first=await coords(238),second=await coords(503);
 await page.touchscreen.tap(first.x,first.y);await page.waitForTimeout(100);assert.equal(await card.isVisible(),false);assert.equal(requests.length,0);
 await page.touchscreen.tap(first.x,first.y);await card.waitFor();await page.locator('.quick-meaning').filter({hasText:'سلام دنیا'}).waitFor();
 assert.equal(requests.filter(text=>text==='HELLO WORLD').length,1);
 await card.locator('[data-quick-label=more]').tap();
 await card.locator('.quick-original p').filter({hasText:'HELLO WORLD'}).waitFor();
 const move=card.locator('[data-quick-label=move]');await move.tap();assert.equal(await card.getAttribute('data-side'),'top');
 assert.ok(await card.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight;}));
 await card.locator('.quick-close').tap();
 if(process.env.BW_DEBUG)await page.evaluate(()=>{window.gestureTrace=[];for(const type of ['touchstart','touchend','pointerdown','pointerup','click','scroll'])document.addEventListener(type,e=>{const t=e.changedTouches?.[0]||e;window.gestureTrace.push([type,Math.round(performance.now()),t.clientX,t.clientY,e.target?.className?.baseVal||e.target?.className,e.target?.id,e.detail,document.querySelector('#scroll').scrollTop]);},true);});
 // Separate/expired and distant taps do not pair. A subsequent eligible pair does.
 await page.touchscreen.tap(first.x,first.y);await page.waitForTimeout(560);await page.touchscreen.tap(second.x,second.y);await page.waitForTimeout(80);
 assert.equal(await card.isVisible(),false);await page.touchscreen.tap(first.x,first.y);assert.equal(await card.isVisible(),false);
 await page.touchscreen.tap(first.x,first.y);await card.waitFor({timeout:10000}).catch(async e=>{if(process.env.BW_DEBUG) console.log('TRACE',await page.evaluate(()=>({trace:window.gestureTrace,perf:window.bookWormPerf(),rect:document.querySelector('.comic-page').getBoundingClientRect().toJSON(),scroll:document.querySelector('#scroll').scrollTop})));throw e;});await card.locator('.quick-close').tap();
 // Intentional long-press word does not require the double-tap gesture.
 if(!webkitRun){
  const cdp=await context.newCDPSession(page),word=await coords(238,.37);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[word]});await page.waitForTimeout(620);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.locator('.quick-kind').filter({hasText:'Word'}).waitFor();await card.locator('.quick-close').tap();
 }
 // A scroll between taps resets the pending pair.
 await page.touchscreen.tap(first.x,first.y);
 await page.locator('#scroll').evaluate(el=>el.scrollTop+=24);await page.waitForTimeout(80);first=await coords(238);
 await page.touchscreen.tap(first.x,first.y);assert.equal(await card.isVisible(),false);
 // A user's opt-out and gesture mode persist across reopening the app.
 await settings();await page.locator('#auto-ocr').tap();assert.equal(await page.locator('#auto-ocr').isChecked(),false);
 await page.waitForFunction(async()=>(await (await import('./storage.mjs')).get('prefs','autoOCR'))?.value===false);
 await closeSettings();await page.reload();
 await page.waitForFunction(()=>document.querySelector('#translation-setup')?.dataset.configured==='true');
 await page.locator('#comic-deck .page-tile canvas').first().waitFor({timeout:30000});
 await settings();assert.equal(await page.locator('#auto-ocr').isChecked(),false);assert.equal(await page.locator('#native-translate-tap').inputValue(),'double');
 await select('single');await closeSettings();
 first=await coords(238);await page.touchscreen.tap(first.x,first.y);await card.waitFor();
 assert.equal(await page.evaluate(()=>typeof window.Capacitor),'undefined','web works without any Android bridge');
 await card.locator('.quick-close').tap();
 // The reported Redmi state was explicitly Study, not the webtoon deck. Test both.
 await page.locator('#comic-study').tap();
 await page.locator('#sheet').waitFor({state:'visible'});await page.locator('#sheet[data-page="1"] .hit').first().waitFor({timeout:30000});
 const dismiss=page.locator('#dismiss');if(await dismiss.isVisible())await dismiss.tap();
 await settings();await select('double');await closeSettings();
 await page.locator('#scroll').evaluate(el=>el.scrollTop=0);await page.waitForTimeout(150);
 const studyCoords=async(y,x=.5)=>page.locator('#sheet').evaluate((f,[y,x])=>{const r=f.getBoundingClientRect();return {x:r.left+r.width*x,y:r.top+r.height*y/15000};},[y,x]);
 const zoom=()=>page.evaluate(()=>({scale:visualViewport.scale,width:document.querySelector('#sheet').getBoundingClientRect().width,fit:document.querySelector('#fit').textContent,fullscreen:document.documentElement.classList.contains('comic-immersive')}));
 // Blank double taps must not zoom or enter/exit fullscreen.
 const blank=await studyCoords(80,.03),before=await zoom();await page.touchscreen.tap(blank.x,blank.y);await page.touchscreen.tap(blank.x,blank.y);await page.waitForTimeout(500);
 assert.deepEqual(await zoom(),before,'blank double tap is not browser/reader zoom');assert.equal(await page.locator('#layout').evaluate(el=>el.classList.contains('sheet-open')),false);
 first=await studyCoords(238,.37);await page.touchscreen.tap(first.x,first.y);assert.equal(await page.locator('#layout').evaluate(el=>el.classList.contains('sheet-open')),false,'Study double mode first tap remains inert');
 await page.touchscreen.tap(first.x,first.y);await page.locator('#layout.sheet-open').waitFor();await page.waitForFunction(()=>document.querySelector('#term').textContent.includes('HELLO'));
 await dismiss.tap();await settings();await select('single');await closeSettings();await page.locator('#scroll').evaluate(el=>el.scrollTop=0);await page.waitForTimeout(100);
 second=await studyCoords(503,.37);await page.touchscreen.tap(second.x,second.y);await page.locator('#layout.sheet-open').waitFor();await page.waitForFunction(()=>document.querySelector('#term').textContent.includes('READY'));
 // A deliberate tap in the whitespace of a mapped bubble is still a valid
 // Study selection, rather than a new expensive OCR or a neighboring balloon.
 await dismiss.tap();await page.locator('#scroll').evaluate(el=>el.scrollTop=0);await page.waitForTimeout(150);
 const whitespace=await studyCoords(305,.37);await page.touchscreen.tap(whitespace.x,whitespace.y);
 await page.locator('#layout.sheet-open').waitFor();
 await page.waitForFunction(()=>document.querySelector('#term').textContent.includes('HELLO'));
 // The quick correction is real user-editable source text, not an OCR overwrite;
 // it is saved in the full backup and produces a fresh translation request.
 await dismiss.tap();await page.locator('#comic-return').tap();
 await page.locator('#comic-deck .page-tile canvas').first().waitFor({timeout:30000});
 await page.locator('#scroll').evaluate(el=>el.scrollTop=0);await page.waitForTimeout(100);
 second=await coords(503);await page.touchscreen.tap(second.x,second.y);await card.waitFor();
 await page.locator('.quick-meaning').filter({hasText:'آماده‌ام'}).waitFor();
 await card.locator('[data-quick-label=more]').tap();
 await card.locator('[data-quick-label=edit]').tap();
 await card.locator('textarea').fill('READY AGAIN');
 await card.locator('[data-quick-label=save]').tap();
 await page.waitForFunction(()=>document.querySelector('.quick-original p')?.textContent==='READY AGAIN');
 await page.waitForFunction(async()=>{const {get}=await import('./storage.mjs');const id=(await get('prefs','active')).value;const r=await get('pages',[id,1]);return r.sourceEdits?.some(e=>e.text==='READY AGAIN')&&r.ocr.groups.some(g=>g.words.some(w=>w[0]==='NOW'));});
 const editBackup=await page.evaluate(async()=>{const {get}=await import('./storage.mjs');const {exportBook,readPackage}=await import('./packages.mjs');const id=(await get('prefs','active')).value;const book=await get('books',id);return (await readPackage(await exportBook(book))).backup.pages[0].sourceEdits.some(e=>e.text==='READY AGAIN');});
 assert.equal(editBackup,true,'source correction included in full backup');
 await page.waitForTimeout(250);assert.ok(requests.includes('READY AGAIN'),'corrected source is translated independently');
 console.log(`${webkitRun?'WebKit':'Chromium'} web parity gestures: single and double tap in webtoon AND Study, ${webkitRun?'':'long press, '}no blank double-tap zoom/fullscreen, scroll reset, persistent settings and zero accidental OCR passed.`);
}finally{await context.close();await browser.close();await new Promise(ok=>server.close(ok));}
