import {languageOrder,targetNames,targetLanguage,translationSource} from './languages.mjs';
import {all} from './storage.mjs';

// Fixed UI strings, not library contents. Order follows languageOrder.
const statusCopy={
  bookReady:['Available on this device','روی همین دستگاه در دسترس است','Auf diesem Gerät verfügbar','この端末で閲覧できます','Disponible sur cet appareil','متاح على هذا الجهاز','Доступна на этом устройстве','이 기기에서 읽을 수 있음','可在此设备上阅读','可在此裝置上閱讀'],
  noBook:['No book open','هیچ کتابی باز نیست','Kein Buch geöffnet','本が開かれていません','Aucun livre ouvert','لم يُفتح كتاب','Нет открытой книги','열린 책 없음','尚未打开书籍','尚未開啟書籍'],
  checking:['Checking saved translations…','در حال بررسی ترجمه‌های ذخیره‌شده…','Gespeicherte Übersetzungen werden geprüft…','保存済みの翻訳を確認中…','Vérification des traductions enregistrées…','جارٍ التحقق من الترجمات المحفوظة…','Проверка сохранённых переводов…','저장된 번역 확인 중…','正在检查已保存的译文…','正在檢查已儲存的譯文…'],
  saved:['Available for this language','برای این زبان در دسترس است','Für diese Sprache verfügbar','この言語で利用できます','Disponibles pour cette langue','متاحة لهذه اللغة','Доступны для этого языка','이 언어로 이용 가능','此语言的译文可用','此語言的譯文可用'],
  notSaved:['None saved for this language yet','هنوز برای این زبان ذخیره نشده','Für diese Sprache noch nichts gespeichert','この言語の保存済み翻訳はまだありません','Aucune pour cette langue pour le moment','لا توجد ترجمات محفوظة لهذه اللغة بعد','Для этого языка пока ничего не сохранено','이 언어로 저장된 번역 없음','此语言尚无已保存的译文','此語言尚無已儲存的譯文'],
  unavailable:['Status unavailable','وضعیت قابل بررسی نیست','Status nicht verfügbar','状態を確認できません','Statut indisponible','الحالة غير متاحة','Статус недоступен','상태 확인 불가','状态不可用','狀態不可用'],
  saveOn:['Automatic saving: on','ذخیره خودکار: روشن','Automatisches Speichern: an','自動保存：オン','Enregistrement automatique : activé','الحفظ التلقائي: مفعّل','Автосохранение: вкл.','자동 저장: 켬','自动保存：已开启','自動儲存：已開啟'],
  saveOff:['Automatic saving: off','ذخیره خودکار: خاموش','Automatisches Speichern: aus','自動保存：オフ','Enregistrement automatique : désactivé','الحفظ التلقائي: متوقف','Автосохранение: выкл.','자동 저장: 끔','自动保存：已关闭','自動儲存：已關閉'],
  newOnline:['Internet required · online translation','نیازمند اینترنت · ترجمه آنلاین','Internet erforderlich · Online-Übersetzung','インターネットが必要・オンライン翻訳','Internet requis · traduction en ligne','الإنترنت مطلوب · ترجمة عبر الإنترنت','Нужен интернет · онлайн-перевод','인터넷 필요 · 온라인 번역','需要互联网 · 在线翻译','需要網路 · 線上翻譯'],
  newOffline:['Connect to the internet to translate new text','برای ترجمه متن جدید به اینترنت متصل شوید','Für neue Übersetzungen mit dem Internet verbinden','新しい翻訳にはインターネットに接続してください','Connectez-vous pour traduire du nouveau texte','اتصل بالإنترنت لترجمة نص جديد','Подключитесь к интернету для нового перевода','새 번역을 위해 인터넷에 연결하세요','联网后才能翻译新文本','連線後才能翻譯新文字'],
  autoOff:['Automatic translation is off','ترجمه خودکار خاموش است','Automatische Übersetzung ist aus','自動翻訳はオフです','Traduction automatique désactivée','الترجمة التلقائية متوقفة','Автоматический перевод выключен','자동 번역이 꺼져 있음','自动翻译已关闭','自動翻譯已關閉'],
  sameLanguage:['Choose a different target language','زبان مقصد دیگری انتخاب کنید','Eine andere Zielsprache wählen','別の翻訳先言語を選んでください','Choisissez une autre langue cible','اختر لغة هدف مختلفة','Выберите другой язык перевода','다른 번역 언어를 선택하세요','请选择不同的目标语言','請選擇不同的目標語言']
};

function locale(doc){
  const lang=doc.documentElement.lang;
  return lang==='zh-Hant'?'zh-trad':lang==='zh-Hans'?'zh':lang.split('-')[0];
}
function copy(key,doc){
  return statusCopy[key][languageOrder.indexOf(locale(doc))]||statusCopy[key][0];
}
function hasText(value){
  return typeof value==='string'?Boolean(value.trim()):value&&typeof value==='object'&&typeof value.meaning==='string'&&Boolean(value.meaning.trim());
}
function belongsToTarget(id,target){
  // Persian is the legacy unqualified format; all other languages are prefixed.
  if(typeof id!=='string')return false;
  return target==='fa'?!languageOrder.some(lang=>lang!=='fa'&&id.startsWith(lang+':')):id.startsWith(target+':');
}
export function hasSavedTranslations(batches,corrections,target){
  return batches.some(row=>belongsToTarget(row.id,target)&&(
    hasText(row.result?.paragraph)||(Array.isArray(row.result?.words)&&row.result.words.some(hasText))||
    (Array.isArray(row.result?.sentences)&&row.result.sentences.some(hasText))))||
    corrections.some(row=>belongsToTarget(row.id,target)&&hasText(row.meaning));
}
export function newTranslationStatus({book,target,allowOnline,online}){
  if(book&&translationSource(book.language)===targetLanguage(target))return 'sameLanguage';
  if(!allowOnline)return 'autoOff';
  return online?'newOnline':'newOffline';
}
let revision=0;
/** Refresh facts, not preferences. Never translates anything or writes storage. */
export async function refreshNativeSettings({book,target,allowOnline,saveOffline,online=navigator.onLine},doc=document,readAll=all){
  if(doc.documentElement.dataset.enhancedReader!=='true'&&doc.documentElement.dataset.nativeAndroid!=='true')return;
  const ticket=++revision;
  const dest=targetLanguage(target);
  const targetNode=doc.querySelector('#native-target-language');
  const summary=doc.querySelector('#native-offline-summary');
  if(!targetNode||!summary)return;
  targetNode.textContent=targetNames[dest];targetNode.hidden=false;
  summary.hidden=false;
  const set=(id,key)=>{doc.querySelector('#'+id).textContent=copy(key,doc);};
  set('native-book-status',book?'bookReady':'noBook');
  set('native-auto-save-status',saveOffline?'saveOn':'saveOff');
  set('native-new-status',newTranslationStatus({book,target:dest,allowOnline,online}));
  if(!book){set('native-saved-status','noBook');return;}
  // Only inspect stored translations while the settings UI is open; target
  // language/status labels above remain instant even for a very large library.
  if(!doc.querySelector('#preferences')?.open)return;
  set('native-saved-status','checking');
  try{
    const [batches,corrections]=await Promise.all([readAll('batches',book.key),readAll('corrections',book.key)]);
    if(ticket===revision)set('native-saved-status',hasSavedTranslations(batches,corrections,dest)?'saved':'notSaved');
  }catch{
    if(ticket===revision)set('native-saved-status','unavailable');
  }
}
