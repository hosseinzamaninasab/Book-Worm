// Original vector PDF fixture, never user artwork. Local OCR is seeded so the
// physical Android gesture test cannot call a translation service or depend on OCR latency.
window.__bwGestureError='';window.__bwGestureSeeded=false;
(()=>{try{
 const stream='0.88 0.86 0.82 rg 0 0 800 4500 re f\n1 1 1 rg 190 4175 420 150 re f 190 3910 420 150 re f\n0 0 0 rg BT /F1 34 Tf 240 4250 Td (HELLO WORLD) Tj ET BT /F1 34 Tf 260 3985 Td (READY NOW) Tj ET\n';
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 800 4500] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
 let pdf='%PDF-1.4\n',offsets=[0];for(let i=0;i<objs.length;i++){offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+objs[i]+'\nendobj\n';}const xref=pdf.length;
 pdf+='xref\n0 6\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 const input=document.querySelector('#import-file'),dt=new DataTransfer();dt.items.add(new File([pdf],'Original Android gesture test.pdf',{type:'application/pdf'}));input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));
 window.__bwGestureSeed=()=>{void(async()=>{try{
   const {put,get}=await import(new URL('./storage.mjs',location.href).href),id=(await get('prefs','active')).value;
   const make=(a,b,y)=>({kind:'paragraph',ocrRevision:'eng-comic-ocr-v10',words:[[a,.25,(y-32)/4500,.24,45/4500,97],[b,.51,(y-32)/4500,.24,45/4500,97]],bubble:{x:.2375,y:(y-75)/4500,w:.525,h:150/4500,bands:[[(y-75)/4500,(y+75)/4500,.2375,.7625]]}});
   await put('pages',{key:[id,1],id:1,book:id,active:'ocr',ocr:{page:1,method:'eng-comic-ocr-v10',groups:[make('HELLO','WORLD',250),make('READY','NOW',515)]}});
   const online=document.querySelector('#online-permission');online.checked=false;online.dispatchEvent(new Event('change',{bubbles:true}));
   window.__bwGestureSeeded=true;
 }catch(error){window.__bwGestureError=String(error);}})();return true;};
}catch(error){window.__bwGestureError=String(error);}})();
true;

// Observe browser hit-testing and event delivery without changing either.
// The Study panel's asynchronous resize must settle before sampling OS
// coordinates, and assertions still require genuine physical taps.
window.__bwGestureEvents=[];
window.__bwGestureGeometry=()=>{
 const rect=el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.width,r.height];};
 const s=document.querySelector('#sheet'),sc=document.querySelector('#scroll');
 return {sheet:rect(s),scroll:rect(sc),scrollTop:sc.scrollTop,window:[innerWidth,innerHeight],mode:document.querySelector('#native-translate-tap').value,context:document.documentElement.dataset.comicContext,visibility:getComputedStyle(s).visibility};
};
window.__bwGestureStable=()=>{
 const signature=JSON.stringify(window.__bwGestureGeometry()),now=performance.now(),last=window.__bwGestureStableLast;
 if(!last||last.signature!==signature){window.__bwGestureStableLast={signature,now};return false;}
 return now-last.now>500;
};
for(const name of ['touchstart','touchend','touchcancel','pointerdown','pointerup','pointercancel','click','scroll']){
 document.addEventListener(name,e=>{
  const sample=e.changedTouches?.[0]||e;
  window.__bwGestureEvents.push({type:name,time:Math.round(performance.now()),x:sample.clientX,y:sample.clientY,detail:e.detail,target:e.target.id||e.target.className||e.target.nodeName,hit:document.elementFromPoint(sample.clientX||0,sample.clientY||0)?.className,scroll:document.querySelector('#scroll').scrollTop,panel:document.querySelector('#layout').classList.contains('sheet-open')});
  if(window.__bwGestureEvents.length>48)window.__bwGestureEvents.shift();
 },{capture:true,passive:true});
}
true;
