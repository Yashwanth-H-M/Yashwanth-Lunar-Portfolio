'use strict';
/* The stage remains one normal-flow document. Only the guided shot temporarily
   translates it. All agent jobs use the measured bounds of the live elements. */
const stage=document.querySelector('main');
const itinerary=[byId('work'),byId('activity'),byId('about'),byId('contact')];
const tasks=Array.from(document.querySelectorAll('[data-set]')).map((el,i)=>{
  const [a,b]=el.dataset.set.split(' ').map(Number);
  return {el,a,b,index:i,worker:i%6};
});
let stops,jobs,marks;
function survey(w,h){
  stage.style.transform='';
  stops=itinerary.map(e=>[e.offsetTop,e.offsetHeight]);
  marks=stops.map(([y])=>y);
  marks[3]=min(marks[3],max(marks[2]+1,document.documentElement.scrollHeight-h));
  if(!document.documentElement.classList.contains('tour')&&marks[3]>0){
    route=[0,...marks.map(top=>sat(top/marks[3]))];
  }
  jobs=Array.from({length:6},()=>[]);
  for(const job of tasks){
    const box=job.el.getBoundingClientRect();
    Object.assign(job,{x:box.left,y:box.top+scrollY,w:box.width,h:box.height});
    jobs[job.worker].push(job);
  }
}
function pageTour(w,h,t){
  const k=ease(4.85,5.87,t),exit=ease(9.27,10.23,t),back=ease(11.81,12.55,t);
  const mobile=w/h<.93;
  const shrink=max(.61,min(mobile? .78:.92,h/(stops[0][1]*1.01)));
  const scale=mix(1,shrink,k)*(1-.59*exit);
  const align=([y,n])=>y+n*.5-h/(2*scale);
  const [work,activity,about,footer]=stops.map(align);
  const drift=max(0,stops[0][1]-h/scale)*.42;
  let pos=mix(0,work+mix(-drift,drift,ease(5.67,6.68,t)),k);
  pos=mix(pos,activity,ease(6.35,7.18,t));
  pos=mix(pos,about,ease(7.35,8.31,t));
  pos=mix(pos,footer,ease(8.32,9.13,t));
  let sy=-pos*scale-h*exit*.40;
  let zoom=scale;
  if(t>=10.52){
    sy=h*(1-back)*.04;
    zoom=mix(1.06,1,back);
  }
  stage.style.transform='translateY('+sy+'px) scale('+zoom+')';
  stage.style.opacity=1-exit+back;
  stage.style.visibility=exit===1&&back===0?'hidden':'';
  for(const {el,a,b} of tasks){
    const progress=ease(a,b,t);
    el.style.clipPath=progress===1?'':'inset(-12% '+(100.1*(1-progress))+'% -14% -2%)';
    el.style.opacity=progress===0?0:1;
  }
  return {sy,scale:zoom,phase:k+.5*ease(6.35,7.18,t)+.5*ease(7.35,8.31,t)+ease(8.32,9.13,t),exit,back};
}
function clearTour(){
  stage.style.transform='';stage.style.opacity='';stage.style.visibility='';
  for(const {el} of tasks){el.style.clipPath='';el.style.opacity=''}
}
function crewTask(c,g,t,idle){
  if(!c.page||t>=9.84)return idle;
  const {scale,sy}=c.page;
  const point=(job,x)=>[(1-scale)*c.w*.5+(job.x+job.w*x)*scale,sy+(job.y+job.h*.48)*scale];
  let p=[c.target[0]+(g-3)*.04*c.h,c.target[1]-.115*c.h];
  for(const job of jobs[g]){
    const u=ease(job.a,job.b,t);
    const dst=point(job,u);
    const move=ease(job.a-.33,job.a,t);
    const q=lerp(p,dst,move);
    q[1]-=sin(move*Math.PI)*c.h*.084;
    p=q;
  }
  let world=c.at(p[0],p[1],.92);
  return lerp(idle,world,ease(4.86+.042*g,5.28+.04*g,t)*(1-ease(9.24,9.78,t)));
}
// Map native document travel to one camera path. A section boundary changes
// the active navigation link, never the camera speed or direction.
function scrollPosition(){
  return 3*sat(scrollY/max(1,marks[3]));
}
function readingOrbit(w,h,t,progress,motion,film=false){
  const phone=w<=740&&h>w, ratio=w/h;
  const extent=max(1,marks[3]);
  let u=sat(progress/3);
  if(!motion&&!film){
    const y=u*extent+.35*h;
    const i=marks.findLastIndex(top=>top<=y);
    u=i<0?0:sat(marks[i]/extent);
  }
  const drift=motion&&!film? .0028*sin(.105*t)*ease(5.55,9,t):0;
  const travel=.45*u+.55*smooth(u);
  const departure=ease(0,route[1],u);
  const radius0=1.95/sqrt(1.77**2-1);
  const radius=radius0*pow((phone?ratio*1.29:.96)/radius0,travel);
  const dist=sqrt(1+(1.95/radius)**2);
  // The foreground limb clears the text through the middle of the page,
  // then frames the same Earth at Contact. The Moon keeps receding throughout.
  const rim=phone? .60+.146*sin(Math.PI*u)-.344*pow(u,3.7):
    .55+.203*sin(Math.PI*u)-.052*u*u;
  const path={
    far:(dist-1.77)/(10.75-1.77),
    weight:departure,x:phone? .84+.22*travel:.904+.124*travel,y:rim+radius,
    dx:drift,dy:drift*.65,bank:drift*.28-.135*travel,
    yaw:drift+.86*travel,crewFade:ease(.08,.43,u)
  };
  if(film||u>0){
    path.earth=c=>{
      // Grow the visible radius continuously. Solve for actual perspective
      // depth so the Moon can still occult Earth in either scroll direction.
      const approach=pow(u,1.55);
      const er=phone?min(.145,ratio*(.081+.072*u+.107*u*u*u)):
        min(.085+.181*approach,ratio*(.064+.112*approach));
      const ex=phone? .821-.151*travel:.924-.154*travel;
      const ey=phone?max(.091,68/h)+er:.285+.095*u*u;
      const reveal=film?ease(.65,3.26,t):departure;
      const px=w*mix(phone? .812:.84,ex,departure)+drift*.26*h;
      // The impact kick changes the viewing distance, including before liftoff.
      const limb=c.cy-sqrt(max(0,(c.f*h)**2/(c.dist*c.dist-1)-(px-c.cx)**2));
      const targetY=film?mix(phone?max(.19,70/h+er):.18,ey,departure):ey;
      const py=mix(limb+1.09*er*h,targetY*h,reveal)+drift*.3*h;
      const depth=3.67*sqrt(1+(c.f/er)**2);
      return {p:c.at(px,py,c.dist-depth),
        rot:turn(-.52+1.42*travel+(motion? .009*t:0),.03-.16*travel,-.26+.19*travel)};
    };
  }
  return path;
}

