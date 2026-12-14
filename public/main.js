'use strict';
(()=>{
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  const html=document.documentElement,main=document.querySelector('main');
  const opt=new URLSearchParams(location.search);
  let short=opt.has('shot')||(!opt.has('frame')&&!opt.has('tour')),end=short?5.55:12.55;
  let seen=false;
  function remember(){
    if(seen||manual)return;
    seen=true;
    try{localStorage.setItem('lunar-visited','yes')}catch{}
  }
  let draw,ready=false,w,h,r,active=false,raf=0,epoch=0,last=-1,manual=opt.has('frame');
  let pending=false,restTime=end,paused=0;
  let progress=0,tracking=0,previous=0;
  // Only rotate the surface under the pointer. Native scrolling and links
  // keep their normal behaviour, including vertical touch gestures.
  const contact=byId('contact'),turns=byId('turns');
  const worlds={earth:{angle:0,v:0},moon:{angle:0,v:0}};
  let grab=null,discs=null,dirty=false;
  function rotate(c){
    const weight=ease(2.14,2.86,progress);
    if(!weight||!c.earth){discs=null;return}
    const [x,y]=c.p(c.earth.p);
    const depth=c.dist-c.earth.p[2];
    discs={
      moon:[c.cx,c.cy,h*c.f/sqrt(c.dist**2-1)],
      earth:[x,y,h*c.f*3.67/sqrt(depth*depth-3.67**2)]
    };
    const spin=worlds.earth.angle*weight;
    if(spin){
      const rot=c.earth.rot;
      const a=cos(spin),b=sin(spin);
      for(let i=0;i<3;i++){
        const e=rot[i],z=rot[i+6];
        rot[i]=e*a-z*b;rot[i+6]=z*a+e*b;
      }
    }
  }
  function surface(e){
    if(!discs||active||manual||!ready||progress<2.45||e.target.closest('button,a,summary,details,input,h2,p,.invitation,.fineprint'))return;
    for(const key of ['moon','earth']){
      const [x,y,r]=discs[key];
      if((e.clientX-x)**2+(e.clientY-y)**2<r*r)return key;
    }
  }
  function refreshRotation(){
    dirty=true;
    if(ready&&!active&&preference.matches)render(restTime);
  }
  function nudge(key,dir=1){
    if(!ready||active)return;
    const world=worlds[key];
    if(preference.matches){world.angle+=dir*.28;world.v=0}
    else world.v=dir*(key==='earth'?1.85:1.12);
    refreshRotation();
  }
  turns.querySelectorAll('button').forEach(button=>{
    button.addEventListener('click',()=>nudge(button.dataset.spin));
    button.addEventListener('keydown',e=>{
      if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
      e.preventDefault();nudge(button.dataset.spin,e.key==='ArrowLeft'?-1:1);
    });
  });
  function release(){
    if(grab&&contact.hasPointerCapture(grab.id))contact.releasePointerCapture(grab.id);
    grab=null;contact.classList.remove('turning','over-world');
  }
  contact.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||grab)return;
    const key=surface(e);if(!key)return;
    grab={key,id:e.pointerId,x:e.clientX,y:e.clientY,then:e.timeStamp,moved:false,v:0};
    worlds[key].v=0;
    contact.classList.add('turning');
    contact.setPointerCapture(e.pointerId);
  });
  contact.addEventListener('pointermove',e=>{
    if(!grab){if(e.pointerType==='mouse')contact.classList.toggle('over-world',!!surface(e));return}
    if(grab.id!==e.pointerId)return;
    const dx=e.clientX-grab.x;
    if(!grab.moved&&abs(dx)<4)return;
    if(!discs){release();return}
    grab.moved=true;
    const change=dx/max(60,discs[grab.key][2]*.92);
    const dt=max(10,e.timeStamp-grab.then);
    worlds[grab.key].angle+=change;
    grab.v=mix(grab.v,max(-2.2,min(2.2,1000*change/dt)),.54);
    grab.x=e.clientX;grab.then=e.timeStamp;
    refreshRotation();
  });
  contact.addEventListener('pointerup',e=>{
    if(!grab||grab.id!==e.pointerId)return;
    if(!grab.moved&&abs(e.clientY-grab.y)<9)nudge(grab.key);
    else if(grab.moved&&!preference.matches&&e.timeStamp-grab.then<95)worlds[grab.key].v=grab.v;
    release();
  });
  contact.addEventListener('pointercancel',release);
  contact.addEventListener('lostpointercapture',release);
  contact.addEventListener('pointerleave',()=>{if(!grab)contact.classList.remove('over-world')});
  function inertia(dt){
    let busy=dirty;dirty=false;
    for(const world of Object.values(worlds)){
      if(preference.matches||progress<2.12||active){world.v=0;world.angle=progress<2.12||active?0:world.angle}
      if(abs(world.v)<.001){world.v=0;continue}
      const decay=exp(-dt/480);
      world.angle+=world.v*.48*(1-decay);
      world.v*=decay;busy=true;
    }
    return busy;
  }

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
    survey(w,h);measure();tracking=progress=scrollPosition();if(!active)markChapter();
  }
  function render(time){
    const page=active&&!short?pageTour(w,h,time):null;
    const pose=active&&short?openingOrbit(w,h,time):orbit(w,h,time,page,!preference.matches,active?0:progress);
    if(!active)pose.yaw+=worlds.moon.angle*ease(2.14,2.86,progress);
    const c=view(w,h,time,pose);
    c.browsing=!active;
    if(!active)rotate(c);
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
    active=false;html.classList.remove('tour');
    main.inert=false;clearTour();document.body.dataset.shot='home';
    for(const e of [...letters,document.querySelector('.mission'),document.querySelector('.hero-actions')]){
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
      const cutTime=active&&short?elapsed*(5.55/4.72):elapsed;
      if(active&&cutTime>=end)finish();
      else{
        // Follow native scrolling at display rate. Only the distant camera
        // has inertia. The document, thumb and keyboard stay browser-driven.
        const target=active?0:scrollPosition();
        const delta=max(abs(target-tracking),abs(target-progress));
        const dt=min(70,max(0,now-previous));
        previous=now;
        // Two low-pass stages smooth the discrete impulses of a wheel.
        // Only the camera is damped. The page tracks the user's input directly.
        const moving=delta>.000035,alpha=1-exp(-dt/48);
        tracking=moving?mix(tracking,target,alpha):target;
        progress=moving?mix(progress,tracking,alpha):target;
        const spinning=inertia(dt);
        if(active||moving||spinning||now-last>42){
          restTime=active?cutTime:end+elapsed;
          render(restTime);
          last=now;
        }
      }
      if(active||!preference.matches)raf=requestAnimationFrame(tick);
    }catch(e){fail(e)}
  }
  function finish(){
    remember();
    const focus=active&&document.activeElement===byId('skip');
    clear();survey(w,h);epoch=previous=performance.now();restTime=end;tracking=progress=scrollPosition();
    markChapter();if(ready)render(end);
    if(focus)document.querySelector('.cta').focus({preventScroll:true});
  }
  function play(compact=short){
    if(!ready)return;
    short=compact;end=short?5.55:12.55;remember();
    cancelAnimationFrame(raf);scrollTo(0,0);clearTour();
    html.classList.add('tour');active=true;main.inert=true;
    survey(w,h);measure();
    release();document.body.dataset.shot='impact';tracking=progress=0;render(0);epoch=previous=performance.now();
    if(!manual)raf=requestAnimationFrame(tick);
  }
  byId('skip').onclick=finish;
  const replay=compact=>{manual=false;play(compact);byId('skip').focus({preventScroll:true})};
  byId('replay').onclick=()=>replay(true);
  byId('film').onclick=()=>replay(false);
  // A scroll gesture during a film returns control to the reader immediately.
  for(const name of ['wheel','touchmove'])addEventListener(name,()=>{if(active&&!manual)finish()},{passive:true});
  document.querySelector('.bypass').addEventListener('click',()=>{if(active)finish()});
  addEventListener('keydown',e=>{if(active&&e.key==='Escape')finish()});
  addEventListener('hashchange',()=>{if(active)finish()});
  addEventListener('resize',()=>{
    if(!ready)return;
    size();
    if(!active)render(restTime);
  });
  addEventListener('scroll',()=>{
    if(!active)markChapter();
    if(ready&&preference.matches&&!active&&!pending){
      pending=true;requestAnimationFrame(()=>{pending=false;if(ready&&!active){tracking=progress=scrollPosition();render(end)}});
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
  if('ResizeObserver' in window){
    const resize=new ResizeObserver(()=>{
      if(!ready||active)return;
      survey(w,h);markChapter();if(preference.matches)render(end);
    });
    for(const chapter of itinerary)resize.observe(chapter);
  }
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
    }else if(preference.matches||location.hash||scrollY||window.reading||performance.now()>8200){
      finish();if(!preference.matches)raf=requestAnimationFrame(tick);
    }else play();
    window.previewReady=true;
  }).catch(e=>{clearTimeout(watchdog);fail(e)});
})();
