export function selectableWord(word, language, method) {
  const [text,,,width,,confidence] = word;
  if (!/[\p{L}\p{N}]/u.test(text)) return false;
  return language !== 'en' || method !== 'eng-ocr' || (confidence >= 75 && (text.length > 3 || width <= .24));
}

export function nearestWord(data, point, language, radius) {
  let nearest, best = Infinity;
  const zoom = point.scale || 1;
  data?.groups.forEach((group, g) => group.words.forEach((word, w) => {
    if (!selectableWord(word, language, data.method)) return;
    const [,left,top,width,height,confidence,extra = []] = word;
    for (const [x,y,bw,bh] of [[left,top,width,height], ...extra]) {
      if (!(bw > 0 && bh > 0)) continue;
      const cx = Math.abs(point.x - x - bw/2), cy = Math.abs(point.y - y - bh/2);
      const dx = Math.max(0,cx-bw/2)*point.width*zoom;
      const dy = Math.max(0,cy-bh/2)*point.height*zoom;
      const vertical = language === 'ja-vertical';
      // A gap along the line is safer than jumping to the next row or column.
      const across = vertical ? dx : dy;
      const lineSize = (vertical ? bw*point.width : bh*point.height)*zoom;
      if (across > Math.max(2,lineSize*.35) || Math.hypot(dx,dy) > radius) continue;
      const distance = Math.hypot(vertical ? dy : dx,across*1.6);
      // Exact hits outrank near misses. Break overlaps by fit, then confidence.
      const score = (distance>1e-6 ? 10+distance : 0) +
        Math.min(1,Math.hypot(cx/bw,cy/bh)) + (100-(confidence ?? 80))*.003 +
        .08*Math.log1p(bw*bh*point.width*point.height);
      if (score < best) { nearest = {g,w}; best = score; }
    }
  }));
  return nearest;
}

/** A bubble tap can land in a gap or in the empty margin of a recognized
 * balloon. Exact word hits take precedence; a nearby independent bubble
 * must not win merely because its nearest word is closer in Euclidean space. */
export function nearestBubble(data, point, language) {
  const hit=nearestWord(data,point,language,0);
  if(hit)return hit;
  if(!Number.isFinite(point.x)||!Number.isFinite(point.y)||!(point.width>0&&point.height>0))return undefined;
  const candidates=[];
  for(const [g,group] of (data?.groups||[]).entries()){
    const words=group.words.map((word,w)=>({word,w})).filter(({word})=>selectableWord(word,language,data.method));
    if(!words.length)continue;
    const heights=words.map(({word})=>word[4]*point.height).sort((a,b)=>a-b);
    const lineHeight=heights[Math.floor(heights.length/2)];
    if(!(lineHeight>0))continue;
    let nearest,best=Infinity;
    for(const {word,w} of words){
      const [,x,y,bw,bh]=word;
      const dx=Math.max(0,x-point.x,point.x-x-bw)*point.width;
      const dy=Math.max(0,y-point.y,point.y-y-bh)*point.height;
      const score=Math.hypot(dx,dy*1.25)/lineHeight;
      if(score<best){nearest=w;best=score;}
    }
    const bubble=group.bubble;
    const validRect=bubble&&[bubble.x,bubble.y,bubble.w,bubble.h].every(Number.isFinite)&&
      bubble.x>=0&&bubble.y>=0&&bubble.w>0&&bubble.h>0&&bubble.x+bubble.w<=1.000001&&bubble.y+bubble.h<=1.000001;
    if(validRect&&Array.isArray(bubble.bands)&&bubble.bands.length<=64&&bubble.bands.length&&
      bubble.bands.every(b=>Array.isArray(b)&&b.length===4&&b.every(Number.isFinite)&&b[0]>=bubble.y-1e-6&&
        b[1]<=bubble.y+bubble.h+1e-6&&b[2]>=bubble.x-1e-6&&b[3]<=bubble.x+bubble.w+1e-6&&b[1]>b[0]&&b[3]>b[2])){
      if(bubble.bands.some(([t,b,l,r])=>point.y>=t&&point.y<=b&&point.x>=l&&point.x<=r))
        candidates.push({g,w:nearest,score:best,masked:true});
      // A validated shape's exterior is never part of that balloon.
      continue;
    }
    // For unmasked cached OCR, admit only whitespace inside a coherent
    // group, or a narrow line-height margin; never pick from a vast blank.
    const left=Math.min(...words.map(({word})=>word[1]));
    const right=Math.max(...words.map(({word})=>word[1]+word[3]));
    const top=Math.min(...words.map(({word})=>word[2]));
    const bottom=Math.max(...words.map(({word})=>word[2]+word[4]));
    const mx=lineHeight*.5/point.width,my=lineHeight*.4/point.height;
    if(point.x>=left-mx&&point.x<=right+mx&&point.y>=top-my&&point.y<=bottom+my&&best<=1.5)
      candidates.push({g,w:nearest,score:best,masked:false});
  }
  candidates.sort((a,b)=>Number(b.masked)-Number(a.masked)||a.score-b.score);
  const first=candidates[0],next=candidates[1];
  if(!first||next&&next.masked===first.masked&&next.score-first.score<.2)return undefined;
  return {g:first.g,w:first.w};
}

export function scanAround(point, vertical, comic=false, sourceGeometry=globalThis.Capacitor?.isNativePlatform?.()===true&&globalThis.Capacitor?.getPlatform?.()==='android') {
  // A speech bubble can span half the image; don't cut long words at a tap.
  // Comic geometry is in original-page proportions, independent of the
  // phone width or the current pinch zoom.
  const w = sourceGeometry&&comic&&!vertical ? .84 : Math.min(1, (vertical ? 115 : comic ? Math.max(360,point.width*.62) : 210) / point.width);
  const h = sourceGeometry&&comic&&!vertical ? Math.min(1,.5*point.width/point.height) : Math.min(1, (vertical ? 205 : comic ? Math.max(220,point.width*.32) : 130) / point.height);
  const x = Math.max(0, Math.min(1-w, point.x-w/2));
  const y = Math.max(0, Math.min(1-h, point.y-h/2));
  return {x,y,w,h};
}

// Keep corrections inside a single reading block, even on multi-panel pages.
export function adjacentWord(data, selected, language, step) {
  if (!selected || selected.mode !== 'word' || Math.abs(step)!==1) return;
  const words = data?.groups[selected.g]?.words;
  if (!words) return;
  for (let i=selected.w+step; i>=0 && i<words.length; i+=step) {
    if (selectableWord(words[i],language,data.method)) return {g:selected.g,w:i};
  }
}
