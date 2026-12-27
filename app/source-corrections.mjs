// Source corrections are local user data, independent of raw OCR. Backups
// preserve edits from both devices and prefer the most recent overlapping edit.
export const validSourceBox=b=>Boolean(b&&[b.x,b.y,b.w,b.h].every(Number.isFinite)&&b.x>=0&&b.y>=0&&b.w>0&&b.h>0&&b.x+b.w<=1.002&&b.y+b.h<=1.002);
export function similarSourceBox(a,b){
  if(!validSourceBox(a)||!validSourceBox(b))return false;
  const w=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x),h=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);
  if(w<=0||h<=0||w*h/Math.min(a.w*a.h,b.w*b.h)<.65)return false;
  return Math.abs(a.x+a.w/2-b.x-b.w/2)<Math.max(a.w,b.w)*.48&&Math.abs(a.y+a.h/2-b.y-b.h/2)<Math.max(a.h,b.h)*.48;
}
export function cleanSourceEdits(list){
  if(!Array.isArray(list))return [];
  return list.filter(e=>validSourceBox(e?.box)&&['word','paragraph','sentence'].includes(e.mode)&&typeof e.text==='string'&&e.text.trim()&&e.text.length<=4000)
    .map(e=>({mode:e.mode,box:{x:e.box.x,y:e.box.y,w:e.box.w,h:e.box.h},text:e.text,updated:Number.isFinite(e.updated)?e.updated:0}))
    .slice(-200);
}
export function mergeSourceEdits(previous,incoming){
  const merged=[];
  for(const edit of [...cleanSourceEdits(previous),...cleanSourceEdits(incoming)].sort((a,b)=>a.updated-b.updated)){
    for(let i=merged.length-1;i>=0;i--)if(merged[i].mode===edit.mode&&similarSourceBox(merged[i].box,edit.box))merged.splice(i,1);
    merged.push(edit);
  }
  return merged.slice(-200);
}
