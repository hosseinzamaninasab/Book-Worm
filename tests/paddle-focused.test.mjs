import test from 'node:test';
import assert from 'node:assert/strict';
import {paddleRows,paddleFocusRows} from '../app/paddle-focused.mjs';
function line(id,text,x,y,width=80,confidence=98){
 const tokens=text.split(' ');return tokens.map((t,i)=>({lineId:id,text:t,confidence,x0:x+i*width/tokens.length,x1:x+(i+1)*width/tokens.length,y0:y,y1:y+18}));
}
test('Paddle line detection chooses all rows of tapped dialogue, not neighboring bubble/art',()=>{
 const raw=[...line(1,'WE NEED',66,10),...line(2,'TO READ',70,34),...line(3,'EVERY LINE',52,58,108),...line(4,'BEFORE WE',68,82),...line(5,'LEAVE...',76,106,60),
 ...line(6,'NEARBY',206,34),...line(7,'DIALOGUE',206,58),...line(8,'XX\\|/!!',110,140,75,60),...line(9,'R',133,154,8,66)];
 const rows=paddleRows(raw);const selected=paddleFocusRows(rows,{x:103,y:66});
 assert.deepEqual(selected.map(r=>r.text),['WE NEED','TO READ','EVERY LINE','BEFORE WE','LEAVE...']);
 assert.equal(paddleFocusRows(rows,{x:400,y:400}).length,0);
});
test('short word with punctuation is not discarded and punctuation-only row is not a seed',()=>{
 const rows=paddleRows([...line(1,'WAIT',50,10),...line(2,'NOW...',55,34),...line(3,'!!!',70,58,30)]);
 assert.deepEqual(paddleFocusRows(rows,{x:85,y:32}).map(r=>r.text),['WAIT','NOW...','!!!']);
});

test('detail pass is triggered by tiny projected letters or a missed first scan, not normal lettering',async()=>{
 const {needsPaddleDetail,paddleTapDetailBounds}=await import('../app/paddle-focused.mjs');
 assert.equal(needsPaddleDetail([{y0:10,y1:28}],1500,1000),true);
 assert.equal(needsPaddleDetail([{y0:10,y1:65}],1500,1000),false);
 assert.equal(needsPaddleDetail([],1500,1000),true);
 const crop=paddleTapDetailBounds({x:750,y:500},1500,1000);
 assert.deepEqual(crop,{x0:405,y0:210,x1:1095,y1:790});
});
