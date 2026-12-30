import {test} from 'node:test';
import assert from 'node:assert/strict';
import {locateBubble,repairLightBubble,fillBalloonNotches} from '../app/native-comic-ocr.mjs';

test('repair a tiny discontinuity in a light balloon without altering source pixels',()=>{
 const w=260,h=310,rgba=new Uint8ClampedArray(w*h*4).fill(255);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const r=Math.hypot((x-130)/58,(y-155)/100);
   // A narrow gap in the right outline connects the white interior to
   // the white panel. The separate vertical line is not part of it.
   const broken=Math.abs(y-155)<=1&&x>130;
   if((r>=.98&&r<=1.02&&!broken)||x===220){const i=(y*w+x)*4;rgba[i]=rgba[i+1]=rgba[i+2]=0;}
 }
 const original=rgba.slice();
 assert.equal(locateBubble(rgba,w,h,130,155).mask,null);
 const mask=repairLightBubble(rgba,w,h,130,155);
 assert.ok(mask&&!mask.dark);
 assert.ok(mask.inside[155*w+130]);
 assert.equal(mask.inside[155*w+220],0);
 assert.deepEqual(rgba,original);
});
test('small ink notches close only between bounded runs and never grow outer edges',()=>{
 const width=100,height=180,inside=new Uint8Array(width*height);
 for(let y=10;y<160;y++)for(let x=20;x<80;x++)if(!(y>=75&&y<81&&x>=70))inside[y*width+x]=1;
 const mask={left:20,right:80,top:10,bottom:160,inside};
 const fixed=fillBalloonNotches(mask,width);
 assert.equal(fixed.inside[77*width+75],1);
 assert.equal(fixed.inside[77*width+80],0);
 assert.equal(fixed.inside[9*width+75],0);
 assert.equal(inside[77*width+75],0);
});
