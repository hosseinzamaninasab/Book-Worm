import test from 'node:test';
import assert from 'node:assert/strict';
import {hasSavedTranslations,newTranslationStatus,refreshNativeSettings} from '../app/native-settings-ui.mjs';
import {extraLocales} from '../app/interface-locales.mjs';
import {languageOrder} from '../app/languages.mjs';
import {readFile} from 'node:fs/promises';

test('saved translations are actual text for the selected language, not OCR or auto-save preference',()=>{
  const batches=[
    {id:'batch-persian',result:{words:[null,'سلام']}},
    {id:'de:batch',result:{paragraph:''}},
    {id:'en:batch',result:{sentences:[null,'Hello']}}
  ];
  const corrections=[{id:'fr:word',meaning:'Bonjour'}];
  assert.equal(hasSavedTranslations(batches,corrections,'fa'),true);
  assert.equal(hasSavedTranslations(batches,corrections,'de'),false);
  assert.equal(hasSavedTranslations(batches,corrections,'en'),true);
  assert.equal(hasSavedTranslations(batches,corrections,'fr'),true);
  assert.equal(hasSavedTranslations(batches,corrections,'ar'),false);
  assert.equal(hasSavedTranslations([],[], 'fa'),false);
});
test('new translation availability remains separate from library and stored results',()=>{
  const book={language:'en-comic'};
  assert.equal(newTranslationStatus({book,target:'fa',allowOnline:true,online:false}),'newOffline');
  assert.equal(newTranslationStatus({book,target:'fa',allowOnline:true,online:true}),'newOnline');
  assert.equal(newTranslationStatus({book,target:'fa',allowOnline:false,online:true}),'autoOff');
  assert.equal(newTranslationStatus({book,target:'en',allowOnline:true,online:true}),'sameLanguage');
});
test('refresh labels are native only; async obsolete status cannot overwrite newer selection',async()=>{
  const nodes=Object.fromEntries(['native-target-language','native-offline-summary','preferences','native-book-status','native-auto-save-status','native-new-status','native-saved-status'].map(id=>[id,{open:true,textContent:'',hidden:true}]));
  const doc={documentElement:{dataset:{nativeAndroid:'false'},lang:'fa'},querySelector:selector=>nodes[selector.slice(1)]};
  const book={key:'fixture',language:'en'};
  const state={book,target:'fa',allowOnline:true,saveOffline:false,online:false};
  await refreshNativeSettings(state,doc,()=>{throw new Error('must not inspect web state')});
  assert.equal(nodes['native-target-language'].hidden,true);
  doc.documentElement.dataset.nativeAndroid='true';
  let release;
  const delayed=new Promise(resolve=>{release=resolve;});
  const old=refreshNativeSettings(state,doc,()=>delayed);
  await refreshNativeSettings({...state,target:'de'},doc,async()=>[]);
  assert.equal(nodes['native-target-language'].textContent,'Deutsch');
  assert.equal(nodes['native-saved-status'].textContent,'هنوز برای این زبان ذخیره نشده');
  release([{id:'batch',result:{paragraph:'سلام'}}]);await old;
  assert.equal(nodes['native-saved-status'].textContent,'هنوز برای این زبان ذخیره نشده');
  assert.equal(nodes['native-new-status'].textContent,'برای ترجمه متن جدید به اینترنت متصل شوید');
});
test('dedication appears before purpose and credits and includes user name in all UI languages',async()=>{
  const html=await readFile(new URL('../app/index.html',import.meta.url),'utf8');
  assert.ok(html.indexOf('id="about-dedication"')<html.indexOf('id="about-purpose"'));
  assert.ok(html.indexOf('id="about-dedication"')<html.indexOf('id="about-collaboration"'));
  assert.match(html,/I dedicate this app to my beautiful love, Mahsa\./);
  assert.equal(extraLocales['#about-dedication'].fa,'این اپ رو تقدیم می‌کنم به عشق زیبام، مهسا.');
  for(const language of languageOrder.filter(l=>l!=='en'))assert.ok(extraLocales['#about-dedication'][language],language);
});
