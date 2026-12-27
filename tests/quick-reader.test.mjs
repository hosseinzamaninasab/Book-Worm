import test from 'node:test';
import assert from 'node:assert/strict';
import {boundsFor,mergeBubbleData,withSourceEdit,adjustedSelection,freshBubble,pointInFrame} from '../app/quick-reader.mjs';
import {selection} from '../app/translation.mjs';
const a={kind:'paragraph',words:[['HELLO',.2,.15,.1,.01,95],['WORLD',.33,.15,.15,.01,95]]};
const b={kind:'paragraph',words:[['LEVEL',.2,.4,.1,.01,95],['10',.32,.4,.08,.01,95]]};
const edited={kind:'paragraph',words:[['HELLO',.2,.15,.1,.01,95],['AGAIN',.33,.15,.15,.01,95]],ocrRevision:'eng-comic-ocr-v9'};
test('targeted reread replaces old overlapping words, not independent bubble or geometry',()=>{
 const old={page:1,method:'eng-comic-ocr-v8',groups:[a,b]};
 const data=mergeBubbleData(old,{page:1,method:'eng-comic-ocr-v9',groups:[edited]});
 assert.equal(data.groups.length,2);
 assert.equal(data.groups[0].words[1][0],'AGAIN');
 assert.equal(data.groups[1].words[1][0],'10');
 assert.equal(freshBubble(data,{g:0,w:0}),true);
 assert.equal(freshBubble(data,{g:1,w:0}),false);
});
test('source correction is separate from OCR and remains stable after neighboring text changes',async()=>{
 const raw=await selection([a,b],1,0,0,'paragraph','en');
 const box=boundsFor(a);const old={ocr:{page:1,method:'eng-comic-ocr-v9',groups:[a,b]}};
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
