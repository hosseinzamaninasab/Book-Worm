import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {chromium} from 'playwright';
import {imagePdf} from './webtoon-browser.mjs';

const root=resolve('work/android-web'),artifacts=resolve('quick-reader-demo');
await mkdir(artifacts,{recursive:true});
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.ttf':'font/ttf','.png':'image/png'};
const server=createServer(async(req,res)=>{
  try{
    const path=new URL(req.url,'http://127.0.0.1').pathname;
    const file=resolve(root,'.'+(path==='/'?'/index.html':path));if(!file.startsWith(root+sep))throw Error();
    res.writeHead(200,{'content-type':mime[extname(file)]||'application/octet-stream'}).end(await readFile(file));
  }catch{res.writeHead(404).end();}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const browser=await chromium.launch();
const context=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:360,height:780},deviceScaleFactor:2,serviceWorkers:'block',recordVideo:{dir:artifacts,size:{width:360,height:780}}});
try{
  const origin='http://127.0.0.1:'+server.address().port;
  const requests=[];
  await context.addInitScript(()=>{globalThis.Capacitor={isNativePlatform:()=>true,getPlatform:()=> 'android'};});
  await context.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin===origin)return route.continue();
    if(url.hostname!=='api.mymemory.translated.net')return route.abort();
    if(route.request().method()==='HEAD')return route.fulfill({status:200,headers:{'access-control-allow-origin':'*'},body:''});
    const text=url.searchParams.get('q');requests.push(text);
    const value=text==='HELLO WORLD'?'سلام دنیا':text==='READY NOW'?'اکنون آماده‌ام':text==='HELLO AGAIN'?'دوباره سلام':text==='OPEN DOOR'?'در را باز کن':'سلام';
    await new Promise(r=>setTimeout(r,text==='HELLO WORLD'?650:45));
    await route.fulfill({status:200,headers:{'access-control-allow-origin':'*','content-type':'application/json'},body:JSON.stringify({responseStatus:200,responseData:{translatedText:value}})}).catch(()=>{});
  });
  const page=await context.newPage();await page.goto(origin+'/');
  await page.waitForFunction(()=>document.documentElement.dataset.nativeAndroid==='true');
  const source=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=800;c.height=15000;
    const x=c.getContext('2d');x.fillStyle='#ded9cc';x.fillRect(0,0,c.width,c.height);x.font='bold 34px sans-serif';x.textAlign='center';
    const rows=[['HELLO WORLD',250],['READY NOW',515],['OPEN DOOR',810]];
    for(const [text,y] of rows){
      x.fillStyle='white';x.strokeStyle='#222';x.lineWidth=3;x.beginPath();x.ellipse(400,y-11,210,90,0,0,Math.PI*2);x.fill();x.stroke();
      x.fillStyle='#161616';x.fillText(text,400,y);
    }
    return c.toDataURL('image/jpeg',.97).split(',')[1];
  });
  const pdf=imagePdf(Buffer.from(source,'base64'),800,15000);
  await page.locator('#import-file').setInputFiles({name:'Original synthetic dialogue.pdf',buffer:pdf,mimeType:'application/pdf'});
  await page.locator('#import-layout').waitFor();
  assert.equal(await page.locator('#import-layout').inputValue(),'webtoon');
  await page.locator('#import-target').evaluate(el=>{el.value='fa';el.dispatchEvent(new Event('change',{bubbles:true}));});
  await page.locator('#import-language .primary').tap();
  await page.locator('#comic-deck .page-tile canvas').first().waitFor({timeout:30000});
  await page.evaluate(async()=>{
    const store=await import('./storage.mjs'),id=(await store.get('prefs','active')).value;
    const make=(a,b,y)=>{
      const x=0.25,top=(y-32)/15000,w=.5,h=45/15000;
      return {kind:'paragraph',ocrRevision:'eng-comic-ocr-v10',words:[[a,x,top,.24,h,97],[b,.51,top,.24,h,97]],bubble:{x:.2375,y:(y-100)/15000,w:.525,h:180/15000,bands:[[(y-93)/15000,(y+75)/15000,.24,.76]]}};
    };
    await store.put('pages',{key:[id,1],id:1,book:id,active:'ocr',ocr:{page:1,method:'eng-comic-ocr-v10',groups:[make('HELLO','WORLD',250),make('READY','NOW',515),{...make('OPEN','DOOR',810),quality:{complete:false}}]}});
  });
  const card=page.locator('#quick-translation');
  const coords=async(y)=>page.locator('#comic-deck .comic-page').first().evaluate((f,y)=>{const r=f.getBoundingClientRect();return {x:r.left+r.width*.5,y:r.top+r.height*y/15000};},y);
  const position=()=>page.evaluate(()=>{const s=document.querySelector('#scroll'),f=document.querySelector('#comic-deck .comic-page');return {top:s.scrollTop,h:s.clientHeight,frameHeight:f.getBoundingClientRect().height,page:document.querySelector('#page').value};});
  const initial=await position();
  let first=await coords(238),second=await coords(503),third=await coords(798);
  await page.touchscreen.tap(first.x,first.y);
  await card.waitFor({state:'visible'});
  await page.waitForFunction(()=>document.querySelector('.quick-status')?.textContent.includes('Translating'));
  await page.touchscreen.tap(first.x,first.y);
  await page.waitForTimeout(70);
  assert.equal(requests.filter(x=>x==='HELLO WORLD').length,1,'same pending bubble does not resend');
  await page.touchscreen.tap(second.x,second.y);
  await page.locator('.quick-meaning').filter({hasText:'اکنون آماده‌ام'}).waitFor({timeout:6000});
  await page.waitForTimeout(750);
  assert.equal(await page.locator('.quick-meaning').textContent(),'اکنون آماده‌ام','late first reply cannot overwrite second');
  assert.deepEqual(await position(),initial,'opening/switching card preserves scroll, viewport and page');
  const h=await card.evaluate(e=>e.getBoundingClientRect().height);
  assert.ok(h<=780*.27,'short card small '+h);
  await page.screenshot({path:artifacts+'/beta6-quick-card.png'});
  // More must actually expose original text and additional controls.
  await card.locator('[data-quick-label=more]').tap();
  await card.locator('.quick-original').waitFor({state:'visible'});
  await card.locator('[data-quick-label=edit]').waitFor({state:'visible'});
  await card.locator('.quick-detail').waitFor({state:'visible'});
  await page.screenshot({path:artifacts+'/beta6-more.png'});
  await card.locator('[data-quick-label=move]').tap();
  assert.equal(await card.getAttribute('data-side'),'top');
  await card.locator('[data-quick-label=move]').tap();
  assert.equal(await card.getAttribute('data-side'),'bottom');
  await card.locator('[data-quick-label=move]').tap(); // restore Auto
  await card.locator('[data-quick-label=more]').tap();
  assert.equal(await card.locator('.quick-detail').isVisible(),false);
  await page.evaluate(()=>{const root=document.documentElement;root.style.setProperty('--safe-area-inset-top','36px');root.style.setProperty('--safe-area-inset-bottom','28px');root.style.setProperty('--safe-area-inset-left','4px');root.style.setProperty('--safe-area-inset-right','6px');});
  await page.waitForFunction(()=>document.querySelector('#quick-translation').getBoundingClientRect().x>=13);
  const bounded=await card.evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom};});
  assert.ok(bounded.x>=13&&bounded.y>=45&&bounded.right<=345&&bounded.bottom<=743,JSON.stringify(bounded));
  await card.locator('.quick-close').tap();await card.waitFor({state:'hidden'});
  assert.deepEqual(await position(),initial);
  for(let i=0;i<10;i++){
    const p=i%2===0?first:second;await page.touchscreen.tap(p.x,p.y);
    await page.locator('.quick-meaning').filter({hasText:i%2===0?'سلام دنیا':'اکنون آماده‌ام'}).waitFor({timeout:6000});
  }
  assert.equal(await page.locator('.quick-meaning').textContent(),'اکنون آماده‌ام');
  const cdp=await context.newCDPSession(page);
  const word=await page.locator('#comic-deck .comic-page').first().evaluate(f=>{const r=f.getBoundingClientRect();return {x:r.left+r.width*.37,y:r.top+r.height*798/15000};});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[word]});
  await page.waitForTimeout(620);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.locator('.quick-kind').filter({hasText:'Word'}).waitFor({timeout:5000});
  await page.touchscreen.tap(third.x,third.y);await page.locator('.quick-kind').filter({hasText:'Dialogue'}).waitFor();
  await page.locator('.quick-meaning').filter({hasText:'در را باز کن'}).waitFor();
  assert.equal(await card.locator('[data-quick-label=online]').isVisible(),false,'incomplete OCR still automatically translates when allowed');
  assert.ok((await card.locator('.quick-status').textContent()).includes('incomplete'),'retain provisional warning');
  await page.touchscreen.tap(second.x,second.y);await page.locator('.quick-meaning').filter({hasText:'اکنون آماده‌ام'}).waitFor();
  await card.locator('[data-quick-label=original]').tap();
  await card.locator('[data-quick-label=edit]').tap();
  await card.locator('textarea').fill('HELLO AGAIN');
  await card.locator('button[type=submit]').tap();
  await page.locator('.quick-meaning').filter({hasText:'دوباره سلام'}).waitFor({timeout:6000});
  await card.locator('.quick-close').tap();
  await page.touchscreen.tap(second.x,second.y);
  await page.locator('.quick-meaning').filter({hasText:'دوباره سلام'}).waitFor({timeout:6000});
  const permanent=await page.evaluate(async()=>{const {get,all}=await import('./storage.mjs');const id=(await get('prefs','active')).value;const row=await get('pages',[id,1]);return {batches:(await all('batches',id)).length,edits:row.sourceEdits.length,raw:row.ocr.groups[1].words[0][0]};});
  assert.deepEqual(permanent,{batches:0,edits:1,raw:'READY'});
  await card.locator('[data-quick-label=study]').tap();
  await page.locator('#layout.sheet-open').waitFor();
  await page.locator('#comic-return').tap();
  await page.locator('#comic-deck .page-tile canvas').first().waitFor({timeout:30000});
  const restored=await position();
  assert.ok(Math.abs(restored.top-initial.top)<3,'explicit study returns to original scroll offset');
  second=await coords(503);await page.touchscreen.tap(second.x,second.y);await page.locator('.quick-meaning').filter({hasText:'دوباره سلام'}).waitFor({timeout:5000});
  // Scroll out of the selected bubble. The card must not follow another speaker.
  await page.locator('#scroll').evaluate(s=>s.scrollTop+=1200);await card.waitFor({state:'hidden'});
  // Settings still contain the original layout option for text books only.
  await page.locator('#settings').tap();await page.locator('[data-settings-page=reading]').tap();
  assert.equal(await page.locator('#reading-mode').isVisible(),false);
  await page.locator('[data-settings-page=translation]').tap();
  await page.locator('#online-permission').evaluate(el=>{el.checked=false;el.dispatchEvent(new Event('change',{bubbles:true}));});
  await page.locator('#preferences [data-close]').tap();
  await page.locator('#scroll').evaluate(s=>s.scrollTop=0);
  await page.waitForTimeout(250);third=await coords(798);
  const count=requests.length;
  await page.touchscreen.tap(third.x,third.y);await card.waitFor({state:'visible'});
  await card.locator('[data-quick-label=online]').waitFor({state:'visible'});
  assert.equal(requests.length,count,'automatic translation disabled sends no text');
  await card.locator('.quick-close').tap();
  // Open the actual immersive reader (the user's screenshot overlapped status bar).
  await page.locator('#full').tap();
  await page.waitForFunction(()=>document.documentElement.classList.contains('comic-immersive'));
  await page.waitForTimeout(250);second=await coords(503);
  await page.touchscreen.tap(second.x,second.y);await card.waitFor({state:'visible'});
  await card.locator('[data-quick-label=more]').tap();
  await card.locator('[data-quick-label=move]').tap();
  assert.equal(await card.getAttribute('data-side'),'top');
  const immersive=await card.evaluate(e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom};});
  assert.ok(immersive.top>=45&&immersive.bottom<=743,JSON.stringify(immersive));
  await page.screenshot({path:artifacts+'/beta6-safe-immersive.png'});
  await card.locator('[data-quick-label=move]').tap();await card.locator('[data-quick-label=move]').tap();
  await card.locator('.quick-close').tap();await page.locator('#comic-exit-focus').tap();
  await page.waitForFunction(()=>!document.documentElement.classList.contains('comic-immersive'));
  // Wider phone and larger text: short result remains accessible.
  await page.setViewportSize({width:412,height:915});
  await page.evaluate(()=>document.documentElement.style.fontSize='150%');
  await page.waitForTimeout(300);first=await coords(238);
  await page.touchscreen.tap(first.x,first.y);await card.waitFor({state:'visible'});
  await card.locator('[data-quick-label=online]').waitFor({state:'visible'});
  assert.ok(await card.locator('.quick-close').isVisible());
  await page.screenshot({path:artifacts+'/beta6-large-text.png'});
  await card.locator('.quick-close').tap();
  console.log('Native quick reader: touch, first tap, stable viewport, delayed replies, repeated tap cache, corrected source persistence, scroll dismissal, offline privacy, 360/412 width and larger text passed.');
  console.log('Timing entries (metadata only):',JSON.stringify(await page.evaluate(()=>window.bookWormPerf())));
  await page.close();
  const video=await page.video()?.path();if(video)console.log('Synthetic test recording',video);
}finally{await context.close();await browser.close();await new Promise(ok=>server.close(ok));}
