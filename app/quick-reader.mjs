import {nearestWord,nearestBubble,scanAround} from './hit-test.mjs';
import {bookLanguage,bookOcr,translationSource} from './languages.mjs';
import {selection,lookup} from './translation.mjs';
import {translateOnline,requestParts} from './online.mjs';
import {checkPage} from './packages.mjs';
import {get,change} from './storage.mjs';

const labels={
 en:['Reading bubble…','Translating…','Waiting for MyMemory…','Original','Correct original','Study','Close','More','Translate online','Try translation again','Read again','Select region','No reliable text found. Tap closer or select a region.','New translation needs internet.','Save','Cancel','Show dialogue','Word','Dialogue','Reading cancelled.'],
 fa:['در حال خواندن حباب…','در حال ترجمه…','در انتظار پاسخ MyMemory…','متن اصلی','اصلاح متن اصلی','مطالعه','بستن','بیشتر','ترجمه آنلاین','تلاش دوباره برای ترجمه','بازخوانی','انتخاب محدوده','متن قابل اعتماد پیدا نشد. نزدیک‌تر لمس کن یا محدوده را انتخاب کن.','ترجمه جدید به اینترنت نیاز دارد.','ذخیره','لغو','نمایش دیالوگ','واژه','دیالوگ','خواندن لغو شد.'],
 de:['Sprechblase wird gelesen…','Übersetze…','Warte auf MyMemory…','Original','Original korrigieren','Lernen','Schließen','Mehr','Online übersetzen','Übersetzung erneut versuchen','Erneut lesen','Bereich wählen','Kein sicherer Text. Tippe näher oder wähle einen Bereich.','Neue Übersetzung benötigt Internet.','Speichern','Abbrechen','Dialog anzeigen','Wort','Dialog','Lesen abgebrochen.'],
 ja:['吹き出しを読み取り中…','翻訳中…','MyMemory の応答待ち…','原文','原文を修正','学習','閉じる','詳細','オンライン翻訳','翻訳を再試行','再読み取り','範囲を選択','文字を認識できません。近くをタップするか範囲を選択してください。','新しい翻訳にはインターネットが必要です。','保存','キャンセル','会話を表示','単語','会話','読み取りをキャンセルしました。'],
 fr:['Lecture de la bulle…','Traduction…','Attente de MyMemory…','Original','Corriger le texte','Étudier','Fermer','Plus','Traduire en ligne','Réessayer la traduction','Relire','Sélectionner la zone','Texte incertain. Touchez plus près ou choisissez une zone.','Une nouvelle traduction nécessite Internet.','Enregistrer','Annuler','Afficher le dialogue','Mot','Dialogue','Lecture annulée.'],
 ar:['قراءة الفقاعة…','جارٍ الترجمة…','انتظار MyMemory…','النص الأصلي','تصحيح الأصل','دراسة','إغلاق','المزيد','ترجمة عبر الإنترنت','إعادة الترجمة','إعادة القراءة','تحديد المنطقة','لم يُعثر على نص موثوق. حدد منطقة النص.','تحتاج الترجمة الجديدة إلى الإنترنت.','حفظ','إلغاء','عرض الحوار','كلمة','حوار','أُلغيت القراءة.'],
 ru:['Чтение реплики…','Перевод…','Ожидание MyMemory…','Оригинал','Исправить оригинал','Изучение','Закрыть','Ещё','Перевести онлайн','Повторить перевод','Перечитать','Выбрать область','Нет надёжного текста. Нажмите ближе или выберите область.','Для нового перевода нужен интернет.','Сохранить','Отмена','Показать реплику','Слово','Реплика','Чтение отменено.'],
 ko:['말풍선 읽는 중…','번역 중…','MyMemory 응답 대기 중…','원문','원문 수정','학습','닫기','더 보기','온라인 번역','번역 재시도','다시 읽기','영역 선택','텍스트를 찾지 못했습니다. 더 가까이 누르거나 영역을 선택하세요.','새 번역에는 인터넷이 필요합니다.','저장','취소','대화 보기','단어','대화','읽기 취소됨.'],
 zh:['正在读取气泡…','正在翻译…','等待 MyMemory…','原文','修正原文','学习','关闭','更多','在线翻译','重试翻译','重新读取','选择区域','未识别可靠文字。请靠近文字点击或选择区域。','新翻译需要网络。','保存','取消','显示对话','单词','对话','已取消读取。'],
 'zh-trad':['正在讀取氣泡…','正在翻譯…','等待 MyMemory…','原文','修正原文','學習','關閉','更多','線上翻譯','重試翻譯','重新讀取','選擇區域','未識別可靠文字。請靠近文字點擊或選擇區域。','新翻譯需要網路。','儲存','取消','顯示對話','單字','對話','已取消讀取。']
};
const incompleteCopy={en:'Original text may be incomplete. Read again or correct it.',fa:'ممکن است متن اصلی ناقص باشد. بازخوانی یا اصلاحش کن.',de:'Original möglicherweise unvollständig. Erneut lesen oder korrigieren.',ja:'原文が不完全な可能性があります。再読み取りまたは修正してください。',fr:'Le texte original peut être incomplet. Relisez ou corrigez-le.',ar:'قد يكون النص الأصلي ناقصًا. أعد القراءة أو صححه.',ru:'Оригинал может быть неполным. Перечитайте или исправьте.',ko:'원문이 불완전할 수 있습니다. 다시 읽거나 수정하세요.',zh:'原文可能不完整。请重新读取或修正。','zh-trad':'原文可能不完整。請重新讀取或修正。'};
const L={read:0,translate:1,wait:2,original:3,edit:4,study:5,close:6,more:7,online:8,retry:9,rescan:10,region:11,noText:12,offline:13,save:14,cancel:15,dialogue:16,word:17,bubble:18,cancelled:19};
const validRect=b=>b&&[b.x,b.y,b.w,b.h].every(Number.isFinite)&&b.x>=0&&b.y>=0&&b.w>0&&b.h>0&&b.x+b.w<=1.002&&b.y+b.h<=1.002;
export function boundsFor(group,wordIndex){
  if(wordIndex===undefined&&validRect(group?.bubble))return {x:group.bubble.x,y:group.bubble.y,w:group.bubble.w,h:group.bubble.h};
  const words=wordIndex===undefined?group?.words||[]:[group?.words?.[wordIndex]].filter(Boolean);
  if(!words.length)return null;
  const boxes=words.flatMap(w=>[w.slice(1,5),...(w[6]||[])]);
  const x=Math.min(...boxes.map(b=>b[0])),y=Math.min(...boxes.map(b=>b[1]));
  const right=Math.max(...boxes.map(b=>b[0]+b[2])),bottom=Math.max(...boxes.map(b=>b[1]+b[3]));
  return {x,y,w:right-x,h:bottom-y};
}
function overlap(a,b){
  if(!a||!b)return 0;
  const w=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x),h=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);
  return w>0&&h>0?w*h/Math.min(a.w*a.h,b.w*b.h):0;
}
function similar(a,b){
  if(!validRect(a)||!validRect(b)||overlap(a,b)<.65)return false;
  const dx=Math.abs(a.x+a.w/2-b.x-b.w/2),dy=Math.abs(a.y+a.h/2-b.y-b.h/2);
  return dx<Math.max(a.w,b.w)*.48&&dy<Math.max(a.h,b.h)*.48;
}
export function mergeBubbleData(previous,detected){
  const groups=(previous?.groups||[]).map(g=>({...g,ocrRevision:g.ocrRevision||previous.method}));
  const inserted=new Set();
  for(const g of detected.groups){
    const fresh={...g,ocrRevision:detected.method};
    const b=boundsFor(fresh);
    const i=groups.findIndex((old,index)=>!inserted.has(index)&&similar(boundsFor(old),b));
    if(i<0){inserted.add(groups.length);groups.push(fresh);}
    else {if(!(groups[i].quality?.complete===true&&fresh.quality?.complete===false))groups[i]=fresh;inserted.add(i);}
  }
  return {...detected,groups};
}
const sourceEdits=row=>Array.isArray(row?.sourceEdits)?row.sourceEdits.filter(e=>validRect(e.box)&&['word','paragraph','sentence'].includes(e.mode)&&typeof e.text==='string'&&e.text.trim()&&e.text.length<=4000).slice(-200):[];
export async function adjustedSelection(selected,row,group){
  const box=boundsFor(group,selected.mode==='word'?selected.w:undefined);
  const edit=sourceEdits(row).reverse().find(e=>e.mode===selected.mode&&similar(e.box,box));
  if(!edit||edit.text===selected.original)return selected;
  // The key changes when the source changes, preventing a cached translation
  // of the erroneous OCR text from being returned as the correction.
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([selected.unit.page,edit.mode,edit.box,edit.text])));
  const signature=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
  return {...selected,original:edit.text,batch:signature,id:signature+':'+selected.mode+':0',sourceEdited:true,cacheIndex:0};
}
export function withSourceEdit(row,mode,box,text){
  if(!validRect(box)||!text.trim()||text.length>4000)throw Error('Invalid source correction');
  const list=sourceEdits(row).filter(e=>e.mode!==mode||!similar(e.box,box));
  return {...row,sourceEdits:[...list,{mode,box,text:text.trim(),updated:Date.now()}].slice(-200)};
}
export function pageData(row){return row?.active==='ocr'?row.ocr||row.prepared:row?.prepared||row?.ocr;}
export function freshBubble(data,hit){
  if(!hit)return false;
  const method=data.groups[hit.g]?.ocrRevision||data.method||'';
  return !/^eng-comic-ocr-v[1-8]$/.test(method)&&method!=='eng-ocr';
}
export function pointInFrame(frame,x,y,scale=1){
  const r=frame.getBoundingClientRect();
  if(!r.width||!r.height)return null;
  return {x:(x-r.left)/r.width,y:(y-r.top)/r.height,width:r.width,height:r.height,scale};
}
function el(tag,props={},children=[]){
  const node=document.createElement(tag);Object.assign(node,props);node.append(...children);return node;
}
function button(key){
  const b=el('button',{type:'button'});
  b.dataset.quickLabel=key;return b;
}
export function looksBlank(frame,point){
  const r=frame.getBoundingClientRect(),x=r.left+point.x*r.width,y=r.top+point.y*r.height;
  for(const canvas of frame.querySelectorAll('canvas')){
    const b=canvas.getBoundingClientRect();
    if(x<b.left||x>b.right||y<b.top||y>b.bottom||!b.width||!b.height||!canvas.width||!canvas.height)continue;
    try{
      const px=(x-b.left)*canvas.width/b.width,py=(y-b.top)*canvas.height/b.height;
      const rx=Math.min(80,48*canvas.width/b.width),ry=Math.min(80,48*canvas.height/b.height);
      const left=Math.max(0,Math.floor(px-rx)),top=Math.max(0,Math.floor(py-ry));
      const w=Math.min(canvas.width-left,Math.ceil(px+rx)-left),h=Math.min(canvas.height-top,Math.ceil(py+ry)-top);
      if(w<2||h<2)return false;
      const pixels=canvas.getContext('2d').getImageData(left,top,w,h).data;
      let min=255,max=0;
      for(let i=0;i<pixels.length;i+=16){const v=(pixels[i]*3+pixels[i+1]*6+pixels[i+2])/10;min=Math.min(min,v);max=Math.max(max,v);}
      return max-min<24;
    }catch{return false;}
  }
  return false;
}
function smallerRect(frame,area){
  const r=frame.getBoundingClientRect();
  return {left:r.left+area.x*r.width,right:r.left+(area.x+area.w)*r.width,top:r.top+area.y*r.height,bottom:r.top+(area.y+area.h)*r.height};
}

