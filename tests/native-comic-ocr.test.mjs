import test from 'node:test';
import assert from 'node:assert/strict';
import {bubbleMask,nativeComicGroups,locateBubble,expandBubbleRegion,bubbleGeometry,numericReviewRows,unshearWords} from '../app/native-comic-ocr.mjs';
import {nearestBubble,scanAround} from '../app/hit-test.mjs';
import {comicOrderedWords,reconcileComicReadings,numericReadingConflict} from '../app/comic-ocr.mjs';
import {projectedInkRows,missedLines} from '../app/comic-lines.mjs';
function fixture(invert=false,open=false){
 const w=260,h=190,data=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const inside=((x-130)/99)**2+((y-95)/62)**2<1;
  const glyph=inside&&y>=77&&y<=105&&x>=80&&x<=175&&Math.floor(x/9)%2===0;
  let value=inside?(glyph?(invert?255:0):(invert?0:255)):125;
  if(open&&x<80&&Math.abs(y-95)<8)value=invert?0:255;
  const i=(y*w+x)*4;data.fill(value,i,i+3);data[i+3]=255;
 }
 return {w,h,data};
}
test('tap inside light and dark balloons finds closed surrounding region',()=>{
 for(const dark of [false,true]){
  const {w,h,data}=fixture(dark);
  const mask=bubbleMask(data,w,h,130,92);
  assert.ok(mask);assert.equal(mask.dark,dark);assert.ok(mask.left>=25&&mask.right<=235);
 }
});
test('open region is not falsely isolated',()=>{
 const {w,h,data}=fixture(false,true);
 assert.equal(bubbleMask(data,w,h,130,92),null);
});
test('native word boxes map back to image coordinates; separate bubbles stay separate',()=>{
 const words=[['HELLO',30,20,90,42],['WORLD',100,20,164,42],['NEXT',50,50,115,72],['OTHER',190,130,239,153]].map(([text,x0,y0,x1,y1])=>({text,x0,y0,x1,y1,confidence:95}));
 const groups=nativeComicGroups(words,{x:0,y:0,w:1,h:1},260,190,0,190/260,true);
 assert.deepEqual(groups.map(g=>g.words.map(w=>w[0])),[['HELLO','WORLD','NEXT'],['OTHER']]);
 assert.equal(groups[0].words[0][1],30/260);
});
test('concave speech balloon masks the exterior notch and preserves glyph holes',()=>{
 const w=260,h=190,data=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const shape=x>=45&&x<=214&&y>=30&&y<=159&&!(x>=140&&x<=170&&y<=72);
  const glyph=shape&&x>=113&&x<=139&&y>=90&&y<=103;
  const value=shape?(glyph?255:0):150;
  const i=(y*w+x)*4;data.fill(value,i,i+3);data[i+3]=255;
 }
 const mask=bubbleMask(data,w,h,125,94);
 assert.ok(mask);assert.equal(mask.inside[45*w+150],0);assert.equal(mask.inside[95*w+125],1);
});