let route=[0,.25,.52,.76,1];
// The tour visits the same physical camera positions as ordinary scrolling.
// Cubic tangents carry velocity through each section instead of stopping there.
function filmProgress(time){
  const key=[4.35,5.96,7.18,8.24,9.19];
  if(time<=key[0])return 0;
  if(time>=key[4])return 1;
  const i=key.findIndex(at=>at>time)-1,d=key[i+1]-key[i];
  function tangent(k){
    if(!k||k===4)return 0;
    const a=(route[k]-route[k-1])/(key[k]-key[k-1]);
    const b=(route[k+1]-route[k])/(key[k+1]-key[k]);
    return 2*a*b/max(.00001,a+b);
  }
  const x=(time-key[i])/d;
  return mix(route[i],route[i+1],smooth(x))+x*(1-x)*d*((1-x)*tangent(i)-x*tangent(i+1));
}
function orbit(w,h,t,page,motion=true,progress=scrollPosition()){
  if(!page)return readingOrbit(w,h,t,progress,motion);
  const phone=w/h<.93,swing=ease(9.21,10.37,t),dive=ease(10.48,11.55,t);
  const settle=ease(11.35,12.55,t);
  const bank=ease(10.65,11.17,t)*(1-ease(11.43,12.55,t));
  const path=readingOrbit(w,h,t,filmProgress(t)*3,true,true);
  const radiusAt=distance=>1.95/sqrt(distance**2-1);
  const firstRadius=radiusAt(mix(1.77,10.75,path.far));
  const radius=mix(mix(firstRadius,radiusAt(10.75),swing),radiusAt(1.77),dive);
  const far=(sqrt(1+(1.95/radius)**2)-1.77)/(10.75-1.77);
  const px=mix(path.x,phone? .42:.287,swing);
  const py=mix(path.y-firstRadius,phone? .535:.393,swing);
  const weight=mix(path.weight,1,swing)*(1-settle);
  const config={far,weight,
    x:mix(px,.49,dive),y:mix(py,.59,dive)+radius,
    yaw:(mix(path.yaw,.55,swing)+.17*bank)*(1-settle),
    bank:(mix(path.bank,-.175,swing)+.347*bank)*(1-settle),dx:0,dy:0};
  if(t>.64&&t<12.35){
    config.earth=c=>{
      const source=path.earth(c);
      if(t<=9.21)return source;
      const crossing=ease(10.45,11.02,t);
      const returnRise=ease(10.98,11.61,t),out=ease(11.60,12.24,t);
      const [x,y]=c.p(source.p);
      const depth=mix(c.dist-source.p[2],phone?47:22.8,swing)+returnRise*7;
      const u=mix(mix(x,w*(phone? .58:.718),swing),w*(.48+.104*returnRise),crossing)+w*out*.56;
      const v=mix(mix(y,h*(phone? .247:.421),swing),h*(.951-.643*returnRise),crossing)-h*out*.67;
      return {p:c.at(u,v,c.dist-depth),rot:source.rot};
    };
  }
  return config;
}
function openingOrbit(w,h,t){
  // A shorter arc from the impact to the name. The moon occludes Earth
  // at the end, leaving the full flight available on explicit replay.
  const hold=orbit(w,h,min(t,4.35),{},true,0);
  const settle=ease(4.02,5.53,t);
  const original=hold.earth;
  if(original)hold.earth=c=>{
    const e=original(c);
    const [x,y]=c.p(e.p);
    const dx=mix(x,w*.91,settle);
    const rim=c.cy-sqrt(max(0,(c.f*h)**2/(c.dist**2-1)-(dx-c.cx)**2));
    e.p=c.at(dx,mix(y,rim+h*.18,settle),e.p[2]);
    return e;
  };
  return hold;
}
