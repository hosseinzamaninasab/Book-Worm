import test from 'node:test';
import assert from 'node:assert/strict';
import {createNativeTapGesture,nativeTapPreference,automaticOcrPreference} from '../app/native-reading-gestures.mjs';
const tap=(now,x=100,y=100,scope='book:1',source='touch')=>({scope,x,y,now,source});
test('native default uses a single deliberate tap and enables local automatic OCR while preserving explicit off',()=>{
  assert.equal(nativeTapPreference(undefined),'single');assert.equal(nativeTapPreference('double'),'double');
  assert.equal(automaticOcrPreference(undefined),true);assert.equal(automaticOcrPreference(true),true);assert.equal(automaticOcrPreference(false),false);
  const g=createNativeTapGesture();assert.equal(g.accept(undefined,tap(100)),true);assert.equal(g.accept('single',tap(110)),true);
});
test('double tap requires nearby releases on same page and consumes a pair once',()=>{
  const g=createNativeTapGesture();assert.equal(g.accept('double',tap(100)),false);assert.equal(g.accept('double',tap(350,119,108)),true);
  assert.equal(g.accept('double',tap(370)),false);assert.equal(g.accept('double',tap(800)),false,'expired tap cannot trigger');
  assert.equal(g.accept('double',tap(850,200)),false,'distant selection is first tap');assert.equal(g.accept('double',tap(900,200,100,'book:2')),false,'different page is first tap');
  assert.equal(g.accept('double',tap(930,200,100,'book:2','mouse')),false,'different pointer type does not combine');
  g.clear();assert.equal(g.accept('double',tap(1000)),false,'drag, scrolling or navigation reset');
  assert.equal(g.accept('double',tap(1150)),true);
});
test('long press selects a word in either mode and clears pending double taps',()=>{
  const g=createNativeTapGesture();assert.equal(g.accept('double',tap(100)),false);
  assert.equal(g.accept('double',{...tap(780),long:true}),true);assert.equal(g.accept('double',tap(810)),false);
  g.clear();assert.equal(g.accept('single',{...tap(1400),long:true}),true);
});
