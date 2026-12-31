import {locateBubble,repairLightBubble,fillBalloonNotches,bubbleGeometry,setNativeComicStats} from './native-comic-ocr.mjs';

// The detector's original line components are authoritative. Never run
// recognition over artwork masked into a speech bubble or merge the full panel.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=v=>Number.isFinite(v);
function box(words){return {x0:Math.min(...words.map(w=>w.x0)),y0:Math.min(...words.map(w=>w.y0)),x1:Math.max(...words.map(w=>w.x1)),y1:Math.max(...words.map(w=>w.y1))};}
const w=b=>b.x1-b.x0,h=b=>b.y1-b.y0,cx=b=>(b.x0+b.x1)/2,cy=b=>(b.y0+b.y1)/2;
const gap=(a,b)=>Math.max(0,Math.max(a.y0,b.y0)-Math.min(a.y1,b.y1));
const overlap=(a,b)=>Math.max(0,Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0));
const vd=(a,b)=>Math.abs(cy(a)-cy(b));
function credible(text,conf) {
  const clean=text.replace(/\s/gu,''),letters=(clean.match(/[A-Za-z0-9]/g)||[]).length;
  if(!clean)return false;
  if(!letters)return conf>=85&&/^[!?….]+$/u.test(clean);
  const content=clean.replace(/[.!?,…'’"“”’‘:;()\-]/gu,'');
  if(letters/Math.max(1,content.length)<.65||conf<58)return false;
  // A stray OCR glyph from a drawn line should not become an anchor.
  return letters>1 || /^[AI0-9]$/i.test(clean);
}
export function paddleRows(raw) {
  const grouped=new Map();
  for(const a of raw||[]){
    if(!a||typeof a.text!=='string'||!a.text.trim()||![a.x0,a.y0,a.x1,a.y1,a.confidence].every(finite)||a.x1<=a.x0||a.y1<=a.y0)continue;
    // A native detection-line ID is provided by the preview bridge.
    if(!Number.isInteger(a.lineId))continue;
    const words=grouped.get(a.lineId)||[];words.push(a);grouped.set(a.lineId,words);
  }
  return [...grouped.values()].flatMap(words=>{
    words.sort((a,b)=>a.x0-b.x0);const text=words.map(x=>x.text.trim()).join(' ');
    const conf=words.reduce((n,x)=>n+x.confidence,0)/words.length, b=box(words);
    if(!credible(text,conf))return [];
    return [{...b,words,text,conf,anchor:/[A-Za-z0-9]/.test(text)&&(text.replace(/[^A-Za-z0-9]/g,'').length>1||conf>=92)}];
  });
}
function distance(row,point){
  const dx=Math.max(row.x0-point.x,0,point.x-row.x1),dy=Math.max(row.y0-point.y,0,point.y-row.y1);
  return Math.hypot(dx,dy)/Math.max(6,h(row));
}
function connects(a,b,seed) {
  const ah=h(a),bh=h(b),scale=Math.max(ah,bh);
  if(Math.min(ah,bh)/scale<.38||vd(a,b)<.43*Math.min(ah,bh)||gap(a,b)>scale*1.25)return false;
  const aligned=overlap(a,b)>=.24*Math.min(w(a),w(b))||Math.abs(cx(a)-cx(b))<=scale*.72;
  if(!aligned)return false;
  return Math.abs(cx(b)-cx(seed))<=Math.max(scale*1.8,(w(seed)+w(b))*.48);
}
export function paddleFocusRows(rows,point,inside=null){
  const valid=inside?rows.filter(r=>inside(cx(r),cy(r))):rows;
  const seed=valid.filter(r=>r.anchor).sort((a,b)=>distance(a,point)-distance(b,point)||b.conf-a.conf)[0];
  if(!seed||distance(seed,point)>(inside?5:3.0))return [];
  const selected=[seed];
  for(const direction of [-1,1]){
    let last=seed;
    for(let i=0;i<30;i++){
      const candidates=valid.filter(r=>!selected.includes(r)&&(cy(r)-cy(last))*direction>0&&connects(last,r,seed));
      if(!candidates.length)break;
      candidates.sort((a,b)=>(vd(a,last)+Math.abs(cx(a)-cx(last))*.19)-(vd(b,last)+Math.abs(cx(b)-cx(last))*.19)||b.conf-a.conf);
      const next=candidates[0];selected.push(next);last=next;
    }
  }
  return selected.sort((a,b)=>cy(a)-cy(b)||a.x0-b.x0);
}
function rowBox(rows){return box(rows.flatMap(r=>r.words));}
function avgConfidence(rows){return rows.reduce((a,r)=>a+r.conf,0)/Math.max(1,rows.length);}
// On the normal 480px detector input, tiny rows can contain only a few
// pixels of ink. A bounded detail pass uses the same local ONNX sessions.
export function needsPaddleDetail(rows,width,height){
  if(!rows.length)return true;
  const scale=Math.min(1,480/Math.max(1,width,height));
  return rows.some(row=>h(row)*scale<14);
}
export function paddleTapDetailBounds(point,width,height){
  const hw=Math.max(16,width*.23),hh=Math.max(16,height*.29);
  return {x0:point.x-hw,y0:point.y-hh,x1:point.x+hw,y1:point.y+hh};
}
function normalize(rows,area,width,height){
  return rows.flatMap(r=>{const out=[];for(const w of r.words){const old=out.at(-1);if(old&&/^[!?….]+$/u.test(w.text)){out[out.length-1]={...old,text:old.text+w.text,x0:Math.min(old.x0,w.x0),y0:Math.min(old.y0,w.y0),x1:Math.max(old.x1,w.x1),y1:Math.max(old.y1,w.y1),confidence:Math.min(old.confidence,w.confidence)};}else out.push(w);}return out;}).map(w=>{
    const a=clamp(w.x0/width,0,1),b=clamp(w.y0/height,0,1),c=clamp(w.x1/width,0,1),d=clamp(w.y1/height,0,1);
    return [w.text.trim(),area.x+a*area.w,area.y+b*area.h,(c-a)*area.w,(d-b)*area.h,Math.round(w.confidence)];
  }).filter(w=>w[3]>0&&w[4]>0);
}
function canvas(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c;}
function shapeAt(source,point){
  const shrink=Math.min(1,720/Math.max(source.width,source.height)),c=canvas(source.width*shrink,source.height*shrink);
  try{
    const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,0,0,c.width,c.height);
    const pixels=ctx.getImageData(0,0,c.width,c.height).data,tx=point.x/source.width*c.width,ty=point.y/source.height*c.height;
    const found=locateBubble(pixels,c.width,c.height,tx,ty);
    const initially=found.mask||repairLightBubble(pixels,c.width,c.height,tx,ty);
    if(!initially)return null;
    const mask=initially.dark?initially:fillBalloonNotches(initially,c.width);
    // A background component spanning most of the scan is not a trusted bubble.
    if((mask.right-mask.left)*(mask.bottom-mask.top)>.65*c.width*c.height)return null;
    const pw=c.width,ph=c.height;
    // Geometry-only projection of ink inside the bubble. This is never fed
    // to the recognizer. An unmatched ink band triggers a raw-crop reread.
    const ink=[];let first=-1;
    const threshold=Math.max(2,Math.round((mask.right-mask.left)*.014));
    for(let y=mask.top;y<=mask.bottom;y++){
      let count=0;if(y<mask.bottom)for(let x=mask.left;x<mask.right;x++){
        const i=y*pw+x,k=i*4,lum=(pixels[k]*3+pixels[k+1]*6+pixels[k+2])/10;
        if(mask.inside[i]&&(mask.dark?lum>145:lum<125))count++;
      }
      if(count>=threshold&&first<0)first=y;
      if(count<threshold&&first>=0){if(y-first>=3)ink.push([first/ph,y/ph]);first=-1;}
    }
    const contains=(x,y)=>{const a=Math.floor(x/source.width*pw),b=Math.floor(y/source.height*ph);return a>=0&&a<pw&&b>=0&&b<ph&&!!mask.inside[b*pw+a];};
    return {mask,pw,ph,contains,ink,bounds:{x0:mask.left/pw*source.width,y0:mask.top/ph*source.height,x1:mask.right/pw*source.width,y1:mask.bottom/ph*source.height}};
  }finally{c.width=c.height=0;}
}
function croppedArea(area,source,region){
  const x0=clamp(Math.floor(region.x0),0,source.width-1),y0=clamp(Math.floor(region.y0),0,source.height-1);
  const x1=clamp(Math.ceil(region.x1),x0+1,source.width),y1=clamp(Math.ceil(region.y1),y0+1,source.height);
  const factor=Math.min(2,1200/Math.max(x1-x0,y1-y0));
  const bmp=canvas((x1-x0)*factor,(y1-y0)*factor);
  bmp.getContext('2d').drawImage(source,x0,y0,x1-x0,y1-y0,0,0,bmp.width,bmp.height);
  return {bmp,area:{x:area.x+x0/source.width*area.w,y:area.y+y0/source.height*area.h,w:(x1-x0)/source.width*area.w,h:(y1-y0)/source.height*area.h},region:{x0,y0,x1,y1}};
}
export async function scanPaddleComic(pg,region,tap,plugin,check,assignRender,onProgress){
  setNativeComicStats(null);
  const start=performance.now(),base=pg.getViewport({scale:1}),maxSide=1500;
  let renderMs=0,recognizeMs=0,setupMs=0,passes=0,prepMs=0,source,tight,detailPass=false;
  try{
    check();const scale=Math.min(3,maxSide/Math.max(base.width*region.w,base.height*region.h)),vp=pg.getViewport({scale});
    source=canvas(vp.width*region.w,vp.height*region.h);const t=performance.now();
    const render=pg.render({canvasContext:source.getContext('2d'),viewport:vp,transform:[1,0,0,1,-vp.width*region.x,-vp.height*region.y]});
    assignRender(render);await render.promise;check();renderMs=performance.now()-t;
    const point={x:(tap.x-region.x)/region.w*source.width,y:(tap.y-region.y)/region.h*source.height};
    const tPrep=performance.now(),shape=shapeAt(source,point);prepMs+=performance.now()-tPrep;
    const read=async(bmp,area,point,filter=null,detSide=480)=>{
      check();passes++;const r=await plugin.recognize({base64:bmp.toDataURL('image/png').split(',')[1],psm:11,detSide});
      check();if(r.engine!=='paddle-v6')throw Error('PaddleOCR engine mismatch');
      recognizeMs+=Number(r.recognizeMs)||0;setupMs+=Number(r.setupMs)||0;
      const rows=paddleRows(r.words);
      return {rows,selected:paddleFocusRows(rows,point,filter),bmp,area,point};
    };
    onProgress(.25);
    let primary=await read(source,region,point),best=primary;
    // A mask is only a spatial hint. It must not cut any glyph before OCR.
    let trusted=false;
    if(shape&&primary.selected.length){
      const inShape=paddleFocusRows(primary.rows,point,shape.contains);
      if(inShape.length){
        const b=rowBox(inShape),sh=shape.bounds;
        const ratio=(w(sh)*h(sh))/Math.max(1,w(b)*h(b));
        if(ratio<6.0&&inShape.some(r=>primary.selected.includes(r))){
          if(inShape.length>=primary.selected.length)best={...primary,selected:inShape};
          trusted=best.selected.every(r=>shape.contains(cx(r),cy(r)));
        }
      }
    }
    // Retry an unmodified close crop when a shape is uncertain, words are
    // clipped, or low confidence is seen. If a white-on-black bubble fails
    // detection, invert its own small crop but never the original page.
    const a=best.selected.length?rowBox(best.selected):null;
    const lh=best.selected.length?Math.max(...best.selected.map(h)):Math.max(12,source.width*.04);
    let retryBounds;
    if(shape&&(!a||trusted)){
      retryBounds={x0:shape.bounds.x0-lh*.30,y0:shape.bounds.y0-lh*.30,x1:shape.bounds.x1+lh*.30,y1:shape.bounds.y1+lh*.30};
    }else if(a){
      retryBounds={x0:a.x0-lh*1.45,y0:a.y0-lh*1.6,x1:a.x1+lh*1.45,y1:a.y1+lh*1.6};
    }else{
      retryBounds=paddleTapDetailBounds(point,source.width,source.height);
    }
    const missingFor=reading=>trusted&&shape?shape.ink.filter(([a,b])=>{
      const top=region.y+a*region.h,bottom=region.y+b*region.h;
      return !reading.selected.some(row=>{
        const t=reading.area.y+row.y0/reading.bmp.height*reading.area.h;
        const e=reading.area.y+row.y1/reading.bmp.height*reading.area.h;
        return Math.min(e,bottom)-Math.max(t,top)>.25*Math.min(e-t,bottom-top);
      });
    }).length:0;
    const narrowLong=trusted&&best.selected.length>=3&&h(shape.bounds)/ Math.max(1,w(shape.bounds))>1.20;
    const fine=needsPaddleDetail(best.selected,source.width,source.height);
    if(retryBounds&&(!trusted||!best.selected.length||avgConfidence(best.selected)<86||missingFor(best)>0||narrowLong||fine)&&performance.now()-start<6500){
      const close=croppedArea(region,source,retryBounds);tight=close.bmp;
      if(shape?.mask?.dark&&!a){const c=tight.getContext('2d'),im=c.getImageData(0,0,tight.width,tight.height);for(let i=0;i<im.data.length;i+=4)for(let k=0;k<3;k++)im.data[i+k]=255-im.data[i+k];c.putImageData(im,0,0);}
      const p={x:(tap.x-close.area.x)/close.area.w*tight.width,y:(tap.y-close.area.y)/close.area.h*tight.height};
      const filter=trusted?(x,y)=>shape.contains(close.region.x0+x/tight.width*(close.region.x1-close.region.x0),close.region.y0+y/tight.height*(close.region.y1-close.region.y0)):null;
      // Higher detector resolution is reserved for small or missed text. The
      // usual 480px path is kept for standard lettering and the scan remains
      // limited to two passes with a tightly bounded image.
      detailPass=fine;
      const next=await read(tight,close.area,p,filter,fine?704:480);
      const sameRows=next.selected.length===best.selected.length;
      const moreWords=next.selected.reduce((n,r)=>n+r.words.length,0)>best.selected.reduce((n,r)=>n+r.words.length,0);
      if(next.selected.length&&(next.selected.length>best.selected.length||sameRows&&(missingFor(next)<missingFor(best)||avgConfidence(next.selected)>=avgConfidence(best.selected)+.5||fine&&moreWords&&avgConfidence(next.selected)>=avgConfidence(best.selected)-3)))best=next;
    }
    if(!best.selected.length){setNativeComicStats({accepted:false,engine:'paddle-v6',passes,detailPass});return null;}
    const rows=best.selected,words=normalize(rows,best.area,best.bmp.width,best.bmp.height);
    if(!words.some(a=>/[A-Za-z0-9]/.test(a[0])))return null;
    // Mark uncertain geometry honestly and never claim full-panel OCR is a bubble.
    const b=rowBox(rows),H=best.bmp.height,W=best.bmp.width;
    const clipped=b.x0<2||b.y0<2||b.x1>W-2||b.y1>H-2;
    const missingRows=missingFor(best);
    const quality={complete:trusted&&!clipped&&missingRows===0&&avgConfidence(rows)>=75,clipped,isolated:trusted,missingRows,uncertainWords:words.filter(a=>a[5]<75).length,
      engine:'paddle-v6',renderMs:Math.round(renderMs),prepMs:Math.round(prepMs),setupMs,recognizeMs,totalMs:Math.round(performance.now()-start),passes,retries:passes-1,renders:1,detailPass};
    const group={kind:'paragraph',words,quality};
    if(trusted&&shape)group.bubble=bubbleGeometry(shape.mask,region,shape.pw,shape.ph);
    else {
      // Text-envelope bands supply an honest small target hitbox. Never
      // use the panel-sized scan crop as the highlight.
      const heights=rows.map(h).sort((a,b)=>a-b),mid=heights[Math.floor(heights.length/2)];
      const l=clamp(b.x0-mid*.60,0,W),r=clamp(b.x1+mid*.60,0,W),t=clamp(b.y0-mid*.45,0,H),bt=clamp(b.y1+mid*.45,0,H);
      const area=best.area,x=area.x+l/W*area.w,y=area.y+t/H*area.h,bx=area.x+r/W*area.w,by=area.y+bt/H*area.h;
      group.bubble={x,y,w:bx-x,h:by-y,bands:[[y,by,x,bx]]};
    }
    setNativeComicStats({...quality,accepted:true});
    onProgress(1);
    return {page:pg.pageNumber,method:'eng-comic-ocr-v13',groups:[group],quality};
  }finally{if(source)source.width=source.height=0;if(tight)tight.width=tight.height=0;}
}
