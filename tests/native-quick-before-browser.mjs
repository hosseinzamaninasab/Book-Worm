import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {chromium} from 'playwright';
import {imagePdf} from './webtoon-browser.mjs';
import assert from 'node:assert/strict';
const root=resolve(process.env.BW_BETA4_ROOT||'work/beta4-source/work/android-web'),out=resolve('quick-reader-demo/before');
await mkdir(out,{recursive:true});
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.ttf':'font/ttf','.png':'image/png'};
const server=createServer(async(req,res)=>{try{
 const path=new URL(req.url,'http://127.0.0.1').pathname,f=resolve(root,'.'+(path==='/'?'/index.html':path));if(!f.startsWith(root+sep))throw Error();
 res.writeHead(200,{'content-type':mime[extname(f)]||'application/octet-stream'}).end(await readFile(f));
}catch{res.writeHead(404).end();}});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const browser=await chromium.launch();
const context=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:360,height:780},deviceScaleFactor:2,serviceWorkers:'block',recordVideo:{dir:out,size:{width:360,height:780}}});
try{
 const origin='http://127.0.0.1:'+server.address().port;
 await context.addInitScript(()=>{globalThis.Capacitor={isNativePlatform:()=>true,getPlatform:()=> 'android'};});
 await context.route('**/*',async r=>{
  const u=new URL(r.request().url());if(u.origin===origin)return r.continue();
  if(u.hostname!=='api.mymemory.translated.net')return r.abort();
  if(r.request().method()==='HEAD')return r.fulfill({status:200,headers:{'access-control-allow-origin':'*'},body:''});
  return r.fulfill({status:200,headers:{'access-control-allow-origin':'*','content-type':'application/json'},body:JSON.stringify({responseStatus:200,responseData:{translatedText:'اکنون آماده‌ام'}})});
 });
 const page=await context.newPage();await page.goto(origin+'/');await page.waitForFunction(()=>document.documentElement.dataset.nativeAndroid==='true');
 const source=await page.evaluate(()=>{
  const c=document.createElement('canvas');c.width=800;c.height=15000;
  const x=c.getContext('2d');x.fillStyle='#ded9cc';x.fillRect(0,0,c.width,c.height);x.font='bold 34px sans-serif';x.textAlign='center';
  for(const [text,y] of [['HELLO WORLD',250],['READY NOW',515],['OPEN DOOR',810]]){
   x.fillStyle='white';x.strokeStyle='#222';x.lineWidth=3;x.beginPath();x.ellipse(400,y-11,210,90,0,0,Math.PI*2);x.fill();x.stroke();
   x.fillStyle='#161616';x.fillText(text,400,y);
  }return c.toDataURL('image/jpeg',.97).split(',')[1];
 });
 await page.locator('#import-file').setInputFiles({name:'Original synthetic dialogue.pdf',buffer:imagePdf(Buffer.from(source,'base64'),800,15000),mimeType:'application/pdf'});
 await page.locator('#import-layout').waitFor();
 await page.locator('#import-target').evaluate(el=>{el.value='fa';el.dispatchEvent(new Event('change',{bubbles:true}));});
 await page.locator('#import-language .primary').tap();
 await page.locator('#comic-deck .page-tile canvas').first().waitFor({timeout:30000});
 await page.evaluate(async()=>{
  const store=await import('./storage.mjs'),id=(await store.get('prefs','active')).value;
  const make=(a,b,y)=>({kind:'paragraph',words:[[a,.25,(y-32)/15000,.24,45/15000,97],[b,.51,(y-32)/15000,.24,45/15000,97]]});
  await store.put('pages',{key:[id,1],id:1,book:id,active:'ocr',ocr:{page:1,method:'eng-comic-ocr-v8',groups:[make('HELLO','WORLD',250),make('READY','NOW',515),make('OPEN','DOOR',810)]}});
 });
 const point=await page.locator('#comic-deck .comic-page').first().evaluate(f=>{const r=f.getBoundingClientRect();return {x:r.left+r.width*.43,y:r.top+r.height*503/15000};});
 await page.touchscreen.tap(point.x,point.y);await page.locator('#layout.sheet-open').waitFor({timeout:30000});
 await page.locator('[data-mode=paragraph]').tap();await page.locator('#meaning').filter({hasText:'اکنون آماده‌ام'}).waitFor({timeout:6000});
 assert.equal(await page.locator('#comic-deck').isVisible(),false);
 await page.screenshot({path:out+'/beta4-study-panel.png'});
 await page.waitForTimeout(1700);await page.close();
 console.log('Beta 4 comparison captured: single tap enters full study panel; same synthetic source and target.');
}finally{await context.close();await browser.close();await new Promise(ok=>server.close(ok));}
