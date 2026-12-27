// Intentionally use touch input on the real native themed-select module rather
// than calling select.click(), which never reproduced the user's WebView bug.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const app=new URL('../app/',import.meta.url);
const fixture=`<!doctype html><html data-native-android="true" data-palette="terracotta"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/native-settings-ui.css"><style>#preferences{padding:10px;height:75dvh}#preferences .settings-row{margin-top:5px}</style>
<body><button id="open-settings">Settings</button><dialog id="preferences"><label class="settings-row">Interface language<select id="interface-language"><option>English</option><option>فارسی</option><option>Deutsch</option><option>日本語</option><option>Français</option><option>العربية</option><option>Русский</option><option>한국어</option><option>简体中文</option><option>繁體中文</option></select></label><label class="settings-row">Color mode<select id="appearance-mode"><option>System</option><option>Light</option><option>Dark</option></select></label></dialog>
<script type="module">import {installThemedSelects} from '/native-select.mjs';installThemedSelects(); document.querySelector('#open-settings').onclick=()=>document.querySelector('#preferences').showModal();window.testReady=true;</script></body></html>`;
const files=new Set(['style.css','native-settings-ui.css','native-select.mjs']);
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname.slice(1);
  try{
    if(!path){res.setHeader('content-type','text/html');res.end(fixture);return;}
    if(!files.has(path)){res.writeHead(404).end();return;}
    res.setHeader('content-type',path.endsWith('.mjs')?'application/javascript':'text/css');
    res.end(await readFile(new URL(path,app)));
  }catch{res.writeHead(500).end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
  browser=await chromium.launch();
  const context=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:412,height:844},deviceScaleFactor:2});
  const page=await context.newPage();
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  await page.waitForFunction(()=>window.testReady);
  await page.locator('#open-settings').tap();
  const popup=page.locator('#native-select-menu');
  const openCount={};
  for(const selector of ['#interface-language','#appearance-mode']){
    const select=page.locator(selector),initial=await select.inputValue();
    openCount[selector]=0;
    for(let i=0;i<20;i++){
      await select.tap();
      await popup.waitFor({state:'visible'});
      // This is the interval in which the initial click previously dismissed.
      await page.waitForTimeout(80);
      assert.equal(await popup.evaluate(d=>d.open),true,selector+' '+i);
      assert.equal(await select.inputValue(),initial,'opening should not select an option');
      await popup.locator('header button').tap();
      await popup.waitFor({state:'hidden'});
      openCount[selector]++;
    }
    await select.tap();await popup.waitFor({state:'visible'});
    await popup.locator('.native-select-option').nth(1).tap();await popup.waitFor({state:'hidden'});
    assert.notEqual(await select.inputValue(),initial,'a deliberate second tap selects');
  }
  // An actual press on the select must not produce a dialog before release.
  const rect=await page.locator('#interface-language').boundingBox();
  const cdp=await context.newCDPSession(page);
  const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  await page.waitForTimeout(50);
  assert.equal(await popup.evaluate(d=>d.open),false,'opening remains deferred while the finger is down');
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await popup.waitFor({state:'visible'});
  await page.touchscreen.tap(2,2);
  await popup.waitFor({state:'hidden'});
  // Keyboard opening and Escape retain accessible focus behavior.
  await page.locator('#appearance-mode').focus();
  await page.keyboard.press('Enter');await popup.waitFor({state:'visible'});
  await page.keyboard.press('Escape');await popup.waitFor({state:'hidden'});
  assert.equal(await page.locator('#appearance-mode').evaluate(el=>el===document.activeElement),true);
  assert.equal(await page.locator('#appearance-mode').evaluate(el=>getComputedStyle(el).webkitTapHighlightColor),'rgba(0, 0, 0, 0)');
  console.log('native themed select: '+JSON.stringify(openCount)+' successful first touches, intentional selection, backdrop and keyboard dismissal');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
