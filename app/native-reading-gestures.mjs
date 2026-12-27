// A double tap is a deliberate selection, not two unrelated touches or zoom.
export const nativeTapPreference=value=>value==='double'?'double':'single';
export function createNativeTapGesture({windowMs=480,distance=40}={}){
  let first=null;
  return {
    clear(){first=null;},
    accept(mode,{scope,x,y,now,long=false,source='touch'}){
      if(long||nativeTapPreference(mode)==='single') {first=null;return true;}
      if(first&&first.scope===scope&&first.source===source&&now>=first.now&&now-first.now<=windowMs&&Math.hypot(x-first.x,y-first.y)<=distance){first=null;return true;}
      first={scope,x,y,now,source};return false;
    }
  };
}

// A fresh Android installation uses automatic local OCR. Older explicit
// boolean choices remain valid; no default-off value was written by startup.
export const automaticOcrPreference=value=>value!==false;

/** Android WebView may deliver TouchEvents, PointerEvents, or both. Route an
 * actual tap only once; never let a compatibility click stand in for the
 * second deliberate tap. Keep scrolling native (no preventDefault until a
 * completed, unmoved touch), and treat a canceled/multi-touch as non-selection. */
export function installNativeTouchRouter(host,{enabled,eligible,onStart,onTap,onSwipe,onFinish,onCancel,now=()=>performance.now(),targetAt=(x,y)=>document.elementFromPoint(x,y),fallbackDelay=32}={}){
  // A rendered OCR word may be replaced during the touch. Capture release
  // at the document, not just the original reading region.
  const events=host.ownerDocument||host;
  const inside=target=>Boolean(target&&(!host.contains||host.contains(target)));
  let touch=null,pointer=null,deferred=null,timer=null,recent=null;
  const maxMove=16;
  const clearDeferred=()=>{clearTimeout(timer);timer=null;deferred=null;};
  const remember=(sample,at=now())=>{recent={x:sample.clientX,y:sample.clientY,at};};
  const near=(a,b,d=44)=>Math.hypot(a.x-b.clientX,a.y-b.clientY)<=d;
  const recentNear=event=>recent&&now()-recent.at<800&&near(recent,event);
  function begin(sample,target,id){return {id,startX:sample.clientX,startY:sample.clientY,lastX:sample.clientX,lastY:sample.clientY,at:now(),target,moved:false,multi:false};}
  function move(track,sample){if(!track||!sample)return;track.lastX=sample.clientX;track.lastY=sample.clientY;if(Math.hypot(track.lastX-track.startX,track.lastY-track.startY)>maxMove)track.moved=true;}
  function cancel(track,sample){if(track){remember(sample||{clientX:track.lastX,clientY:track.lastY});onCancel?.();onFinish?.();}}
  function finish(track,sample,event){
    move(track,sample);remember(sample);
    if(track.multi||!enabled()){onCancel?.();onFinish?.();return;}
    const dx=sample.clientX-track.startX,dy=sample.clientY-track.startY;
    const target=targetAt(sample.clientX,sample.clientY)||track.target;
    if(track.moved){
      if(onSwipe?.({dx,dy,target,clientX:sample.clientX,clientY:sample.clientY})&&event?.cancelable)event.preventDefault();
      onCancel?.();onFinish?.();return;
    }
    if(!inside(target)||!eligible(target)){onCancel?.();onFinish?.();return;}
    if(event?.cancelable)event.preventDefault();
    onTap?.({target,clientX:sample.clientX,clientY:sample.clientY,pointerType:'touch'},now()-track.at>=500?'word':'paragraph');
    onFinish?.();
  }
  const byId=(list,id)=>Array.from(list||[]).find(t=>t.identifier===id);
  events.addEventListener('touchstart',event=>{
    if(!enabled())return;
    if(event.touches.length!==1){if(touch){touch.multi=true;onCancel?.();}return;}
    // A brand new lone touch cannot be a continuation of an orphaned
    // prior touch. Recover even if a WebView lost its detached end target.
    if(touch){cancel(touch);touch=null;}
    if(!inside(event.target)||!eligible(event.target))return;
    clearDeferred();pointer=null; // native touch is authoritative when present
    const t=event.touches[0];touch=begin(t,event.target,t.identifier);onStart?.();
  },{capture:true,passive:true});
  events.addEventListener('touchmove',event=>{
    if(!touch)return;
    if(event.touches.length!==1)touch.multi=true;
    move(touch,byId(event.touches,touch.id));if(touch.moved||touch.multi)onCancel?.();
  },{capture:true,passive:true});
  events.addEventListener('touchend',event=>{
    if(!touch)return;
    const ending=byId(event.changedTouches,touch.id);
    if(!ending){touch.multi=true;onCancel?.();return;}
    const finished=touch;touch=null;pointer=null;clearDeferred();
    if(event.touches.length)finished.multi=true;
    finish(finished,ending,event);
  },{capture:true,passive:false});
  events.addEventListener('touchcancel',event=>{
    const old=touch;touch=null;pointer=null;clearDeferred();cancel(old,old&&byId(event.changedTouches,old.id));
  },{capture:true,passive:true});
  events.addEventListener('pointerdown',event=>{
    if(!enabled()||event.pointerType!=='touch'||touch)return;
    if(pointer){if(event.isPrimary===false){pointer.multi=true;onCancel?.();return;}cancel(pointer);pointer=null;}
    if(event.isPrimary===false||!inside(event.target)||!eligible(event.target))return;
    pointer=begin(event,event.target,event.pointerId);onStart?.();
  },true);
  events.addEventListener('pointermove',event=>{
    if(!touch&&pointer?.id===event.pointerId){move(pointer,event);if(pointer.moved)onCancel?.();}
  },true);
  events.addEventListener('pointercancel',event=>{
    if(!touch&&pointer?.id===event.pointerId){const old=pointer;pointer=null;cancel(old,event);}
  },true);
  events.addEventListener('pointerup',event=>{
    if(touch||pointer?.id!==event.pointerId)return;
    const old=pointer;pointer=null;
    // Chromium usually dispatches pointerup before touchend. A short wait
    // lets the real touch event win, but still supports pointer-only WebViews.
    if(recentNear(event)&&recent.at>=old.at){onCancel?.();onFinish?.();return;}
    clearDeferred();deferred={track:old,sample:{clientX:event.clientX,clientY:event.clientY}};
    timer=setTimeout(()=>{const pending=deferred;clearDeferred();if(pending)finish(pending.track,pending.sample);},fallbackDelay);
  },true);
  return {
    get active(){return Boolean(touch||pointer||deferred);},
    /** Ignore generated clicks near an actual touch, including a raw
     * pointerup awaiting its fallback. A genuine keyboard click is explicit. */
    ignoreClick(event){
      if(event.detail===0)return false;
      if(deferred&&Math.hypot(deferred.sample.clientX-event.clientX,deferred.sample.clientY-event.clientY)<=44)return true;
      if(recentNear(event))return true;
      return false;
    },
    reset(){touch=null;pointer=null;clearDeferred();recent=null;onCancel?.();}
  };
}
