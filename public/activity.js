/* Paint the last verified year first. Every visit rechecks the public
   calendar through the same-origin preview server, without credentials. */
'use strict';
(()=>{
  const by=id=>document.getElementById(id);
  const graph=by('year-grid');
  if(!graph)return;
  const compact=matchMedia('(max-width: 619px)');
  let selected,shown;
  function show(source){
    const signature=JSON.stringify(source);
    if(signature===shown)return;
    const {first,counts,levels}=source;
    const from=Date.parse(first+'T00:00:00Z'),day=86400000,last=counts.length-1;
    const date=i=>new Date(from+i*day);
    const label=i=>date(i).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
    const offset=date(0).getUTCDay(),weeks=Math.ceil((offset+counts.length)/7);
    const active=counts.flatMap((n,i)=>n?[i]:[]);
    const peak=counts.indexOf(Math.max(...counts));
    const total=counts.reduce((a,b)=>a+b,0);
    const fmt=new Intl.NumberFormat('en-US');
    const unit=n=>fmt.format(n)+(n===1?' contribution':' contributions');
    const index=(selected-from)/day;
    let current=index>=0&&index<=last?index:peak,cells=[];
    by('gh-total').textContent=fmt.format(total);
    by('gh-noun').textContent=total===1?'contribution':'contributions';
    by('gh-range').textContent=label(0)+' – '+label(last);
    by('gh-days').textContent=fmt.format(active.length)+(active.length===1?' active day':' active days');
    graph.setAttribute('aria-valuemax',last);
    function choose(i){
      i=Math.max(0,Math.min(last,i));
      cells[current]?.classList.remove('chosen');
      cells[i].classList.add('chosen');current=i;selected=from+i*day;
      const text=label(i)+' · '+unit(counts[i]);
      graph.setAttribute('aria-valuenow',i);
      graph.setAttribute('aria-valuetext',text);
      by('gh-detail').textContent=text;
      by('gh-previous').disabled=!active.length||current<=active[0];
      by('gh-next').disabled=!active.length||current>=active.at(-1);
    }
    function draw(){
      graph.replaceChildren();cells=[];
      const split=Math.floor(weeks/2);
      const bands=compact.matches?[[0,split],[split,weeks]]:[[0,weeks]];
      for(const [start,end] of bands){
        const row=document.createElement('div');
        row.className='weeks';row.setAttribute('aria-hidden','true');
        row.style.setProperty('--weeks',end-start);
        const months=document.createElement('div'),days=document.createElement('div');
        months.className='months';days.className='squares';
        row.append(months,days);
        let previous=-6;
        for(let i=Math.max(0,start*7-offset);i<Math.min(counts.length,end*7-offset);i++){
          const week=Math.floor((offset+i)/7)-start,dt=date(i);
          const partial=!days.childElementCount&&dt.getUTCDate()<=18;
          if(dt.getUTCDate()===1||partial){
            // Keep abbreviated months three columns apart. A short month
            // at the edge of the first band can continue on the second.
            const col=Math.max(previous+3,Math.min(week,end-start-3));
            if(col<=end-start-3&&(end===weeks||week<=end-start-3)){
              const m=document.createElement('span');
              m.style.gridColumn=(col+1)+' / span 3';
              m.textContent=dt.toLocaleDateString('en-US',{month:'short',timeZone:'UTC'});
              months.append(m);previous=col;
            }
          }
          const cell=document.createElement('span');
          cell.className='day';cell.dataset.day=i;cell.dataset.level=levels[i];
          cell.style.gridArea=(dt.getUTCDay()+1)+' / '+(week+1);
          days.append(cell);cells.push(cell);
        }
        // One point per active week, using its busiest day. Leave longer
        // gaps blank so quiet periods remain visible.
        const svg='http://www.w3.org/2000/svg';
        const traces=document.createElementNS(svg,'svg');
        traces.setAttribute('viewBox','0 0 '+(end-start)+' 7');
        traces.setAttribute('preserveAspectRatio','none');
        traces.classList.add('traces');
        const path=document.createElementNS(svg,'path');
        let lastWeek=-99,d='';
        for(let x=start;x<end;x++){
          const bucket=active.filter(i=>Math.floor((offset+i)/7)===x);
          if(!bucket.length)continue;
          const i=bucket.reduce((a,b)=>counts[b]>counts[a]?b:a);
          d+=(x-lastWeek<=3?'L':'M')+(x-start+.5)+' '+(date(i).getUTCDay()+.5)+' ';
          lastWeek=x;
        }
        path.setAttribute('d',d);path.setAttribute('fill','none');
        path.setAttribute('stroke','#f6be8869');path.setAttribute('stroke-width','.058');
        traces.append(path);days.append(traces);
        graph.append(row);
      }
      choose(current);
    }
    const step=dir=>{const target=dir>0?active.find(i=>i>current):active.slice().reverse().find(i=>i<current);
      if(target!==undefined)choose(target)};
    by('gh-previous').onclick=()=>step(-1);
    by('gh-next').onclick=()=>step(1);
    function inspect(e){
      const cell=e.target.closest('[data-day]');
      if(cell&&Number(cell.dataset.day)!==current)choose(Number(cell.dataset.day));
    }
    graph.onpointermove=e=>{if(e.pointerType==='mouse')inspect(e)};
    graph.onclick=inspect;
    graph.onkeydown=e=>{
      const jumps={ArrowLeft:-7,ArrowRight:7,ArrowUp:-1,ArrowDown:1,Home:-last,End:last};
      if(e.key==='PageUp'||e.key==='PageDown')step(e.key==='PageUp'?-1:1);
      else if(Object.hasOwn(jumps,e.key))choose(current+jumps[e.key]);
      else return;
      e.preventDefault();
    };
    compact.onchange=draw;
    draw();
    by('gh-static').hidden=true;
    by('gh-live').hidden=false;
    shown=signature;
  }
  const panel=by('gh-live');
  // A returning public visitor can recover the most recent successful
  // response even if GitHub is temporarily unavailable.
  const storageKey='yhm-public-calendar-v1';
  const valid=value=>value?.counts?.length>=364&&value.counts.length<=372&&
    Array.isArray(value.counts)&&value.counts.every(n=>Number.isSafeInteger(n)&&n>=0)&&
    /^[0-4]+$/.test(value.levels)&&value.counts.length===value.levels.length&&
    Number.isFinite(Date.parse(value.first+'T00:00:00Z'));
  const through=value=>valid(value)?Date.parse(value.first+'T00:00:00Z')+86400000*value.counts.length:0;
  if(location.protocol==='https:'){
    try{
      const saved=JSON.parse(localStorage.getItem(storageKey));
      if(valid(saved)&&through(saved)>=through(window.githubCalendar))window.githubCalendar=saved;
    }catch{}
  }
  if(valid(window.githubCalendar))show(window.githubCalendar);
  const interval=15*60*1000;
  let timer,busy=false,checked=0;
  async function check(){
    if(busy)return;
    busy=true;
    clearTimeout(timer);
    panel.dataset.sync='checking';
    const call=new AbortController(),deadline=setTimeout(()=>call.abort(),12500);
    try{
      const response=await fetch('/api/github-activity',{cache:'no-store',signal:call.signal});
      if(!response.ok)throw Error('Calendar unavailable');
      const fresh=await response.json();
      if(!valid(fresh)||through(fresh)<through(window.githubCalendar))throw Error('Incomplete calendar');
      if(location.protocol==='https:'){try{localStorage.setItem(storageKey,JSON.stringify(fresh))}catch{}}
      show(fresh);
      window.githubCalendar=fresh;
      panel.dataset.sync='current';
      by('gh-status').textContent='';
    }catch{
      panel.dataset.sync='saved';
      by('gh-status').textContent=shown?'Showing the saved calendar.':'';
    }finally{
      clearTimeout(deadline);busy=false;checked=Date.now();
      if(!document.hidden)timer=setTimeout(check,interval);
    }
  }
  function resume(){
    clearTimeout(timer);
    if(document.hidden||busy)return;
    const remaining=checked+interval-Date.now();
    if(remaining<=0)check();else timer=setTimeout(check,remaining);
  }
  document.addEventListener('visibilitychange',resume);
  addEventListener('pageshow',event=>{if(event.persisted)check()});
  if(location.protocol.startsWith('http'))check();
})();