test('five-line balloon: first, middle, last and margin taps agree at 100% and 150%, excluding adjacent balloon',()=>{
 const w=420,h=300,data=new Uint8ClampedArray(w*h*4);
 const rows=[[180,240,68,80],[165,255,102,114],[159,261,135,147],[150,270,167,179],[173,247,211,223]];
 const words=['FIRST','SECOND','THIRD','EXPERIMENTAL','SUBJECTS...?'].map((text,i)=>{
  const [x0,x1,y0,y1]=rows[i];return [text,x0/w,y0/h,(x1-x0)/w,(y1-y0)/h,93];
 });
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const shape=((x-210)/122)**2+((y-145)/117)**2<1;
  const neighbor=((x-47)/38)**2+((y-120)/65)**2<1;
  const ink=rows.some(([x0,x1,y0,y1])=>x>=x0&&x<x1&&y>=y0&&y<y1&&Math.floor(x/5)%2===0);
  const value=shape?(ink?0:255):neighbor?255:125,i=(y*w+x)*4;
  data.fill(value,i,i+3);data[i+3]=255;
 }
 const full={x:0,y:0,w:1,h:1};
 const all=rows.map(([l,r,t,b])=>[(l+r)/2,(t+b)/2]);
 const neighbor=bubbleMask(data,w,h,47,120);
 assert.ok(neighbor);
 const neighborGroup={words:[['OTHER',.08,.38,.07,.05,90]],bubble:bubbleGeometry(neighbor,full,w,h)};
 for(const [x,y] of [all[0],all[2],all[4],[210,195]]){
  const mask=bubbleMask(data,w,h,x,y);assert.ok(mask);
  assert.equal(mask.inside[120*w+47],0);
  assert.ok(all.every(([cx,cy])=>mask.inside[Math.round(cy)*w+Math.round(cx)]));
  const target={words:comicOrderedWords(words,h/w),bubble:bubbleGeometry(mask,full,w,h)};
  const result={method:'eng-comic-ocr-v10',groups:[neighborGroup,target]};
  for(const scale of [1,1.5]){
   const point={x:x/w,y:y/h,width:w*scale,height:h*scale,scale};
   const hit=nearestBubble(result,point,'en-comic');assert.equal(hit?.g,1);
   assert.deepEqual(result.groups[hit.g].words.map(word=>word[0]),['FIRST','SECOND','THIRD','EXPERIMENTAL','SUBJECTS...?']);
   assert.equal(nearestBubble(result,{...point,x:47/w,y:120/h},'en-comic')?.g,0);
   assert.equal(nearestBubble(result,{...point,x:77/w,y:260/h},'en-comic'),undefined);
  }
 }
 const point={x:.5,y:.7,width:390,height:7312,scale:1};
 assert.deepEqual(scanAround(point,false,true,true),scanAround({...point,width:585,height:10968,scale:1.5},false,true,true));
});

test('clipped balloon is not reported complete; only affected crop edge expands',()=>{
 const {w,h,data}=fixture();const width=170, cropped=new Uint8ClampedArray(width*h*4);
 for(let y=0;y<h;y++)cropped.set(data.subarray(y*w*4,(y*w+width)*4),y*width*4);
 const result=locateBubble(cropped,width,h,130,95);
 assert.equal(result.mask,null);assert.equal(result.clipped?.right,true);
 const region={x:.12,y:.36,w:.4,h:.2},next=expandBubbleRegion(region,result.clipped,1.5);
 assert.ok(next.w>region.w);assert.equal(next.x,region.x);assert.equal(next.y,region.y);assert.ok(Math.abs(next.h-region.h)<1e-10);
});

test('independent ink projection retains short last line across a large gap',()=>{
 const width=160,height=120,data=new Uint8ClampedArray(width*height*4).fill(255);
 [[20,70,8,18],[30,140,28,38],[20,120,48,58],[20,120,68,78],[75,92,103,109]].forEach(([l,r,t,b])=>{
  for(let y=t;y<b;y++)for(let x=l;x<r;x++)if(x%5!==0)data.fill(0,(y*width+x)*4,(y*width+x)*4+3);
 });
 assert.deepEqual(projectedInkRows(data,width,height).map(r=>r.top),[8,28,48,68,103]);
});

test('only measured alternative readings can correct letters or numeric conflicts',()=>{
 const word=(text,conf,i)=>[text,.1+i*.15,.35,.12,.08,conf];
 const primary=[word('BAY',65,0),word('OIE',64,1),word('10',65,2),word('STUPIO',65,3),word('12',94,4)];
 const pass=[word('SAY',92,0),word('DIE',92,1),word('TO',93,2),word('STUPID',92,3),word('IZ',96,4)];
 assert.deepEqual(reconcileComicReadings(primary,[pass]).words.map(w=>w[0]),['SAY','DIE','10','STUPID','12']);
 assert.deepEqual(reconcileComicReadings(primary,[pass,[word('TO',91,2)]]).words.map(w=>w[0]),['SAY','DIE','TO','STUPID','12']);
 assert.equal(reconcileComicReadings([word('SUBJECTS',90,0)],[[word('SUBJECTS...?',88,0)]]).words[0][0],'SUBJECTS...?');
 assert.equal(reconcileComicReadings([word('SUBJECTS',90,0)],[]).words[0][0],'SUBJECTS');
});


