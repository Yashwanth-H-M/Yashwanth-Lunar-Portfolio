'use strict';
(()=>{
  const q=s=>document.querySelector(s);
  const all=s=>Array.from(document.querySelectorAll(s));
  const projects=all('.project');
  const controls=all('.pick');
  let index=-1,hoverTimer,rec,lastScroll=-Infinity;
  // Crossing a stationary cursor while scrolling should not decode new
  // project images or resize the document under the reader.
  window.addEventListener('scroll',()=>{
    lastScroll=performance.now();clearTimeout(hoverTimer);
  },{passive:true});
  function stop(){if(rec){rec.abort();rec=null}}
  function select(i){
    clearTimeout(hoverTimer);
    if(i===index)return;
    if(index===1)stop();
    index=i;
    projects.forEach((el,n)=>{
      el.classList.toggle('current',i===n);
      el.querySelector('.pick').setAttribute('aria-expanded',String(i===n));
      el.querySelector('.story').hidden=i!==n;
    });
    q('.catalogue').dataset.selected=i;
    window.dispatchEvent(new Event('projectchange'));
  }
  controls.forEach((b,i)=>{
    b.addEventListener('click',()=>select(i));
    b.addEventListener('focus',()=>select(i));
    b.addEventListener('pointerenter',e=>{
      if(e.pointerType!=='mouse'||!matchMedia('(hover: hover)').matches)return;
      if(document.activeElement.matches('.story input, .story textarea')||q('dialog[open]')||document.documentElement.classList.contains('tour'))return;
      if(performance.now()-lastScroll<90)return;
      clearTimeout(hoverTimer);hoverTimer=setTimeout(()=>select(i),80);
    });
    b.addEventListener('pointerleave',()=>clearTimeout(hoverTimer));
    b.addEventListener('keydown',e=>{
      const idx={ArrowUp:(i+3)%4,ArrowDown:(i+1)%4,Home:0,End:3}[e.key];
      if(idx!==undefined){e.preventDefault();controls[idx].focus({preventScroll:true})}
    });
  });
  select(0);
  // The main link always brings the featured demo back, even after a different preview.
  q('.hero-actions .cta').addEventListener('click',()=>select(0));
  // One video serves the inline preview and the expanded player. Keep it
  // unloaded until Mars is visible or the visitor explicitly requests it.
  const cinema=q('#cinema'),watch=q('#watch-mars'),film=q('#mars-film');
  const toggle=q('#mars-toggle'),caption=watch.querySelector('b');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const connection=navigator.connection;
  let onscreen=false, userPaused=false;
  function indicate(){
    const preview=film.parentElement===watch;
    const playing=preview&&!film.paused;
    toggle.hidden=!preview||!film.classList.contains('started');
    toggle.textContent=playing?'Pause':'Resume';
    toggle.setAttribute('aria-label',toggle.textContent+' Mars preview');
    caption.textContent=toggle.hidden?'Watch Mars':'Watch from start';
  }
  function prepare(){
    film.muted=true;
    film.playsInline=true;
    if(!film.hasAttribute('src')||film.error)film.src=watch.href;
  }
  function inline(){
    film.controls=false;
    film.loop=true;
    film.setAttribute('aria-hidden','true');
    if(film.parentElement!==watch)watch.querySelector('span').before(film);
    prepare();
    film.play().catch(indicate);
  }
  function syncPreview(){
    if(cinema.open){
      if(document.hidden)film.pause();
      return;
    }
    if(film.parentElement===cinema&&film.hasAttribute('src'))return;
    const canPlay=onscreen&&index===0&&!document.hidden&&!userPaused&&
      !document.documentElement.classList.contains('tour')&&!q('dialog[open]')&&
      !reduce.matches&&!connection?.saveData&&film.canPlayType('video/mp4');
    if(!canPlay){film.pause();return}
    if(film.paused)inline();
  }
  film.addEventListener('playing',()=>{film.classList.add('started');indicate()});
  film.addEventListener('pause',indicate);
  film.addEventListener('error',()=>{film.classList.remove('started');indicate()});
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(([entry])=>{
      onscreen=entry.isIntersecting&&entry.intersectionRatio>=.5;
      syncPreview();
    },{threshold:[0,.5]});
    observer.observe(watch);
    document.addEventListener('visibilitychange',syncPreview);
    window.addEventListener('projectchange',syncPreview);
    window.addEventListener('pageshow',syncPreview);
    reduce.addEventListener?.('change',syncPreview);
    connection?.addEventListener?.('change',syncPreview);
    new MutationObserver(syncPreview).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  }
  toggle.onclick=()=>{
    userPaused=!film.paused;
    if(userPaused)film.pause();
    else inline();
  };
  watch.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!cinema.showModal||!film.canPlayType('video/mp4'))return;
    e.preventDefault();
    film.pause();
    q('#mars-summary').before(film);
    film.removeAttribute('aria-hidden');
    film.loop=false;
    film.controls=true;
    cinema.showModal();
    prepare();
    film.currentTime=0;
    film.play().catch(()=>{}); // The native play control remains available.
  });
  q('#close-cinema').onclick=()=>cinema.close();
  cinema.onclick=e=>{if(e.target===cinema)cinema.close()};
  cinema.onclose=()=>{
    film.pause();
    userPaused=true;
    film.classList.remove('started');
    film.removeAttribute('src');
    film.load();
    indicate();
  };
  const viewer=q('#viewer'),big=viewer.querySelector('img');
  all('.magnify').forEach(b=>b.onclick=()=>{
    const img=b.querySelector('img');
    if(!viewer.showModal){location.assign(img.src);return}
    big.src=img.src;big.alt=img.alt;
    q('#original').href=img.src;
    viewer.showModal();
  });
  q('#close-view').onclick=()=>viewer.close();
  viewer.onclick=e=>{if(e.target===viewer)viewer.close()};
  const seq=[['office','Office','RTO Pune selected in Sevapali'],['service','Service','Driving License service selected'],['date','Date','Appointment date selected on the calendar'],['slot','Time','Morning time slot selected'],['token','Token','Sample token for a driving licence appointment']];
  let page=0;
  all('.sequence button').forEach((b,n)=>b.onclick=()=>{
    page=(page+(n?1:seq.length-1))%seq.length;
    const [name,step,alt]=seq[page],image=q('#sample3 img');
    image.src=name+'.webp';image.alt=alt;
    image.closest('button').setAttribute('aria-label','Enlarge '+alt);
    q('.sequence output').textContent=(page+1)+' / 5 · '+step;
  });
  const copy=q('#copy'),email=q('.email a');
  let reset;
  copy.hidden=false;
  copy.onclick=async()=>{
    let copied=false;
    try{await navigator.clipboard.writeText(email.textContent);copied=true}catch{
      const sel=getSelection(),range=document.createRange();
      range.selectNodeContents(email);sel.removeAllRanges();sel.addRange(range);
      try{copied=document.execCommand('copy')}catch{}
      if(copied)sel.removeAllRanges();
    }
    copy.textContent=copied?'Copied ✓':'Email selected';
    q('#copied').textContent=copied?'Email address copied':'Use your device’s copy command.';
    clearTimeout(reset);reset=setTimeout(()=>{copy.textContent='Copy email';q('#copied').textContent=''},3000);
  };
  // Three passages from Contextline's small public test fixture. Keyword matching
  // runs only on this page. The full multilingual retrieval engine lives in the repo.
  const docs=[{"id":"hi:100:0","text":"Retrieval augmented generation retrieves relevant source passages before an answer is generated. Grounding an answer in retrieved context helps reduce unsupported claims."},{"id":"hi:101:0","text":"BM25 is a lexical retrieval algorithm that gives useful weight to uncommon query terms appearing in a document."},{"id":"hi:102:0","text":"Speech to text transcribes spoken audio into text before it is passed to a retrieval system."}];
  const locales=[
    ['hi-IN','Hindi','आवाज़ से टेक्स्ट कैसे बनता है?','BM25 क्या है?','RAG कैसे काम करता है?'],
    ['kn-IN','Kannada','ಧ್ವನಿಯನ್ನು ಪಠ್ಯಕ್ಕೆ ಹೇಗೆ ಬದಲಾಯಿಸಬಹುದು?','BM25 ಎಂದರೇನು?','RAG ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ?'],
    ['te-IN','Telugu','మాటలను వచనంగా ఎలా మార్చాలి?','BM25 అంటే ఏమిటి?','RAG ఎలా పని చేస్తుంది?']
  ];
  const matcher=[/speech|transcri|voice|audio|sound|बोल|ध्वनि|आवा|टेक्स्ट|ध्वनी|ಧ್ವನಿ|ಮಾತ|ಪಠ್ಯ|ಆಡಿಯೋ|మాట|వచన|ధ్వని|ఆడియో/iu,/bm\s*2\s*5|बी एम|బీఎం|ಬಿಎಂ|keyword|lexical|uncommon|rank/iu,/\brag\b|ground|generat|retrieval|hallucin|source|स्रोत|पुनर्प्राप्ति|आर ए जी|ಉತ್ತರ|ಮೂಲ|ఆధార|సమాధాన/iu];
  const labels=['Speech to text','BM25','Grounded answers'];
  const input=q('#words'),out=q('.evidence'),mic=q('#voice'),message=q('#mic-status');
  const api=window.SpeechRecognition||window.webkitSpeechRecognition;
  let lang=0;
  function search(){
    const idx=matcher.findIndex(re=>re.test(input.value.normalize('NFC')));
    const info=document.createElement('small'),passage=document.createElement('p');
    if(idx<0){
      info.textContent='No matching passage';
      passage.textContent='This sample covers speech to text, BM25 and grounded answers. Choose a question above.';
    }else{
      const record=docs[[2,1,0][idx]];
      info.textContent=labels[idx]+' · Source '+record.id;
      passage.textContent=record.text;
    }
    out.replaceChildren(info,passage);
  }
  function suggest(i){
    input.value=locales[lang][i+2];search();
  }
  const idle=api?'Voice input uses your browser’s speech service.':'Voice input is unavailable in this browser. Try a sample question.';
  const choose=idx=>{
    stop();lang=idx;
    all('.languages button').forEach((el,n)=>el.setAttribute('aria-pressed',String(idx===n)));
    input.lang=locales[idx][0];q('#query label span').textContent=locales[idx][1];
    message.textContent=idle;suggest(0)
  };
  all('.languages button').forEach((b,i)=>b.onclick=()=>choose(i));
  labels.forEach((label,i)=>{
    const button=document.createElement('button');button.type='button';button.textContent=label;
    button.onclick=()=>suggest(i);q('.queries').append(button)
  });
  q('#query').onsubmit=e=>{e.preventDefault();search()};
  q('.listen').insertAdjacentHTML('beforeend','<a class="method" href="https://github.com/Yashwanth-H-M/Contextline-Multilingual-Voice-RAG/blob/main/tests/fixtures/mini_msmarco_xi.jsonl">Keyword search over the project’s test passages ↗</a>');
  choose(0);
  if(api){
    mic.hidden=false;
    mic.onclick=()=>{
      if(rec){stop();return}
      try{
        const speech=new api();rec=speech;
        speech.lang=locales[lang][0];speech.interimResults=false;speech.continuous=false;
        const release=()=>{
          if(rec===speech)rec=null;
          mic.setAttribute('aria-label','Start voice search');mic.removeAttribute('data-active');
        };
        speech.onresult=e=>{if(rec===speech){input.value=e.results[0][0].transcript;search();message.textContent=idle}};
        speech.onerror=e=>{if(rec===speech)message.textContent=e.error==='not-allowed'?'Microphone unavailable. Type or choose a question.':'Couldn’t hear a question. Please try again or type.'};
        speech.onend=()=>{if(message.textContent.startsWith('Listening'))message.textContent=idle;release()};
        speech.start();mic.setAttribute('aria-label','Stop listening');mic.dataset.active='true';message.textContent='Listening in '+locales[lang][1]+'…';
      }catch{rec=null;message.textContent='Voice input unavailable. Type or choose a question.'}
    };
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  }
})();