export class QuickReader {
  constructor({scroll,host,context,frameFor,study,toggleChrome,cache,warm,used,onTiming}){
    Object.assign(this,{scroll,host,context,frameFor,study,toggleChrome,cache,warm,used,onTiming,serial:0});
    this.card=el('aside',{id:'quick-translation',hidden:true,className:'quick-translation'});
    this.card.setAttribute('aria-label','Quick translation');this.card.setAttribute('aria-live','polite');
    this.handle=el('button',{type:'button',className:'quick-grip'});this.handle.setAttribute('aria-label','Expand or collapse');
    this.kind=el('span',{className:'quick-kind'});
    this.closeBtn=button('close');this.closeBtn.className='quick-close';this.closeBtn.textContent='×';
    this.header=el('header',{className:'quick-head'},[this.handle,this.kind,this.closeBtn]);
    this.meaning=el('p',{className:'quick-meaning',dir:'auto'});
    this.status=el('small',{className:'quick-status',role:'status'});
    this.originalBtn=button('original');this.more=button('more');this.studyBtn=button('study');
    this.retry=button('retry');this.onlineBtn=button('online');this.rescan=button('rescan');this.region=button('region');this.dialogue=button('dialogue');
    this.actions=el('div',{className:'quick-actions'},[this.originalBtn,this.more,this.studyBtn,this.retry,this.onlineBtn,this.rescan,this.region,this.dialogue]);
    this.source=el('div',{className:'quick-original',hidden:true});
    this.sourceText=el('p',{dir:'auto'});this.origin=el('small');
    this.editBtn=button('edit');this.source.append(this.sourceText,this.origin,this.editBtn);
    this.editor=el('form',{hidden:true,className:'quick-editor'});
    this.input=el('textarea',{rows:3,maxLength:4000,dir:'auto'});this.input.setAttribute('aria-label','Correct recognized text');
    this.save=button('save');this.save.type='submit';this.cancel=button('cancel');
    this.editor.append(this.input,el('div',{className:'quick-actions'},[this.save,this.cancel]));
    this.card.append(this.header,this.meaning,this.status,this.actions,this.source,this.editor);host.append(this.card);
    this.closeBtn.onclick=()=>this.close();
    this.handle.onclick=this.more.onclick=()=>this.expand();
    this.originalBtn.onclick=()=>{this.source.hidden=!this.source.hidden;if(!this.source.hidden)this.expand(true);};
    this.studyBtn.onclick=()=>this.openStudy();
    this.region.onclick=()=>this.openStudy(true);
    this.retry.onclick=this.onlineBtn.onclick=()=>void this.translate(this.current,true);
    this.rescan.onclick=()=>{const c=this.current;if(c)void this.tap(c.n,c.point,c.mode,true);};
    this.dialogue.onclick=()=>{const c=this.current;if(c)void this.tap(c.n,c.point,'paragraph');};
    this.editBtn.onclick=()=>{const c=this.current;if(!c?.selected)return;this.expand(true);this.editor.hidden=false;this.input.value=c.selected.original;this.input.focus();};
    this.cancel.onclick=()=>{this.editor.hidden=true;};
    this.editor.onsubmit=e=>{e.preventDefault();void this.saveSource();};
    scroll.addEventListener('scroll',()=>this.checkVisibility(),{passive:true});
    window.addEventListener('resize',()=>this.checkVisibility(),{passive:true});
    window.visualViewport?.addEventListener('resize',()=>this.checkVisibility(),{passive:true});
    let start=null;
    this.handle.addEventListener('pointerdown',e=>{start=e.clientY;this.handle.setPointerCapture?.(e.pointerId);});
    this.handle.addEventListener('pointerup',e=>{if(start!==null&&Math.abs(e.clientY-start)>25){
      const down=e.clientY>start;
      if((this.card.dataset.side==='bottom'&&down)||(this.card.dataset.side==='top'&&!down))this.close();else this.expand(true);
    }start=null;});
    this.handle.addEventListener('pointercancel',()=>start=null);
  }
  t(key){
    const lang=document.documentElement.lang.toLowerCase();
    const code=lang.startsWith('zh')&&/hant|tw|hk/.test(lang)?'zh-trad':lang.split('-')[0];
    return key==='incomplete'?(incompleteCopy[code]||incompleteCopy.en):(labels[code]||labels.en)[L[key]];
  }
  localize(){
    for(const node of this.card.querySelectorAll('[data-quick-label]')){
      const text=this.t(node.dataset.quickLabel);
      if(node===this.closeBtn){node.setAttribute('aria-label',text);node.title=text;}
      else node.textContent=text;
    }
  }
  get visible(){return !this.card.hidden;}
  close(){
    const c=this.current;this.serial++;this.current=null;
    c?.abort?.abort();c?.scan?.cancel();
    clearTimeout(c?.waiting);
    this.mark?.remove();this.mark=null;this.card.hidden=true;this.editor.hidden=true;
  }
  expand(on=!this.card.classList.contains('expanded')){
    this.card.classList.toggle('expanded',on);
    this.more.setAttribute('aria-expanded',String(on));
  }
  same(c,n,point,mode){
    if(!c||c.n!==n||c.mode!==mode||c.target!==this.context()?.target)return false;
    if(c.data){
      const hit=mode==='word'?nearestWord(c.data,point,c.book.language,8):nearestBubble(c.data,point,c.book.language);
      if(hit&&c.hit&&hit.g===c.hit.g&&(mode!=='word'||hit.w===c.hit.w))return true;
    }
    return Math.hypot((c.point.x-point.x)*point.width,(c.point.y-point.y)*point.height)<=15;
  }
  currentFor(c){return this.current===c&&!c.abort.signal.aborted&&this.context()?.book?.key===c.book.key&&this.context()?.target===c.target;}
  place(c){
    const frame=this.frameFor(c.n);if(!frame)return;
    const r=frame.getBoundingClientRect(),scroll=this.scroll.getBoundingClientRect();
    const area=c.area||{x:c.point.x,y:c.point.y,w:0,h:0};
    const anchor=smallerRect(frame,area);
    this.card.dataset.side=(Math.max(scroll.top,anchor.top)+Math.min(scroll.bottom,anchor.bottom))/2>(scroll.top+scroll.bottom)/2?'top':'bottom';
    this.card.style.setProperty('--quick-top',Math.max(4,scroll.top+8)+'px');
    const visibleBottom=window.visualViewport?window.visualViewport.offsetTop+window.visualViewport.height:window.innerHeight;
    this.card.style.setProperty('--quick-bottom',Math.max(4,window.innerHeight-Math.min(scroll.bottom,visibleBottom)+8)+'px');
    if(c.area&&validRect(c.area)){
      if(!this.mark||this.mark.parentNode!==frame){this.mark?.remove();this.mark=el('span',{className:'quick-mark'});this.mark.setAttribute('aria-hidden','true');frame.append(this.mark);}
      const {x,y,w,h}=c.area;
      Object.assign(this.mark.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'});
    }
  }
  checkVisibility(){
    const c=this.current;if(!c||!this.visible)return;
    if(!this.editor.hidden){this.place(c);return;}
    const frame=this.frameFor(c.n);
    if(!frame){this.close();return;}
    const r=smallerRect(frame,c.area||{x:c.point.x,y:c.point.y,w:.002,h:.002}),v=this.scroll.getBoundingClientRect();
    if(r.bottom<=v.top||r.top>=v.bottom||r.right<=v.left||r.left>=v.right){this.close();return;}
    this.place(c);
  }
  setPhase(c,key){
    if(!this.currentFor(c))return;
    c.phase=key;this.status.textContent=this.t(key);
    this.meaning.textContent='';this.meaning.removeAttribute('lang');
  }
  show(c,answer){
    if(!this.currentFor(c))return;
    this.checkVisibility();if(!this.currentFor(c))return;
    c.answer=answer;this.sourceText.textContent=c.selected?.original||'';
    this.sourceText.lang=bookLanguage(c.book.language);
    this.origin.textContent=(answer.label||'')+(c.uncertain?' · OCR':'');
    this.originalBtn.hidden=!c.selected;this.editBtn.hidden=!c.selected;
    this.meaning.textContent=answer.meaning||answer.message||'';
    this.meaning.lang=answer.meaning?c.target:'en';this.status.textContent='';
    this.retry.hidden=Boolean(answer.meaning)||!c.selected;
    this.onlineBtn.hidden=true;
    if(!answer.meaning&&(!c.allowOnline||!navigator.onLine)){
      this.retry.hidden=true;this.onlineBtn.hidden=!navigator.onLine;
      if(!navigator.onLine)this.status.textContent=this.t('offline');
    }
    this.rescan.hidden=!c.uncertain;this.region.hidden=!c.uncertain;
    this.dialogue.hidden=c.mode!=='word';
    if(c.incomplete){this.status.textContent=this.t('incomplete');this.onlineBtn.hidden=!navigator.onLine||Boolean(answer.meaning);this.retry.hidden=true;}
    else if(c.uncertain){this.status.textContent=this.t('edit')+' · OCR';}
  }
  async tap(n,point,mode='paragraph',force=false){
    const ctx=this.context();if(!ctx?.book||!ctx.pdf||!point||point.x<0||point.x>1||point.y<0||point.y>1)return;
    if(!force&&this.same(this.current,n,point,mode))return;
    const previous=this.current,frame=this.frameFor(n);
    const cached=previous?.n===n&&previous.data&&nearestBubble(previous.data,point,ctx.book.language);
    // Flat visible space dismisses a card or toggles chrome; if any text or
    // balloon geometry is known, never treat it as a navigation tap.
    if(!force&&mode==='paragraph'&&!cached&&frame&&looksBlank(frame,point)){
      if(this.visible)this.close();else this.toggleChrome?.();
      return;
    }
    this.close();
    const c=this.current={...ctx,n,point,mode,abort:new AbortController(),began:performance.now(),timing:{}};
    this.localize();this.kind.textContent=this.t(mode==='word'?'word':'bubble');
    this.card.hidden=false;this.expand(false);this.source.hidden=true;this.editor.hidden=true;
    for(const b of [this.retry,this.onlineBtn,this.rescan,this.region,this.dialogue,this.originalBtn])b.hidden=true;
    this.setPhase(c,'read');this.place(c);c.timing.feedbackMs=Math.round(performance.now()-c.began);this.warm?.();
    const hitFor=data=>mode==='word'?nearestWord(data,point,c.book.language,14):nearestBubble(data,point,c.book.language);
    let timer;
    try{
      const cachedAt=performance.now();
      c.row=await get('pages',[c.book.key,n]);if(!this.currentFor(c))return;
      let data=pageData(c.row),hit=hitFor(data);
      c.timing.lookupMs=Math.round(performance.now()-cachedAt);
      if(force||!hit||!freshBubble(data,hit)){
        const start=performance.now(),pg=await c.pdf.getPage(n);if(!this.currentFor(c))return;
        const {nativeText,ocrJob}=await import('./pdf.mjs');if(!this.currentFor(c))return;
        if(!force&&!data){
          const native=await nativeText(pg,bookOcr(c.book.language)).catch(()=>null);
          if(native&&hitFor(native)){
            data=native;hit=hitFor(data);
            c.row=await change('pages',[c.book.key,n],old=>old||{key:[c.book.key,n],book:c.book.key,id:n,active:'ocr',ocr:native});
            if(!this.currentFor(c))return;
          }
        }
        if(force||!hit||!freshBubble(data,hit)){
          const region=scanAround(point,c.book.language==='ja-vertical',true);
          const scan=c.scan=ocrJob(pg,()=>{},bookOcr(c.book.language),region,point);
          const limit=new Promise((_,reject)=>{timer=setTimeout(()=>{scan.cancel();reject(Error('OCR timeout'));},10500);});
          const detected=await Promise.race([scan.promise,limit]);clearTimeout(timer);c.scan=null;
          if(!this.currentFor(c))return;
          if(!hitFor(detected))throw Error('No reliable text');
          const startSave=performance.now();
          c.row=await change('pages',[c.book.key,n],old=>{
            if(!this.currentFor(c))return old;
            const merged=mergeBubbleData(pageData(old),detected);
            checkPage(merged,c.book.pages);
            return {...old,key:[c.book.key,n],id:n,book:c.book.key,active:'ocr',ocr:merged};
          });
          if(!this.currentFor(c))return;
          data=pageData(c.row);hit=hitFor(data);
          c.timing.storeMs=Math.round(performance.now()-startSave);
        }
        c.timing.ocrMs=Math.round(performance.now()-start);
      }else c.timing.ocrMs=0;
      if(!hit||!this.currentFor(c))throw Error('No reliable text');
      c.data=data;c.hit=hit;
      c.area=boundsFor(data.groups[hit.g],mode==='word'?hit.w:undefined);
      const raw=await selection(data.groups,n,hit.g,hit.w,mode,bookLanguage(c.book.language));
      c.raw=raw;c.selected=await adjustedSelection(raw,c.row,data.groups[hit.g]);
      if(!this.currentFor(c))return;
      c.incomplete=!c.selected.sourceEdited&&(data.groups[hit.g].quality||data.quality)?.complete===false;
      c.uncertain=!c.selected.sourceEdited&&(c.incomplete||c.selected.indices.some(i=>data.groups[hit.g].words[i][5]<75));
      c.timing.textMs=Math.round(performance.now()-c.began);
      const q=data.groups[hit.g].quality||data.quality;
      if(q)for(const key of ['renderMs','prepMs','setupMs','recognizeMs','totalMs','retries','passes','renders']){
        if(Number.isFinite(q[key]))c.timing['engine'+key[0].toUpperCase()+key.slice(1)]=q[key];
      }
      this.sourceText.textContent=c.selected.original;
      this.place(c);
      const answer=await lookup(c.book,c.selected,undefined,c.target);
      if(!this.currentFor(c))return;
      c.timing.localMs=Math.round(performance.now()-c.began);
      this.show(c,answer);
      if(!answer.meaning&&!c.incomplete&&c.allowOnline&&navigator.onLine&&c.target!==translationSource(c.book.language)&&/\p{L}/u.test(c.selected.original)){
        await this.translate(c);
      }else this.finish(c,answer.meaning?'local':'unavailable');
    }catch(error){
      if(this.currentFor(c)){
        this.status.textContent=this.t('noText');
        this.rescan.hidden=false;this.region.hidden=false;this.studyBtn.hidden=false;this.finish(c,'ocr-error');
      }
    }finally{clearTimeout(timer);}
  }
  async translate(c,explicit=false){
    if(!c?.selected||!this.currentFor(c)||c.translating)return;
    if(!navigator.onLine){this.status.textContent=this.t('offline');return;}
    if(!explicit&&!c.allowOnline)return;
    if(c.target===translationSource(c.book.language))return;
    const start=performance.now();c.translating=true;this.retry.hidden=true;this.onlineBtn.hidden=true;
    this.setPhase(c,'translate');this.originalBtn.hidden=false;
    const wait=c.waiting=setTimeout(()=>{if(this.currentFor(c)&&c.translating)this.status.textContent=this.t('wait');},2200);
    try{
      requestParts(c.selected,c.book.language);
      const result=await translateOnline(c.book,c.selected,c.target,c.abort.signal,undefined,c.saveOffline,this.cache);
      if(!this.currentFor(c))return;
      this.used?.();c.timing.translationMs=Math.round(performance.now()-start);
      this.show(c,result);this.finish(c,'translated');
    }catch(error){
      if(this.currentFor(c)){this.meaning.textContent='';this.status.textContent=error.message||this.t('retry');this.retry.hidden=false;this.source.hidden=false;this.sourceText.textContent=c.selected.original;this.finish(c,'translation-error');}
    }finally{clearTimeout(wait);c.translating=false;}
  }
  finish(c,type){
    if(!this.currentFor(c))return;
    this.onTiming?.({...c.timing,totalMs:Math.round(performance.now()-c.began),kind:type,mode:c.mode});
  }
  async saveSource(){
    const c=this.current,text=this.input.value.trim();if(!c?.selected||!text||text===c.selected.original){this.editor.hidden=true;return;}
    // Cancel late translation; the edit is stored independently from OCR.
    c.abort.abort();clearTimeout(c.waiting);
    const next=this.current={...c,abort:new AbortController(),translating:false,began:performance.now(),timing:{}};
    const box=boundsFor(c.data.groups[c.hit.g],c.mode==='word'?c.hit.w:undefined);
    try{
      next.row=await change('pages',[c.book.key,c.n],old=>old&&withSourceEdit(old,c.mode,box,text));
      if(!this.currentFor(next))return;
      next.selected=await adjustedSelection(c.raw,next.row,c.data.groups[c.hit.g]);next.uncertain=false;next.incomplete=false;
      this.editor.hidden=true;this.sourceText.textContent=next.selected.original;
      const answer=await lookup(c.book,next.selected,undefined,c.target);
      this.show(next,answer);
      if(!answer.meaning&&next.allowOnline&&navigator.onLine)await this.translate(next);
    }catch(error){if(this.currentFor(next))this.status.textContent=error.message;}
  }
  openStudy(region=false){
    const c=this.current;if(!c)return;
    const frame=this.frameFor(c.n),rect=frame?.getBoundingClientRect(),v=this.scroll.getBoundingClientRect();
    const offset=rect?Math.max(0,Math.min(.999,(v.top-rect.top)/Math.max(1,rect.height))):0;
    const request={n:c.n,offset,point:c.point,mode:c.mode,region};this.close();this.study(request);
  }
}
