import test from 'node:test';
import assert from 'node:assert/strict';
import {createNativeTapGesture,nativeTapPreference,automaticOcrPreference,installNativeTouchRouter} from '../app/native-reading-gestures.mjs';
const tap=(now,x=100,y=100,scope='book:1',source='touch')=>({scope,x,y,now,source});
test('native default uses a single deliberate tap and enables local automatic OCR while preserving explicit off',()=>{
  assert.equal(nativeTapPreference(undefined),'single');assert.equal(nativeTapPreference('double'),'double');
  assert.equal(automaticOcrPreference(undefined),true);assert.equal(automaticOcrPreference(true),true);assert.equal(automaticOcrPreference(false),false);
  const g=createNativeTapGesture();assert.equal(g.accept(undefined,tap(100)),true);assert.equal(g.accept('single',tap(110)),true);
});
test('double tap requires nearby releases on same page and consumes a pair once',()=>{
  const g=createNativeTapGesture();assert.equal(g.accept('double',tap(100)),false);assert.equal(g.accept('double',tap(350,119,108)),true);
  assert.equal(g.accept('double',tap(370)),false);assert.equal(g.accept('double',tap(900)),false,'expired tap cannot trigger');
  assert.equal(g.accept('double',tap(950,200)),false,'distant selection is first tap');assert.equal(g.accept('double',tap(1000,200,100,'book:2')),false,'different page is first tap');
  assert.equal(g.accept('double',tap(1030,200,100,'book:2','mouse')),false,'different pointer type does not combine');
  g.clear();assert.equal(g.accept('double',tap(1100)),false,'drag, scrolling or navigation reset');
  assert.equal(g.accept('double',tap(1250)),true);
});
test('long press selects a word in either mode and clears pending double taps',()=>{
  const g=createNativeTapGesture();assert.equal(g.accept('double',tap(100)),false);
  assert.equal(g.accept('double',{...tap(780),long:true}),true);assert.equal(g.accept('double',tap(810)),false);
  g.clear();assert.equal(g.accept('single',{...tap(1400),long:true}),true);
});

function fixture(){
  const listeners={},target={id:'comic'},actions=[];let time=10;
  const host={addEventListener:(type,fn)=>{listeners[type]=fn;}};
  const router=installNativeTouchRouter(host,{enabled:()=>true,eligible:el=>el===target,targetAt:()=>target,now:()=>time,fallbackDelay:0,onTap:(event,mode)=>actions.push([mode,event.clientX,event.clientY]),onCancel:()=>{},onFinish:()=>{}});
  const fire=(type,props={})=>{let prevented=false;listeners[type]({target,pointerType:'touch',pointerId:1,isPrimary:true,clientX:100,clientY:100,cancelable:true,preventDefault:()=>{prevented=true;},...props});return prevented;};
  const point=(x=100,y=100,id=1)=>({identifier:id,clientX:x,clientY:y});
  return {router,actions,fire,point,at:t=>{time=t;}};
}
test('raw touchscreen plus compatibility PointerEvents dispatch exactly one deliberate release',async()=>{
  const {router,actions,fire,point,at}=fixture();
  fire('pointerdown');fire('touchstart',{touches:[point()]});at(100);fire('pointerup');
  assert.equal(fire('touchend',{changedTouches:[point()],touches:[]}),true);
  assert.deepEqual(actions,[['paragraph',100,100]]);assert.equal(router.ignoreClick({detail:1,clientX:100,clientY:100}),true);
  at(150);fire('pointerdown');fire('touchstart',{touches:[point()]});at(205);fire('pointerup');fire('touchend',{changedTouches:[point()],touches:[]});
  assert.equal(actions.length,2,'a genuine second touch is not swallowed by compatibility dedup');
  await new Promise(r=>setTimeout(r,10));assert.equal(actions.length,2,'no fallback runs a second time');
  assert.equal(router.ignoreClick({detail:0,clientX:100,clientY:100}),false,'keyboard activation is explicit');
});
test('pointer-only native WebView fallback handles release, and cancel/multitouch never OCRs',async()=>{
  const {router,actions,fire,point,at}=fixture();
  fire('pointerdown');at(100);fire('pointerup');assert.ok(router.ignoreClick({detail:1,clientX:100,clientY:100}),'click arriving before deferred pointerup cannot duplicate it');
  await new Promise(r=>setTimeout(r,10));assert.deepEqual(actions,[['paragraph',100,100]]);
  at(200);fire('touchstart',{touches:[point()]});fire('touchmove',{touches:[point(100,300)]});at(300);fire('touchend',{changedTouches:[point()],touches:[]});
  at(400);fire('touchstart',{touches:[point()]});fire('touchstart',{touches:[point(),point(150,100,2)]});fire('touchend',{changedTouches:[point()],touches:[point(150,100,2)]});
  at(500);fire('touchstart',{touches:[point()]});fire('touchcancel',{changedTouches:[point()]});assert.equal(actions.length,1);
  at(700);fire('touchstart',{touches:[point()]});at(1300);fire('touchend',{changedTouches:[point()],touches:[]});assert.deepEqual(actions.at(-1),['word',100,100]);
});

test('document capture completes both taps after OCR replaces the original hit target',()=>{
  const listeners={},first={id:'old-hit'},replacement={id:'new-layer'},outside={id:'outside'};
  let target=first,time=10;const taps=[],g=createNativeTapGesture();
  const doc={addEventListener:(type,fn)=>{listeners[type]=fn;}};
  const host={ownerDocument:doc,contains:el=>el===target,addEventListener:()=>assert.fail('Release listener must survive the detached word target')};
  const router=installNativeTouchRouter(host,{enabled:()=>true,eligible:el=>el===target,targetAt:()=>target,now:()=>time,onTap:event=>taps.push(g.accept('double',{scope:'study:1',x:event.clientX,y:event.clientY,now:time})),onCancel:()=>g.clear()});
  const point={identifier:1,clientX:100,clientY:100};
  const start=el=>listeners.touchstart({target:el,touches:[point]});
  const end=el=>listeners.touchend({target:el,changedTouches:[point],touches:[],cancelable:true,preventDefault(){}});
  start(first);assert.equal(router.active,true);
  target=replacement;time=50;end(first); // old child gone before document release
  assert.deepEqual(taps,[false]);assert.equal(router.active,false);
  time=160;start(replacement);time=200;end(replacement);
  assert.deepEqual(taps,[false,true]);assert.equal(router.active,false);
  start(outside);end(outside);assert.deepEqual(taps,[false,true]);
});
