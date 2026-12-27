/** Android's platform select popup ignores the reader palette. Use a single,
 * accessible, themed dialog for each single-choice select, keeping the real
 * control (value, labels and existing change handlers) as the source of truth. */
export function installThemedSelects(doc=document){
  const dialog=doc.createElement('dialog');
  dialog.id='native-select-menu';
  const heading=doc.createElement('header');
  heading.className='dialog-head';
  const title=doc.createElement('h2');title.id='native-select-title';
  const close=doc.createElement('button');close.type='button';close.textContent='×';close.dataset.close='';
  heading.append(title,close);dialog.append(heading);
  const items=doc.createElement('div');items.className='native-select-items';
  dialog.append(items);dialog.setAttribute('aria-labelledby',title.id);
  doc.body.append(dialog);
  let select=null, keyboardTrigger=null, backdropPress=false;
  const closeWords={en:'Close',fa:'بستن',de:'Schließen',ja:'閉じる',fr:'Fermer',ar:'إغلاق',ru:'Закрыть',ko:'닫기',zh:'关闭'};
  function open(el){
    if(dialog.open||el.disabled||el.multiple||el.size>1)return;
    select=el;backdropPress=false;items.replaceChildren();
    const label=el.getAttribute('aria-label')||el.labels?.[0]?.textContent?.trim().replace(el.textContent.trim(),'')||el.title||el.selectedOptions[0]?.textContent||'';
    title.textContent=label.trim()||el.selectedOptions[0]?.textContent||'';
    close.setAttribute('aria-label',closeWords[doc.documentElement.lang.split('-')[0]]||'Close');
    for(const option of el.options){
      if(option.hidden)continue;
      const button=doc.createElement('button');button.type='button';button.className='native-select-option';
      button.disabled=option.disabled||option.parentElement?.disabled===true;
      const label=doc.createElement('span');label.textContent=option.textContent;label.dir='auto';
      const mark=doc.createElement('span');mark.className='native-select-check';mark.setAttribute('aria-hidden','true');mark.textContent=option.selected?'✓':'';
      button.append(label,mark);
      button.setAttribute('aria-pressed',String(option.selected));
      button.addEventListener('click',()=>{
        const changed=el.selectedIndex!==option.index;
        el.selectedIndex=option.index;
        dialog.close();
        if(changed){
          el.dispatchEvent(new Event('input',{bubbles:true}));
          el.dispatchEvent(new Event('change',{bubbles:true}));
        }
      });
      items.append(button);
    }
    dialog.showModal();
    const selected=items.querySelector('[aria-pressed=true]:not(:disabled)');
    selected?.focus({preventScroll:true});selected?.scrollIntoView({block:'nearest'});
  }
  const eligible=el=>el&&!el.disabled&&!el.multiple&&el.size<=1;
  // Do not open a modal while the finger is still down. The new top-layer
  // dialog would receive the same gesture's pointerup/click, dismissing
  // itself (or selecting whichever option is under the release point).
  // Suppress only the platform picker on press; commit our opening on click.
  const suppressNativePicker=event=>{
    const el=event.target.closest?.('select');
    if(eligible(el)&&(event.button===undefined||event.button===0))event.preventDefault();
  };
  doc.addEventListener('pointerdown',suppressNativePicker,{capture:true,passive:false});
  doc.addEventListener('mousedown',suppressNativePicker,{capture:true,passive:false});
  doc.addEventListener('click',event=>{
    const el=event.target.closest?.('select');
    if(!eligible(el))return;
    event.preventDefault();event.stopPropagation();open(el);
  },true);
  doc.addEventListener('keydown',event=>{
    const el=event.target.closest?.('select');
    if(!eligible(el)||!['Enter',' ','ArrowDown','ArrowUp'].includes(event.key))return;
    if(event.ctrlKey||event.metaKey)return;
    event.preventDefault();
    // Space/Enter may activate a button on key release. Wait for keyup before
    // shifting focus to an option so the opening key cannot select one.
    if(event.key==='Enter'||event.key===' ')keyboardTrigger={el,key:event.key};
    else if(!event.repeat)open(el);
  },true);
  doc.addEventListener('keyup',event=>{
    const trigger=keyboardTrigger;
    if(!trigger||event.key!==trigger.key)return;
    keyboardTrigger=null;
    if(event.target!==trigger.el)return;
    event.preventDefault();event.stopPropagation();open(trigger.el);
  },true);
  function outside(event){
    if(event.target!==dialog)return false;
    const rect=dialog.getBoundingClientRect();
    return event.clientX<rect.left||event.clientX>=rect.right||
           event.clientY<rect.top||event.clientY>=rect.bottom;
  }
  dialog.addEventListener('pointerdown',event=>{backdropPress=outside(event);});
  dialog.addEventListener('pointercancel',()=>{backdropPress=false;});
  dialog.addEventListener('click',event=>{
    const dismiss=backdropPress&&outside(event);
    backdropPress=false;
    if(dismiss)dialog.close();
  });
  close.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{if(!dialog.open){backdropPress=false;select?.focus({preventScroll:true});select=null;}});
  return dialog;
}
