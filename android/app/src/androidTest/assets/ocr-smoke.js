window.__bwSmoke=null;
(async()=>{
  let pdf;
  try {
    const local=path=>new URL(path,location.href).href;
    const plugin=Capacitor.Plugins.BookWormNative;
    const info=await plugin.info();
    const file=await plugin.beginExport({filename:'smoke.txt',mimeType:'text/plain',size:3});
    const staged=await plugin.appendExport({token:file.token,offset:0,base64:'YWJj'});
    await plugin.cancelExport({token:file.token});
    const model=await fetch(local('./vendor/eng.traineddata'));
    const storage=await import(local('./storage.mjs'));
    await storage.put('prefs',{key:'android-smoke',value:'ok'});
    const stored=await storage.get('prefs','android-smoke');
    await storage.remove('prefs','android-smoke');
    const {ocrJob,openPdf,nativeOcrStats,releaseNativeOcr}=await import(local('./pdf.mjs'));
    const {scanAround,nearestWord,nearestBubble}=await import(local('./hit-test.mjs'));
    const {nativeComicStats}=await import(local('./native-comic-ocr.mjs'));
    const {createSessionTranslationCache,createTranslationConnection,translateParts}=await import(local('./online.mjs'));
    let requests=0,heads=0;
    const cache=createSessionTranslationCache();
    const warm=createTranslationConnection(async (url,options)=>{
      if(url==='https://api.mymemory.translated.net/get'&&options.method==='HEAD'&&!options.body)heads++;
      return new Response(null);
    });
    await warm.warm();await warm.warm();
    const mocked=async()=>{requests++;await new Promise(r=>setTimeout(r,200));return Response.json({responseStatus:200,responseData:{translatedText:'کتاب'}});};
    const coldStart=performance.now();
    const firstTranslation=await translateParts(['Book'],'en','fa',null,null,mocked,cache);
    const coldTranslationMs=Math.round(performance.now()-coldStart);
    const warmStart=performance.now();
    const repeatedTranslation=await translateParts(['Book'],'en','fa',null,null,mocked,cache);
    const repeatedTranslationMs=Math.round(performance.now()-warmStart);
    cache.clear();
    const cacheWorks=heads===1&&requests===1&&firstTranslation==='کتاب'&&repeatedTranslation==='کتاب'&&cache.size()===0;

    await document.fonts.load('50px Vazirmatn');
    const canvas=document.createElement('canvas');
    canvas.width=800;canvas.height=15000;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,800,15000);
    ctx.textAlign='center';ctx.fillStyle='#111';ctx.font='bold 34px sans-serif';
    ctx.fillText('HELLO WORLD',400,435);
    ctx.font='italic bold 35px sans-serif';
    for(const [text,y] of [["I'M",7758],['READY',7800],['NOW!',7842]])ctx.fillText(text,400,y);
    ctx.font='bold 25px sans-serif';ctx.fillText('GO!',660,7804);
    ctx.fillStyle='#333';ctx.font='bold 28px sans-serif';ctx.fillText('ANOTHER LEVEL',400,11200);
    // Closed black speech balloon with white condensed three-line text.
    ctx.fillStyle='#777';ctx.fillRect(0,9000,800,550);
    ctx.fillStyle='#080808';ctx.beginPath();
    for(const [x,y] of [[225,9140],[400,9070],[575,9140],[575,9320],[400,9390],[225,9320]])ctx.lineTo(x,y);
    ctx.closePath();ctx.fill();
    ctx.fillStyle='#fff';ctx.font='bold 30px sans-serif';
    for(const [text,y] of [['WAIT FOR ME',9195],['THE DOOR IS',9237],['OPEN NOW!',9279]])ctx.fillText(text,400,y);
    ctx.fillStyle='#777';ctx.fillRect(0,12500,800,550);
    ctx.fillStyle='#fff';ctx.strokeStyle='#111';ctx.lineWidth=3;ctx.beginPath();
    ctx.ellipse(450,12760,248,200,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle='#111';ctx.font='bold 31px sans-serif';
    for(const [text,y] of [['ARE WE READY',12692],['FOR THE NEXT',12731],['FIVE LINE TEST',12770],['READ EVERY LINE',12809],['SAMPLES...?',12848]])ctx.fillText(text,450,y);
    ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(86,12740,69,55,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle='#111';ctx.font='bold 21px sans-serif';ctx.fillText('STOP!',86,12747);
    const jpeg=Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.97).split(',')[1]),c=>c.charCodeAt(0));
    canvas.width=canvas.height=0;
    // A real, image-only PDF with the same tall dimensions as the reported file.
    const enc=new TextEncoder(),w=800,h=15000;
    const stream=enc.encode('q '+w+' 0 0 '+h+' 0 0 cm /Im0 Do Q\n');
    const objects=[
      [enc.encode('<< /Type /Catalog /Pages 2 0 R >>')],
      [enc.encode('<< /Type /Pages /Kids [3 0 R] /Count 1 >>')],
      [enc.encode('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+w+' '+h+'] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>')],
      [enc.encode('<< /Type /XObject /Subtype /Image /Width '+w+' /Height '+h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n'),jpeg,enc.encode('\nendstream')],
      [enc.encode('<< /Length '+stream.length+' >>\nstream\n'),stream,enc.encode('endstream')]
    ];
    const chunks=[enc.encode('%PDF-1.4\n')],offsets=[0];let cursor=chunks[0].length;
    for(let i=0;i<objects.length;i++){
      offsets.push(cursor);const parts=[enc.encode((i+1)+' 0 obj\n'),...objects[i],enc.encode('\nendobj\n')];
      chunks.push(...parts);cursor+=parts.reduce((sum,part)=>sum+part.length,0);
    }
    chunks.push(enc.encode('xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+cursor+'\n%%EOF\n'));
    const started=performance.now();
    pdf=await openPdf(new Blob(chunks,{type:'application/pdf'}));const pg=await pdf.getPage(1);
    const size=pg.getViewport({scale:1}),openMs=Math.round(performance.now()-started);
    const reads=[],baseline=[];
    const examples=[[422,'HELLO WORLD'],[7786,"I'M READY NOW"],[11190,'ANOTHER LEVEL'],[9225,'WAIT FOR ME THE DOOR IS OPEN NOW']];
    for(const [y,expected] of examples.slice(0,3)){
      const point={x:.5,y:y/15000,width:390,height:390*15000/800,scale:1};
      const began=performance.now();
      const result=await ocrJob(pg,()=>{},'en-comic',scanAround(point,false,true),point,false).promise;
      const hit=nearestWord(result,point,'en-comic',14);
      baseline.push({expected,selected:hit?result.groups[hit.g].words.map(w=>w[0]).join(' '):'',ms:Math.round(performance.now()-began)});
    }
    const beforePersian=nativeOcrStats();
    releaseNativeOcr();
    for(const [y,expected] of examples){
      const point={x:.5,y:y/15000,width:390,height:390*15000/800,scale:1};
      const began=performance.now();
      const result=await ocrJob(pg,()=>{},'en-comic',scanAround(point,false,true),point).promise;
      const hit=nearestWord(result,point,'en-comic',14);
      const selected=hit?result.groups[hit.g].words.map(word=>word[0]).join(' '):'';
      reads.push({expected,selected,method:result.method,ms:Math.round(performance.now()-began),stats:nativeComicStats()});
    }
    const fiveReads=[];
    for(const zoom of [1,1.5])for(const y of [12682,12760,12839]){
      const point={x:450/800,y:y/15000,width:390*zoom,height:390*zoom*15000/800,scale:1};
      const began=performance.now();
      const result=await ocrJob(pg,()=>{},'en-comic',scanAround(point,false,true),point).promise;
      const hit=nearestBubble(result,point,'en-comic');
      const selected=hit?result.groups[hit.g].words.map(w=>w[0]).join(' '):'';
      fiveReads.push({zoom,y,selected,method:result.method,ms:Math.round(performance.now()-began),stats:nativeComicStats()});
    }
    // Normal English on a scanned PDF must still use the native Paddle detector.
    const ordinary={x:.5,y:422/15000,width:390,height:390*15000/800,scale:1};
    const ordinaryRead=await ocrJob(pg,()=>{},'en',scanAround(ordinary,false,true),ordinary).promise;
    if(ordinaryRead.method!=='eng-comic-ocr-v13'||!ordinaryRead.groups.some(g=>/HELLO WORLD/i.test(g.words.map(w=>w[0]).join(' '))))throw Error('English scan bypassed Paddle focus');
    const fiveComplete=fiveReads.every(r=>/ARE WE READY FOR THE NEXT FIVE LINE TEST READ EVERY LINE SAMPLES\.{2,}\?/i.test(r.selected)&&!/STOP/i.test(r.selected));
    // 30 original, synthetic varied bubbles. The user's private PDF is not
    // available on this runner. Report this benchmark separately.
    const extra=[];
    for(let i=1;i<=30;i++){
      const left=i%2===0,center=left?260:540,dark=i%3===0,polygon=i%4===0,rotate=i%5===0;
      const expected='LEVEL '+i+' KEEP WATCH MOVE NOW!';
      const mockPage={pageNumber:1,getViewport:({scale})=>({width:800*scale,height:15000*scale}),
        render:({canvasContext:c,viewport:v,transform})=>{
          c.save();c.translate(transform?.[4]||0,transform?.[5]||0);c.scale(v.width/800,v.height/15000);
          c.fillStyle='#777';c.fillRect(0,0,800,15000);c.fillStyle=dark?'#080808':'#fefefe';
          c.beginPath();
          if(polygon){c.moveTo(center-191,7450);c.lineTo(center,7400);c.lineTo(center+191,7450);c.lineTo(center+191,7580);c.lineTo(center,7620);c.lineTo(center-191,7580);c.closePath();}
          else c.ellipse(center,7510,192,118,0,0,Math.PI*2);
          c.fill();
          c.save();c.translate(center,7510);if(rotate)c.rotate(.038);
          c.fillStyle=dark?'#fff':'#111';c.textAlign='center';c.font=(i%2?'italic ':'')+'bold 33px sans-serif';
          c.fillText('LEVEL '+i,0,-37);c.fillText('KEEP WATCH',0,4);c.fillText('MOVE NOW!',0,45);c.restore();
          const neighbor=left?685:115;c.fillStyle='#fff';c.beginPath();c.ellipse(neighbor,7510,65,41,0,0,Math.PI*2);c.fill();
          c.fillStyle='#111';c.font='bold 22px sans-serif';c.textAlign='center';c.fillText('EXIT',neighbor,7517);c.restore();
          return {promise:Promise.resolve(),cancel(){}};
        }};
      const point={x:center/800,y:7502/15000,width:390,height:390*15000/800,scale:1};
      const began=performance.now();
      try{
        const result=await ocrJob(mockPage,()=>{},'en-comic',scanAround(point,false,true),point).promise;
        const hit=nearestBubble(result,point,'en-comic');
        const text=hit?result.groups[hit.g].words.map(w=>w[0]).join(' '):'';
        extra.push({i,dark,polygon,rotate,expected,text,ms:Math.round(performance.now()-began),complete:text===expected,neighbor:/EXIT/i.test(text),method:result.method});
      }catch(e){extra.push({i,expected,text:'',ms:Math.round(performance.now()-began),complete:false,neighbor:false,error:String(e)});}
    }
    const extraComplete=extra.filter(x=>x.complete).length,extraNeighbor=extra.filter(x=>x.neighbor).length;
    const durations=extra.map(x=>x.ms).sort((a,b)=>a-b);
    const extraStats={count:extra.length,complete:extraComplete,neighbor:extraNeighbor,median:durations[Math.floor(durations.length/2)],p95:durations[Math.ceil(.95*durations.length)-1]};

    // Actual raster recognition across font styles, including real leading
    // zeros so DID correction cannot rely on a hard-coded numeric mapping.
    const fontCases=[];
    const fonts=['bold 32px sans-serif','italic bold 32px sans-serif','bold 32px serif',
      'italic bold 32px serif','bold 30px monospace','italic bold 30px monospace'];
    for(const [index,font] of fonts.entries())for(const numeric of [false,true]){
      const center=index%2?540:260,dark=index%3===0,headline=numeric?'LEVEL 010':'DID YOU SEE?';
      const expected=headline+' KEEP WATCH MOVE NOW!';
      const sample={pageNumber:1,getViewport:({scale})=>({width:800*scale,height:15000*scale}),
        render:({canvasContext:c,viewport:v,transform})=>{
          c.save();c.translate(transform?.[4]||0,transform?.[5]||0);c.scale(v.width/800,v.height/15000);
          c.fillStyle='#777';c.fillRect(0,0,800,15000);c.fillStyle=dark?'#080808':'#fefefe';
          c.beginPath();c.ellipse(center,7510,192,118,0,0,Math.PI*2);c.fill();
          c.save();c.translate(center,7510);if(index%5===0)c.rotate(.038);
          c.fillStyle=dark?'#fff':'#111';c.textAlign='center';c.font=font;
          c.fillText(headline,0,-37);c.fillText('KEEP WATCH',0,4);c.fillText('MOVE NOW!',0,45);c.restore();
          c.restore();return {promise:Promise.resolve(),cancel(){}};
        }};
      const point={x:center/800,y:7502/15000,width:390,height:390*15000/800,scale:1},begin=performance.now();
      try{
        const result=await ocrJob(sample,()=>{},'en-comic',scanAround(point,false,true),point).promise;
        const hit=nearestBubble(result,point,'en-comic');
        const text=hit?result.groups[hit.g].words.map(w=>w[0]).join(' '):'';
        fontCases.push({font,numeric,text,expected,complete:text.toUpperCase()===expected,
          critical:numeric?/\b010\b/.test(text):/\bDID\b/i.test(text),ms:Math.round(performance.now()-begin)});
      }catch(e){fontCases.push({font,numeric,expected,text:'',complete:false,critical:false,error:String(e)});}
    }
    const fontStats={count:fontCases.length,complete:fontCases.filter(x=>x.complete).length,
      letters:fontCases.filter(x=>!x.numeric&&x.critical).length,numbers:fontCases.filter(x=>x.numeric&&x.critical).length};

    // Rasterized fine print in original synthetic balloons with a neighboring
    // large label. Verify the small-font recovery rather than a mocked OCR.
    const fineCases=[];
    for(const size of [14,16,18,20]){
      const sample={pageNumber:1,getViewport:({scale})=>({width:800*scale,height:15000*scale}),
        render:({canvasContext:c,viewport:v,transform})=>{
          c.save();c.translate(transform?.[4]||0,transform?.[5]||0);c.scale(v.width/800,v.height/15000);
          c.fillStyle='#777';c.fillRect(0,0,800,15000);c.fillStyle='#fff';c.beginPath();c.ellipse(315,7510,124,75,0,0,Math.PI*2);c.fill();
          c.textAlign='center';c.fillStyle='#111';c.font='bold '+size+'px sans-serif';
          c.fillText('READ THE NOTE',315,7490);c.fillText('KEEP GOING',315,7512);c.fillText('WE ARE READY',315,7534);
          c.fillStyle='#fff';c.beginPath();c.ellipse(575,7510,110,65,0,0,Math.PI*2);c.fill();c.fillStyle='#111';c.font='bold 34px sans-serif';c.fillText('EXIT',575,7520);
          c.restore();return {promise:Promise.resolve(),cancel(){}};
        }};
      const point={x:315/800,y:7508/15000,width:390,height:390*15000/800,scale:1};
      try{
        const result=await ocrJob(sample,()=>{},'en-comic',scanAround(point,false,true),point).promise;
        const hit=nearestBubble(result,point,'en-comic');const text=hit?result.groups[hit.g].words.map(w=>w[0]).join(' '):'';
        fineCases.push({size,text,detail:nativeComicStats()?.detailPass===true,complete:text.toUpperCase()==='READ THE NOTE KEEP GOING WE ARE READY',neighbor:/EXIT/i.test(text)});
      }catch(e){fineCases.push({size,text:'',detail:false,complete:false,neighbor:false,error:String(e)});}
    }
    const fineStats={count:fineCases.length,complete:fineCases.filter(x=>x.complete).length,detail:fineCases.filter(x=>x.detail).length,neighbor:fineCases.filter(x=>x.neighbor).length};

    // The actual mobile app must override Android's green popup; exercise the
    // real select, all selectable palettes, and the navigation button location.
    const settings=document.querySelector('#settings');settings.click();
    const select=document.querySelector('#interface-language'),menu=document.querySelector('#native-select-menu');
    const root=document.documentElement;
    const originalPalette=root.dataset.palette,originalDark=root.classList.contains('dark');
    const themes=[];
    for(const palette of ['emerald','terracotta','neon','amber','ocean','plum']){
      root.dataset.palette=palette;
      for(const dark of [false,true]){
        root.classList.toggle('dark',dark);select.click();
        const option=menu.querySelector('.native-select-option');
        const style=getComputedStyle(option);
        const probe=document.createElement('span');probe.style.backgroundColor='var(--wash)';document.body.append(probe);
        const matches=style.backgroundColor===getComputedStyle(probe).backgroundColor;probe.remove();
        themes.push(menu.open&&matches&&menu.querySelectorAll('.native-select-option').length===10);
        menu.close();await new Promise(r=>setTimeout(r,25));
      }
    }
    root.dataset.palette=originalPalette;root.classList.toggle('dark',originalDark);
    select.click();menu.querySelectorAll('.native-select-option')[1].click();
    const changeWorks=select.value==='fa'&&root.lang.startsWith('fa');
    await new Promise(r=>setTimeout(r,25));
    select.click();menu.querySelectorAll('.native-select-option')[0].click();
    const backLocated=!!document.querySelector('.head-actions #comic-return');
    document.querySelector('#preferences').close();
    await pdf.destroy();pdf=null;
    const pageFor={pageNumber:1,getViewport:({scale})=>({width:980*scale,height:520*scale}),render:({canvasContext:c,viewport:v})=>{
      const scale=v.width/980;c.fillStyle='#fff';c.fillRect(0,0,v.width,v.height);c.fillStyle='#000';
      c.font=(50*scale)+'px Vazirmatn';c.textAlign='right';c.direction='rtl';
      ['سلام دنیا','این یک کتاب است','مطالعه کتاب'].forEach((line,i)=>c.fillText(line,900*scale,(140+i*130)*scale));
      return {promise:Promise.resolve(),cancel(){}};
    }};
    const persianStart=performance.now(),fa=await ocrJob(pageFor,()=>{},'fa').promise;
    const faText=fa.groups.flatMap(g=>g.words.map(w=>w[0])).join(' ');
    const stats=nativeOcrStats();releaseNativeOcr();
    const defaultAutoOcr=document.querySelector('#auto-ocr').checked;
    const nativeWarm=await globalThis.Capacitor.Plugins.ComicOcrNative.warm().then(r=>r.engine==='paddle-v6',()=>false);
    window.__bwSmokeText=JSON.stringify({fiveComplete,extraStats,fontStats,fineStats,fineCases,defaultAutoOcr,nativeWarm,openMs,baseline:baseline.map(({expected,selected,ms})=>({expected,selected,ms})),reads:reads.map(({expected,selected,ms})=>({expected,selected,ms})),fiveReads:fiveReads.map(({zoom,y,selected,ms})=>({zoom,y,selected,ms})),themes,changeWorks,backLocated,cacheWorks,coldTranslationMs,repeatedTranslationMs,persian:faText,persianMs:Math.round(performance.now()-persianStart),beforePersian,stats,fontCases,extra});
    window.__bwSmoke=Boolean(info.version===window.__bwSmokeExpected?.version && info.packageId===window.__bwSmokeExpected?.id && document.querySelector('#about-version')?.textContent===window.__bwSmokeExpected?.version && staged.written===3 && model.ok &&
      isSecureContext && cacheWorks && stored.value==='ok' && !navigator.serviceWorker?.controller &&
      size.width===800 && size.height===15000 &&
      /HELLO WORLD/i.test(reads[0].selected) && /I['’]M READY NOW/i.test(reads[1].selected) &&
      !/GO/i.test(reads[1].selected) && /ANOTHER LEVEL/i.test(reads[2].selected) &&
      /WAIT FOR ME THE DOOR IS OPEN NOW/i.test(reads[3].selected) && reads[3].method==='eng-comic-ocr-v13' && reads[3].stats.isolated && reads[3].stats.engine==='paddle-v6' &&
      reads.slice(0,3).filter(r=>r.method==='eng-comic-ocr-v13').length>=2 && fiveComplete && extraComplete>=24 && extraNeighbor===0 && fontStats.complete>=10 && fontStats.letters===6 && fontStats.numbers===6 && fineStats.complete===4 && fineCases[0].detail && fineStats.neighbor===0 && defaultAutoOcr && nativeWarm && themes.every(Boolean) && changeWorks && backLocated &&
      faText.includes('سلام') && beforePersian.created===1 && beforePersian.reused===2);
  }catch(e){window.__bwSmoke=false;window.__bwSmokeError=String(e);}
  finally{if(pdf)await pdf.destroy().catch(()=>{});}
})();
true;
