import {mergeSourceEdits} from '../app/source-corrections.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {boundsFor,mergeBubbleData,withSourceEdit,adjustedSelection,freshBubble,pointInFrame,looksBlank,quickBounds} from '../app/quick-reader.mjs';
import {selection} from '../app/translation.mjs';
const a={kind:'paragraph',words:[['HELLO',.2,.15,.1,.01,95],['WORLD',.33,.15,.15,.01,95]]};
const b={kind:'paragraph',words:[['LEVEL',.2,.4,.1,.01,95],['10',.32,.4,.08,.01,95]]};
const edited={kind:'paragraph',words:[['HELLO',.2,.15,.1,.01,95],['AGAIN',.33,.15,.15,.01,95]],ocrRevision:'eng-comic-ocr-v10'};
test('targeted reread replaces old overlapping words, not independent bubble or geometry',()=>{
 const old={page:1,method:'eng-comic-ocr-v9',groups:[a,b]};
 const data=mergeBubbleData(old,{page:1,method:'eng-comic-ocr-v10',groups:[edited]});
 assert.equal(data.groups.length,2);
 assert.equal(data.groups[0].words[1][0],'AGAIN');
 assert.equal(data.groups[1].words[1][0],'10');
 assert.equal(freshBubble(data,{g:0,w:0}),true);
 assert.equal(freshBubble(data,{g:1,w:0},true),false);
 assert.equal(freshBubble(data,{g:1,w:0},false),true);
 assert.equal(freshBubble({...data,groups:[{...a,ocrRevision:'eng-comic-ocr-v6'}]},{g:0,w:0},false),true);
});
test('source correction is separate from OCR and remains stable after neighboring text changes',async()=>{
 const raw=await selection([a,b],1,0,0,'paragraph','en');
 const box=boundsFor(a);const old={ocr:{page:1,method:'eng-comic-ocr-v10',groups:[a,b]}};
 const row=withSourceEdit(old,'paragraph',box,'Hello again!');
 assert.equal(row.ocr.groups[0].words[1][0],'WORLD','raw OCR preserved');
 const next=await adjustedSelection(raw,row,a);
 assert.equal(next.original,'Hello again!');assert.ok(next.sourceEdited);assert.notEqual(next.batch,raw.batch);
 const nextRaw=await selection([edited,b],1,0,0,'paragraph','en');
 const after=await adjustedSelection(nextRaw,row,edited);assert.equal(after.batch,next.batch);assert.equal(after.original,next.original);
 const other=await selection([edited,b],1,1,1,'paragraph','en');
 assert.equal((await adjustedSelection(other,row,b)).original,'LEVEL 10');
});
test('coordinates are invariant to page width and zoom',()=>{
 const frame={getBoundingClientRect:()=>({left:11,top:-900,width:400,height:7500})};
 const p=pointInFrame(frame,211,975,1.5);
 assert.equal(p.x,.5);assert.equal(p.y,.25);assert.equal(p.scale,1.5);
});

const view={left:0,top:0,width:390,height:844},safe={left:0,right:0,top:35,bottom:29},scroll={top:0,bottom:844};
test('safe-area card is pinned away from Android system bars and selected bubble',()=>{
 const nearBottom={top:650,bottom:750};const p=quickBounds({view,scroll,safe,anchor:nearBottom,cardHeight:150});
 assert.equal(p.side,'top');assert.ok(p.top>=44);assert.ok(p.bottom<=806);assert.ok(p.maxHeight<=211);assert.ok(p.left>=9);assert.ok(p.left+p.width<=381);
 const nearTop={top:90,bottom:200};const q=quickBounds({view,scroll,safe,anchor:nearTop,cardHeight:150,previousSide:'top'});assert.equal(q.side,'bottom');
 const centered=quickBounds({view,scroll,safe,anchor:{top:360,bottom:420},previousSide:'top',cardHeight:150});assert.equal(centered.side,'top');
});
test('manual placement remains stable and all card dimensions fit keyboard/pinch visual viewport',()=>{
 const smaller={left:35,top:110,width:240,height:310};
 const p=quickBounds({view:smaller,scroll,safe,anchor:{top:270,bottom:320},manualSide:'bottom',expanded:true,cardHeight:700});
 assert.equal(p.side,'bottom');assert.ok(p.left>=44);assert.ok(p.left+p.width<=266);assert.ok(p.top>=154);assert.ok(p.bottom<=382);assert.ok(p.maxHeight<=p.bottom-p.top);assert.ok(p.maxHeight<smaller.height);
});

test('new native OCR revision replaces stale complete data with honest incomplete warning',()=>{
 const old={page:1,method:'eng-comic-ocr-v9',groups:[{...a,quality:{complete:true}}]};
 const data=mergeBubbleData(old,{page:1,method:'eng-comic-ocr-v10',groups:[{...edited,quality:{complete:false}}]});
 assert.equal(data.groups[0].words[1][0],'AGAIN');assert.equal(data.groups[0].quality.complete,false);assert.equal(freshBubble(data,{g:0,w:0}),true);
});

test('source corrections in backups preserve unrelated edits and prefer newer overlapping text',()=>{
 const first={mode:'paragraph',box:boundsFor(a),text:'newer',updated:40};
 const older={...first,text:'older',updated:4};
 const independent={mode:'paragraph',box:boundsFor(b),text:'other region',updated:20};
 const word={mode:'word',box:boundsFor(a,0),text:'word only',updated:5};
 assert.deepEqual(mergeSourceEdits([first,word],[older,independent]).map(e=>e.text),['word only','other region','newer']);
 assert.deepEqual(mergeSourceEdits([first],[{...first,text:'later import',updated:50}]).map(e=>e.text),['later import']);
 assert.deepEqual(mergeSourceEdits([first],[{mode:'word',box:{x:2,y:0,w:1,h:1},text:'bad'}]).map(e=>e.text),['newer']);
});

// WebKit can expose a DOM collection without an iterable protocol.
test('blank detection accepts a non-iterable canvas NodeList',()=>{
 const rect={left:0,top:0,right:100,bottom:100,width:100,height:100};
 const pixels=new Uint8ClampedArray(16*4).fill(230);
 const canvas={width:100,height:100,getBoundingClientRect:()=>rect,getContext:()=>({getImageData:()=>({data:pixels})})};
 const frame={getBoundingClientRect:()=>rect,querySelectorAll:()=>({0:canvas,length:1})};
 assert.equal(looksBlank(frame,{x:.5,y:.5}),true);
 pixels[0]=pixels[1]=pixels[2]=0;
 assert.equal(looksBlank(frame,{x:.5,y:.5}),false);
});
