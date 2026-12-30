import {nearestWord,nearestBubble,scanAround} from './hit-test.mjs';
import {bookLanguage,bookOcr,translationSource} from './languages.mjs';
import {selection,lookup} from './translation.mjs';
import {translateOnline,requestParts} from './online.mjs';
import {checkPage} from './packages.mjs';
import {get,change} from './storage.mjs';
import {isAndroidNative} from './native-android.mjs';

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
const detailLabels={
 en:['Less','Move card','Auto position','Top','Bottom','Recognized text may be incomplete. Translation uses only the detected text.'],
 fa:['کمتر','جابجایی کارت','موقعیت خودکار','بالا','پایین','ممکن است متن شناسایی‌شده ناقص باشد. ترجمه فقط براساس متن خوانده‌شده است.'],
 de:['Weniger','Karte verschieben','Automatische Position','Oben','Unten','Der erkannte Text ist möglicherweise unvollständig. Übersetzung nur des erkannten Texts.'],
 ja:['閉じる','カードを移動','自動位置','上','下','認識した文字が不完全な場合があります。翻訳は認識した文字のみです。'],
 fr:['Moins','Déplacer la carte','Position automatique','Haut','Bas','Le texte reconnu peut être incomplet. Seul le texte détecté est traduit.'],
 ar:['أقل','نقل البطاقة','موضع تلقائي','أعلى','أسفل','قد يكون النص المحدد ناقصًا. الترجمة للنص المكتشف فقط.'],
 ru:['Меньше','Переместить карточку','Автопозиция','Вверх','Вниз','Распознанный текст может быть неполным. Переведен только обнаруженный текст.'],
 ko:['접기','카드 이동','자동 위치','위','아래','인식된 텍스트가 불완전할 수 있습니다. 감지된 텍스트만 번역됩니다.'],
 zh:['收起','移动卡片','自动位置','顶部','底部','识别文字可能不完整。仅翻译检测到的文字。'],
 'zh-trad':['收起','移動卡片','自動位置','頂部','底部','辨識文字可能不完整。只翻譯偵測到的文字。']
};
const detailKeys={less:0,move:1,auto:2,top:3,bottom:4,provisional:5};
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
  let groups=(previous?.groups||[]).map(g=>({...g,ocrRevision:g.ocrRevision||previous.method}));
  // Full-page OCR and previous previews can cache panel-sized false text.
  // Refresh only derived comic OCR, leaving imported books and corrections.
  if(detected.method==='eng-comic-ocr-v13')groups=groups.filter(g=>g.ocrRevision==='eng-comic-ocr-v13'||g.ocrRevision!=='eng-ocr'&&!/^eng-comic-ocr-/.test(g.ocrRevision||''));
  // Earlier page scans could store several partial paragraphs inside one
  // balloon. Replacing just the first matching block leaves stale fragments
  // that can still win the exact-word hit test. Replace only words inside
  // the measured balloon geometry, retaining neighboring dialogue.
  const only=detected.groups.length===1&&detected.groups[0];
  const shape=only?.bubble;
  if(only?.quality?.isolated&&validRect(shape)&&Array.isArray(shape.bands)&&shape.bands.length&&shape.bands.every(b=>
    Array.isArray(b)&&b.length===4&&b.every(Number.isFinite)&&b[0]>=shape.y-1e-6&&b[1]<=shape.y+shape.h+1e-6&&
    b[2]>=shape.x-1e-6&&b[3]<=shape.x+shape.w+1e-6&&b[1]>b[0]&&b[3]>b[2])){
    const fresh={...only,ocrRevision:detected.method};
    const complete=groups.find(g=>g.ocrRevision===fresh.ocrRevision&&g.quality?.complete&&similar(boundsFor(g),boundsFor(fresh)));
    if(complete&&fresh.quality?.complete===false)return {...previous,groups};
    const within=word=>{
      const x=word[1]+word[3]/2,y=word[2]+word[4]/2;
      return shape.bands.some(([t,b,l,r])=>y>=t&&y<=b&&x>=l&&x<=r);
    };
    groups=groups.flatMap(old=>{
      // A verified, independent balloon should not be split by an
      // overlapping rectangle. Actual word centers must support removal.
      const outside=old.words.filter(w=>!within(w));
      if(!outside.length)return [];
      if(outside.length===old.words.length)return [old];
      const {bubble,quality,...rest}=old;
      return [{...rest,words:outside,quality:{...quality,complete:false}}];
    });
    groups.push(fresh);
    return {...detected,groups};
  }
  const inserted=new Set();
  for(const g of detected.groups){
    const fresh={...g,ocrRevision:detected.method};
    const b=boundsFor(fresh);
    const i=groups.findIndex((old,index)=>!inserted.has(index)&&similar(boundsFor(old),b));
    if(i<0){inserted.add(groups.length);groups.push(fresh);}
    else {if(!(groups[i].ocrRevision===fresh.ocrRevision&&groups[i].quality?.complete===true&&fresh.quality?.complete===false))groups[i]=fresh;inserted.add(i);}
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
export function freshBubble(data,hit,native=isAndroidNative()){
  if(!hit)return false;
  const method=data.groups[hit.g]?.ocrRevision||data.method||'';
  return !(native?( /^eng-comic-ocr-/.test(method)&&method!=='eng-comic-ocr-v13'):/^eng-comic-ocr-v[1-9]$/.test(method))&&method!=='eng-ocr';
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

// The reader's coordinates and visualViewport offsets are layout CSS pixels.
// This also works when the keyboard or pinch zoom shrinks the visible region.
export function quickBounds({view,scroll,safe,anchor,previousSide,manualSide,expanded,cardHeight=0}){
  const margin=9;
  const left=view.left+Math.max(margin,safe.left+margin),right=view.left+view.width-Math.max(margin,safe.right+margin);
  const safeTop=view.top+safe.top+margin,safeBottom=Math.max(safeTop+1,view.top+view.height-safe.bottom-margin);
  const top=Math.max(safeTop,Math.min(safeBottom-1,scroll.top+margin)),bottom=Math.max(top+1,Math.min(safeBottom,scroll.bottom-margin));
  const usable=Math.max(1,bottom-top),width=Math.max(1,Math.min(520,right-left));
  const maxHeight=Math.max(1,Math.min(usable,view.height*(expanded ? .62 : .25),expanded?550:245));
  const h=Math.min(maxHeight,Math.max(92,cardHeight||120));
  const roomAbove=Math.max(0,anchor.top-top-6),roomBelow=Math.max(0,bottom-anchor.bottom-6);
  const automatic=previousSide||'bottom';
  const other=automatic==='bottom'?'top':'bottom';
  const room=side=>side==='top'?roomAbove:roomBelow;
  // Stay on the same side for the selected bubble unless it would obscure it.
  const side=manualSide==='top'||manualSide==='bottom'?manualSide:
    room(automatic)>=h||room(automatic)>=room(other)?automatic:other;
  return {left:left+Math.max(0,(right-left-width)/2),width,top,bottom,maxHeight,side};
}
function readCardPosition(){try{const value=localStorage.getItem('bw-native-quick-position');return ['top','bottom','auto'].includes(value)?value:'auto';}catch{return 'auto';}}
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
    this.moveBtn=button('move');
    this.actions=el('div',{className:'quick-actions'},[this.originalBtn,this.more,this.studyBtn,this.retry,this.onlineBtn,this.dialogue]);
    this.detailActions=el('div',{className:'quick-actions quick-detail',hidden:true},[this.rescan,this.region,this.moveBtn]);
    this.manualSide=readCardPosition();
    this.source=el('div',{className:'quick-original',hidden:true});
    this.sourceText=el('p',{dir:'auto'});this.origin=el('small');
    this.editBtn=button('edit');this.source.append(this.sourceText,this.origin,this.editBtn);
    this.editor=el('form',{hidden:true,className:'quick-editor'});
    this.input=el('textarea',{rows:3,maxLength:4000,dir:'auto'});this.input.setAttribute('aria-label','Correct recognized text');
    this.save=button('save');this.save.type='submit';this.cancel=button('cancel');
    this.editor.append(this.input,el('div',{className:'quick-actions'},[this.save,this.cancel]));
    this.card.append(this.header,this.meaning,this.status,this.actions,this.source,this.detailActions,this.editor);host.append(this.card);
    this.safeProbe=el('span',{className:'quick-safe-probe'});this.safeProbe.setAttribute('aria-hidden','true');host.append(this.safeProbe);
    this.expanded=false;this.originalWanted=false;
    if(window.ResizeObserver){this.sizeObserver=new ResizeObserver(()=>{if(this.visible&&this.current)this.place(this.current);});this.sizeObserver.observe(this.card);this.sizeObserver.observe(this.safeProbe,{box:'border-box'});}
    this.closeBtn.onclick=()=>this.close();
    this.handle.onclick=this.more.onclick=()=>this.expand();
    this.originalBtn.onclick=()=>{this.originalWanted=this.source.hidden;this.syncDetails();if(this.current)this.place(this.current);};
    this.moveBtn.onclick=()=>{const options=['auto','top','bottom'];this.manualSide=options[(options.indexOf(this.manualSide)+1)%3];try{localStorage.setItem('bw-native-quick-position',this.manualSide);}catch{}this.updateMoreLabel();if(this.current)this.place(this.current);};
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
    window.visualViewport?.addEventListener('scroll',()=>this.checkVisibility(),{passive:true});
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
    return key==='incomplete'?(incompleteCopy[code]||incompleteCopy.en):Object.hasOwn(detailKeys,key)?(detailLabels[code]||detailLabels.en)[detailKeys[key]]:(labels[code]||labels.en)[L[key]];
  }
  localize(){
    for(const node of this.card.querySelectorAll('[data-quick-label]')){
      const text=this.t(node.dataset.quickLabel);
      if(node===this.closeBtn){node.setAttribute('aria-label',text);node.title=text;}
      else node.textContent=text;
    }
    this.updateMoreLabel();
  }
  updateMoreLabel(){this.more.textContent=this.t(this.expanded?'less':'more');this.more.setAttribute('aria-expanded',String(this.expanded));this.moveBtn.textContent=this.t('move')+': '+this.t(this.manualSide);}
  syncDetails(){this.source.hidden=!(this.current?.selected&&(this.expanded||this.originalWanted));this.detailActions.hidden=!this.expanded;this.card.classList.toggle('expanded',this.expanded||this.originalWanted);this.originalBtn.setAttribute('aria-expanded',String(!this.source.hidden));this.updateMoreLabel();}
  get visible(){return !this.card.hidden;}
  close(){
    const c=this.current;this.serial++;this.current=null;
    c?.abort?.abort();c?.scan?.cancel();
    clearTimeout(c?.waiting);
    this.mark?.remove();this.mark=null;this.card.hidden=true;this.editor.hidden=true;
    this.expanded=false;this.originalWanted=false;this.syncDetails();
  }
  expand(on=!this.expanded){
    this.expanded=on;this.card.classList.toggle('expanded',on);
    if(!on){this.originalWanted=false;this.editor.hidden=true;}
    this.syncDetails();
    if(this.current)this.place(this.current);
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
  visibleViewport(){const v=window.visualViewport;return {left:v?.offsetLeft||0,top:v?.offsetTop||0,width:v?.width||window.innerWidth,height:v?.height||window.innerHeight};}
  safeInsets(){const style=getComputedStyle(this.safeProbe);return {top:parseFloat(style.paddingTop)||0,right:parseFloat(style.paddingRight)||0,bottom:parseFloat(style.paddingBottom)||0,left:parseFloat(style.paddingLeft)||0};}
  place(c){
    const frame=this.frameFor(c.n);if(!frame)return;
    const area=c.area||{x:c.point.x,y:c.point.y,w:0,h:0};
    const anchor=smallerRect(frame,area),view=this.visibleViewport();
    const box=quickBounds({view,scroll:this.scroll.getBoundingClientRect(),safe:this.safeInsets(),anchor,previousSide:c.side,manualSide:this.manualSide,expanded:this.expanded||this.originalWanted,cardHeight:this.card.getBoundingClientRect().height});
    c.side=box.side;this.card.dataset.side=box.side;
    this.card.style.setProperty('--quick-left',box.left+'px');this.card.style.setProperty('--quick-width',box.width+'px');
    this.card.style.setProperty('--quick-top',box.top+'px');this.card.style.setProperty('--quick-bottom',Math.max(0,window.innerHeight-box.bottom)+'px');
    this.card.style.setProperty('--quick-max-height',box.maxHeight+'px');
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
    const r=smallerRect(frame,c.area||{x:c.point.x,y:c.point.y,w:.002,h:.002}),v=this.scroll.getBoundingClientRect(),view=this.visibleViewport();
    if(r.bottom<=Math.max(v.top,view.top)||r.top>=Math.min(v.bottom,view.top+view.height)||r.right<=Math.max(v.left,view.left)||r.left>=Math.min(v.right,view.left+view.width)){this.close();return;}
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
    this.origin.textContent=[answer.label,c.engineLabel,c.uncertain?'OCR':'' ].filter(Boolean).join(' · ');
    this.originalBtn.hidden=!c.selected;this.editBtn.hidden=!c.selected;
    this.meaning.textContent=answer.meaning||answer.message||'';
    this.meaning.lang=answer.meaning?c.target:'en';this.status.textContent='';
    this.retry.hidden=true;
    const translatable=c.selected&&c.target!==translationSource(c.book.language)&&/\p{L}/u.test(c.selected.original);
    this.onlineBtn.hidden=Boolean(answer.meaning)||!translatable||c.allowOnline||!navigator.onLine;
    if(!answer.meaning&&!navigator.onLine)this.status.textContent=this.t('offline');
    this.rescan.hidden=!c.selected;this.region.hidden=false;
    this.dialogue.hidden=c.mode!=='word';
    if(c.incomplete)this.status.textContent=answer.meaning?this.t('provisional'):this.t('incomplete');
    else if(c.uncertain)this.status.textContent=this.t('edit')+' · OCR';
    this.syncDetails();this.place(c);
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
    this.card.hidden=false;this.expand(false);this.originalWanted=false;this.source.hidden=true;this.editor.hidden=true;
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
      const revision=data.groups[hit.g].ocrRevision||data.method;
      c.engineLabel=q?.engine==='paddle-v6'||revision==='eng-comic-ocr-v13'?'OCR: PaddleOCR v6':revision==='eng-comic-ocr-fallback-v13'?'OCR: Tesseract fallback':'';
      this.origin.textContent=c.engineLabel;
      if(q)for(const key of ['renderMs','prepMs','setupMs','recognizeMs','totalMs','retries','passes','renders']){
        if(Number.isFinite(q[key]))c.timing['engine'+key[0].toUpperCase()+key.slice(1)]=q[key];
      }
      this.sourceText.textContent=c.selected.original;
      this.place(c);
      const answer=await lookup(c.book,c.selected,undefined,c.target);
      if(!this.currentFor(c))return;
      c.timing.localMs=Math.round(performance.now()-c.began);
      this.show(c,answer);
      if(!answer.meaning&&c.allowOnline&&navigator.onLine&&c.target!==translationSource(c.book.language)&&/\p{L}/u.test(c.selected.original)){
        await this.translate(c);
      }else this.finish(c,answer.meaning?'local':'unavailable');
    }catch(error){
      if(this.currentFor(c)){
        this.status.textContent=this.t('noText');
        this.rescan.hidden=false;this.region.hidden=false;this.studyBtn.hidden=false;this.expand(true);this.finish(c,'ocr-error');
      }
    }finally{clearTimeout(timer);}
  }
  async translate(c,explicit=false){
    if(!c?.selected||!this.currentFor(c)||c.translating)return;
    if(!navigator.onLine){this.status.textContent=this.t('offline');return;}
    if(!explicit&&!c.allowOnline)return;
    if(c.target===translationSource(c.book.language))return;
    if(!/\p{L}/u.test(c.selected.original))return;
    const start=performance.now();c.translating=true;this.retry.hidden=true;this.onlineBtn.hidden=true;
    this.setPhase(c,'translate');this.originalBtn.hidden=false;
    const wait=c.waiting=setTimeout(()=>{if(this.currentFor(c)&&c.translating)this.status.textContent=this.t('wait');},2200);
    try{
      requestParts(c.selected,c.book.language);
      const result=await translateOnline(c.book,c.selected,c.target,c.abort.signal,undefined,c.saveOffline&&!c.incomplete&&!c.uncertain,this.cache);
      if(!this.currentFor(c))return;
      this.used?.();c.timing.translationMs=Math.round(performance.now()-start);
      this.show(c,result);this.finish(c,'translated');
    }catch(error){
      if(this.currentFor(c)){this.meaning.textContent='';this.status.textContent=error.message||this.t('retry');this.retry.hidden=false;this.originalWanted=true;this.syncDetails();this.sourceText.textContent=c.selected.original;this.finish(c,'translation-error');}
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