test('stronger luminance threshold closes an antialiased outline without accepting a truly open balloon',()=>{
 const w=260,h=190,data=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const inside=((x-130)/99)**2+((y-95)/62)**2<1;
  const ink=inside&&y>=77&&y<=105&&x>=80&&x<=175&&Math.floor(x/9)%2===0;
  const value=inside?(ink?0:248):(x<40&&Math.abs(y-95)<3?190:188);
  const i=(y*w+x)*4;data.fill(value,i,i+3);data[i+3]=255;
 }
 const recovered=locateBubble(data,w,h,130,92);
 assert.ok(recovered.mask);assert.equal(recovered.mask.inside[95*w+2],0);
 const {w:ow,h:oh,data:open}=fixture(false,true);
 assert.equal(locateBubble(open,ow,oh,130,92).mask,null);
});

test('slant evidence protects real numbers, mixed IDs and punctuation; no blanket replacement',()=>{
 const word=(text,conf,x=.1,w=.10)=>[text,x,.35,w,.08,conf];
 const before=[word('O10',67),word('LEVEL',96,.23),word('010',95,.36),word('RX10',84,.50),word('BATTLE?',78,.64,.18)];
 const a=[word('DID',95,.104),word('LEVEL',96,.232),word('DID',99,.363),word('RXIO',97,.502),word('BATTLE:',96,.64,.18)];
 const b=[word('DID',90,.105),word('LEVEL',96,.230),word('DID',98,.364),word('RXIO',70,.50),word('BATTLE?',94,.64,.18)];
 assert.equal(numericReadingConflict(before[0],a[0]),true);
 assert.equal(numericReadingConflict(word('10',80),word('12',95)),true);
 assert.deepEqual(reconcileComicReadings(before,[a]).words.map(w=>w[0]),['O10','LEVEL','010','RX10','BATTLE?']);
 assert.deepEqual(reconcileComicReadings(before,[a,b]).words.map(w=>w[0]),['DID','LEVEL','010','RX10','BATTLE?']);
});

test('numeric review spans the dialogue for two real OCR measurements and maps deskewed boxes back',()=>{
 const group={words:[['WHY',.15,.10,.10,.04,94],['010',.28,.1,.085,.04,77],['STOP?',.39,.10,.16,.04,92],['NOW!',.25,.16,.13,.04,95]]};
 const rows=numericReviewRows(group,{x:0,y:0,w:1,h:1},2);
 assert.equal(rows.length,1);assert.equal(rows[0].block,true);
 assert.ok(rows[0].x<.15&&rows[0].x+rows[0].w>.55&&rows[0].y+rows[0].h>.2);
 const mapped=unshearWords([{text:'DID',x0:83,y0:34,x1:115,y1:54,confidence:93}],.25,12);
 assert.equal(mapped[0].x0,75);assert.equal(mapped[0].x1,107);
 assert.equal(numericReviewRows({words:[['LEVEL',.15,.1,.15,.04,95],['12',.35,.1,.06,.04,97]]},{x:0,y:0,w:1,h:1},2).length,0);
});

test('line completeness accepts realistic word spacing but still detects a missing line',()=>{
 const regions=[{x:.1,y:.3,w:.65,h:.06},{x:.2,y:.5,w:.4,h:.06}];
 const words=[['YOU',.12,.315,.135,.04,96],['ARE',.33,.315,.14,.04,95],['HERE',.55,.315,.18,.04,97]];
 assert.deepEqual(missedLines(regions,[{words}]),[regions[1]]);
 assert.deepEqual(missedLines([regions[0]],[{words:[words[0],words[2]]}]),[regions[0]]);
});

test('shifted rereads do not duplicate the same physical word or overlapping fragments',()=>{
 const primary=[['THAT',.20,.10,.16,.05,95],['THAT',.50,.10,.16,.05,94]];
 const alternate=[['THAT',.24,.104,.09,.04,97],['AT',.29,.108,.07,.03,91],['THAT',.55,.101,.1,.04,98]];
 assert.deepEqual(reconcileComicReadings(primary,[alternate]).words,primary);
});
