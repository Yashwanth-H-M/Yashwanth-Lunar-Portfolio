'use strict';
(()=>{
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  const html=document.documentElement,main=document.querySelector('main');
  const opt=new URLSearchParams(location.search);
  const short=opt.has('shot'),end=short?5.55:12.55;
  let draw,ready=false,w,h,r,active=false,raf=0,epoch=0,last=-1,manual=opt.has('frame');
  let pending=false,restTime=end,paused=0;
  let progress=0,previous=0;
  const links=Array.from(document.querySelectorAll('nav a'));
  let marked=-2;
  function markChapter(){
    const seen=itinerary.findLastIndex(section=>section.getBoundingClientRect().top<=innerHeight*.39);
    if(seen===marked)return;
    marked=seen;
    links.forEach((link,i)=>{
      if(i===seen)link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  markChapter();
  function size(){
    w=innerWidth;h=innerHeight;r=min(devicePixelRatio,2,1920/max(w,h));
    for(const canvas of document.querySelectorAll('canvas')){
      canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);
    }
    for(const g of [starCtx,ctx])g.setTransform(r,0,0,r,0,0);
    survey(w,h);measure();progress=scrollPosition();if(!active)markChapter();
  }
  function render(time){
    const page=active&&!short?pageTour(w,h,time):null;
    const pose=orbit(w,h,time,page,!preference.matches,active?0:progress);
    const c=view(w,h,time,pose);
    c.page=page;c.crewFade=pose.crewFade||0;
    document.querySelector('.cosmos').style.opacity=c.fade;
    stars(c);draw(c);motion(c,active);
    if(active&&!manual)score(time);
    if(manual)window.frameTime=time;
    if(active&&time>=5.05&&!short){
      document.body.dataset.shot=time<6.75?'work':time<7.75?'activity':time<8.65?'about':time<9.55?'contact':time<10.84?'wide':time<11.83?'earthrise':'return';
    }
  }
  function clear(){
    active=false;html.classList.remove('loading','tour');
    main.inert=false;clearTour();document.body.dataset.shot='home';
    for(const e of [...letters,document.querySelector('.mission'),document.querySelector('.cta')]){
      e.style.opacity='';e.style.transform='';e.style.color='';
    }
    document.querySelector('.cosmos').style.opacity=1;
  }
  function fail(err){
    cancelAnimationFrame(raf);ready=false;clear();
    document.body.classList.add('fallback');byId('replay').hidden=true;byId('sound').hidden=true;
    console.warn('Using static portfolio',err);
  }
  function tick(now){
    if(!ready||manual||document.hidden)return;
    try{
      const elapsed=max(0,(now-epoch)/1000);
      if(active&&elapsed>=end)finish();
      else{
        // Follow native scrolling at display rate. Only the distant camera
        // has inertia. The document, thumb and keyboard stay browser-driven.
        const target=active?0:scrollPosition();
        const delta=target-progress;
        const dt=min(70,max(0,now-previous));
        previous=now;
        const moving=abs(delta)>.0001;
        progress=moving?progress+delta*(1-exp(-dt/78)):target;
        if(active||moving||now-last>65){
          restTime=active?elapsed:end+elapsed;
          render(restTime);
          last=now;
        }
      }
      if(active||!preference.matches)raf=requestAnimationFrame(tick);
    }catch(e){fail(e)}
  }
  function finish(){
    const focus=active&&document.activeElement===byId('skip');
    clear();survey(w,h);epoch=previous=performance.now();restTime=end;progress=scrollPosition();
    markChapter();if(ready)render(end);
    if(focus)document.querySelector('.cta').focus({preventScroll:true});
  }
  function play(){
    if(!ready)return;
    cancelAnimationFrame(raf);scrollTo(0,0);clearTour();
    html.classList.remove('loading');html.classList.add('tour');active=true;main.inert=true;
    survey(w,h);measure();
    document.body.dataset.shot='impact';progress=0;render(0);epoch=previous=performance.now();
    if(!manual)raf=requestAnimationFrame(tick);
  }
  byId('skip').onclick=finish;
  byId('replay').onclick=()=>{manual=false;play();byId('skip').focus({preventScroll:true})};
  document.querySelector('.bypass').addEventListener('click',()=>{if(active)finish()});
  addEventListener('keydown',e=>{if((active||html.classList.contains('loading'))&&e.key==='Escape')finish()});
  addEventListener('hashchange',()=>{if(active)finish()});
  addEventListener('resize',()=>{
    if(!ready)return;
    size();
    if(!active)render(restTime);
  });
  addEventListener('scroll',()=>{
    if(!active)markChapter();
    if(ready&&preference.matches&&!active&&!pending){
      pending=true;requestAnimationFrame(()=>{pending=false;if(ready&&!active){progress=scrollPosition();render(end)}});
    }
  },{passive:true});
  document.addEventListener('visibilitychange',()=>{
    if(!ready||manual)return;
    if(document.hidden){paused=performance.now();cancelAnimationFrame(raf)}
    else{if(paused)epoch+=performance.now()-paused;paused=0;previous=performance.now();raf=requestAnimationFrame(tick)}
  });
  preference.onchange=()=>{if(!ready)return;cancelAnimationFrame(raf);finish();if(!preference.matches)raf=requestAnimationFrame(tick)};
  byId('planets').addEventListener('detailready',()=>{
    if(ready&&!active&&preference.matches)render(restTime);
  });
  byId('planets').addEventListener('webglcontextlost',()=>fail('context lost'));
  size();
  const watchdog=setTimeout(()=>{if(!ready)fail('Texture timeout')},14000);
  if(typeof makeOrrery!=='function'){clearTimeout(watchdog);fail('WebGL renderer unavailable');return}
  makeOrrery(byId('planets')).then(paint=>{
    clearTimeout(watchdog);
    if(document.body.classList.contains('fallback'))return;
    draw=paint;ready=true;document.body.classList.add('rendered');size();
    if(manual){
      window.reviewFrame=time=>{if(time>=end)clear();else if(!active)play();render(time)};
      window.reviewFrame(Number(opt.get('frame'))||0);
    }else if(preference.matches||location.hash||scrollY||!html.classList.contains('loading')){
      finish();if(!preference.matches)raf=requestAnimationFrame(tick);
    }else play();
    window.previewReady=true;
  }).catch(e=>{clearTimeout(watchdog);fail(e)});
})();
