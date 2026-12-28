// Touch integration for native-only reader controls in both PDF Study and comic mode.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {chromium} from 'playwright';
import {imagePdf} from './webtoon-browser.mjs';
const root=resolve('work/android-web');
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.ttf':'font/ttf','.png':'image/png'};
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://127.0.0.1').pathname;
  const file=resolve(root,'.'+(path==='/'?'/index.html':path));if(!file.startsWith(root+sep))throw Error();
  res.writeHead(200,{'content-type':mime[extname(file)]||'application/octet-stream'}).end(await readFile(file));
 }catch{res.writeHead(404).end();}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const browser=await chromium.launch(process.env.BW_CHROMIUM?{executablePath:process.env.BW_CHROMIUM,args:['--no-sandbox']}:{});
const context=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:844},deviceScaleFactor:2,serviceWorkers:'block'});
try{
 const origin='http://127.0.0.1:'+server.address().port;
 await context.addInitScript(()=>{globalThis.__immersive=[];globalThis.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{BookWormNative:{stopSpeech:async()=>{},setReaderImmersive:async({enabled})=>{globalThis.__immersive.push(enabled);},info:async()=>({version:'2.3.2'})},ComicOcrNative:{warm:async()=>{}}}};});
 await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
 const page=await context.newPage();page.on('console',m=>{if(m.type()==='error')console.log(m.text());});page.on('pageerror',e=>console.log(e));await page.goto(origin+'/');
 await page.waitForFunction(()=>document.querySelector('#translation-setup')?.dataset.configured==='true');
 await page.waitForFunction(()=>document.querySelector('#about-version')?.textContent==='2.3.2');
 const fixture=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=800;c.height=4500;const g=c.getContext('2d');g.fillStyle='#ded9cc';g.fillRect(0,0,c.width,c.height);g.fillStyle='#112233';g.font='bold 34px sans-serif';g.fillText('SYNTHETIC CONTROL TEST',120,350);return c.toDataURL('image/jpeg',.9).split(',')[1]});
 await page.locator('#import-file').setInputFiles({name:'Original controls.pdf',buffer:imagePdf(Buffer.from(fixture,'base64'),800,4500),mimeType:'application/pdf'});
 await page.locator('#import-layout').waitFor();
 await page.locator('#import-layout').evaluate(el=>{el.value='webtoon';el.dispatchEvent(new Event('change',{bubbles:true}));});
 await page.locator('#import-language .primary').tap();
 await page.locator('#comic-deck .comic-page canvas').first().waitFor({timeout:15000}).catch(async e=>{console.log(await page.evaluate(()=>({notice:document.querySelector('#notice').textContent,reader:document.querySelector('#reader').hidden,dialog:document.querySelector('#import-language').open,deck:document.querySelector('#comic-deck').outerHTML.slice(0,1000),layout:document.querySelector('#import-layout').value})));throw e;});
 const w=selector=>page.locator(selector).evaluate(el=>el.getBoundingClientRect().width);
 const full=async()=>{const before=await page.locator('#scroll').evaluate(el=>el.clientHeight);await page.locator('#full').tap();await page.waitForFunction(h=>document.querySelector('#scroll').clientHeight>h&&document.documentElement.classList.contains('comic-immersive'),before);assert.equal(await page.locator('.controls').isVisible(),false);assert.equal(await page.locator('.topbar').isVisible(),false);await page.locator('#comic-exit-focus').tap();await page.waitForFunction(()=>!document.documentElement.classList.contains('comic-immersive'));assert.equal(await page.locator('.controls').isVisible(),true);};
 const fit=async(selector)=>{const before=await w(selector);assert.ok(before>300,'width baseline '+before);await page.locator('#fit').tap();await page.waitForFunction(([selector,width])=>document.querySelector(selector)?.getBoundingClientRect().width<width*.7,[selector,before]);const fitted=await w(selector);await page.locator('#fit').tap();await page.waitForFunction(([selector,width])=>Math.abs(document.querySelector(selector)?.getBoundingClientRect().width-width)<3,[selector,before]);console.log(selector+' width '+before+' → '+fitted+' → '+await w(selector));};
 await full();await fit('#comic-deck .comic-page');
 await page.locator('#open-panel').tap();await page.locator('#comic-return').waitFor();await page.locator('#sheet canvas').first().waitFor({timeout:30000});
 if(await page.locator('#dismiss').isVisible()) await page.locator('#dismiss').tap();
 await page.waitForFunction(()=>document.querySelector('#sheet').getBoundingClientRect().width>300);
 const style=await page.locator('#comic-return').evaluate(el=>({bg:getComputedStyle(el).backgroundColor,border:getComputedStyle(el).borderTopColor,icon:getComputedStyle(el,'::before').width,color:getComputedStyle(el).color,peer:getComputedStyle(document.querySelector('#shelf')).color}));
 assert.equal(style.bg,'rgba(0, 0, 0, 0)');assert.equal(style.border,'rgba(0, 0, 0, 0)');assert.equal(style.icon,'21px');assert.equal(style.color,style.peer);
 await full();await fit('#sheet');
 assert.deepEqual(await page.evaluate(()=>__immersive),[true,false,true,false]);
 console.log('Native reader controls: actual touch Fit toggles and changes PDF and comic sizes, fullscreen increases content area, exit restores, native bridge invoked, study icon matches peers.');
}finally{await context.close();await browser.close();await new Promise(ok=>server.close(ok));}
