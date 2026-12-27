// A double tap is a deliberate selection, not two unrelated touches or zoom.
export const nativeTapPreference=value=>value==='double'?'double':'single';
export function createNativeTapGesture({windowMs=380,distance=30}={}){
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
