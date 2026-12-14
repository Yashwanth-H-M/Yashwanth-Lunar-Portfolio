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
  const shrink=max(.61,min(mobile?.78:.92,h/(stops[0][1]*1.01)));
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
// Distances are measured from the top of each actual chapter, including on
// phones where the project list is taller than the screen. No scroll ownership.
function scrollPosition(){
  const from=[0,...marks],phases=[0,1,1.5,2,3];
  for(let i=0;i<from.length-1;i++){
    if(scrollY<=from[i+1])return mix(phases[i],phases[i+1],sat((scrollY-from[i])/max(1,from[i+1]-from[i])));
  }
  return 3;
}
function readingOrbit(w,h,t,progress,motion){
  const phone=w<=740&&h>w;
  const ratio=w/h;
  const s=motion?progress:(progress>=1.25&&progress<1.75?1.5:Math.round(progress));
  const drift=motion ? .007*sin(.119*(t-12.55)) : 0;
  const leave=ease(.0,.93,s),rise=ease(.08,1.11,s);
  const pass=ease(.90,2.1,s),pair=ease(1.96,3,s);
  // Key the radius in screen space. Solving the perspective projection for
  // distance keeps the near and distant legs of the dolly equally readable.
  const near=1.95/sqrt(1.77**2-1);
  const wide=phone?min(.15*ratio,.095):min(.15,.149*ratio);
  const radius=near*pow(wide/near,ease(0,3,s));
  const distance=sqrt(1+(1.95/radius)**2);
  const arc=phone?sin(Math.PI*pass):0;
  const mx=phone?(.76+.10*pass-.595*pair+.17*arc):(.895-.047*pass-(.258-.094*(1-ease(.82,1.34,ratio)))*pair);
  const rim=phone?(.60+.035*pass-(.25+2*wide)*pair+.175*arc):(.56+.058*pass+.022*pair);
  const orbit={
    far:(distance-1.77)/(10.75-1.77),
    weight:leave,x:mx,y:rim+radius,
    dx:drift,dy:drift*.65,
    bank:drift*.4+.084*leave-.176*pass-.112*pair,
    yaw:drift+.36*leave+.54*pass+.39*pair,
    crewFade:ease(.75,2.16,s)
  };
  if(s>.045){
    orbit.earth=c=>{
      // Earth stays on the far side of the Moon. The depth buffer makes the
      // limb rise out of the terrain on descent and set behind it on ascent.
      const er=phone?min(.143,ratio*(.147+.007*pass+.086*pair+.015*sin(Math.PI*pass))):
        min(.161+.021*pass+.084*pair,ratio*(.109+.013*pass+.054*pair));
      const ex=phone ? .756-.014*pass-.046*pair+.043*sin(Math.PI*pass):.866-.025*pass-.058*pair;
      const ey=phone?max(.173+.006*pass+.068*pair,78/h+er):.312+.044*pass+.064*pair;
      const px=mix(c.cx,w*ex,rise)+drift*.38*h;
      const py=mix(c.cy-.56*radius*h,ey*h,rise)-(phone ? .005 : .041)*h*sin(Math.PI*pass)+drift*.42*h;
      const depth=3.67*sqrt(1+(c.f/er)**2);
      return {p:c.at(px,py,c.dist-depth),rot:turn(-.49+.52*pass+.87*pair+(motion ? .012*t : 0),.03-.16*pair,-.26+.19*pass)};
    };
  }
  return orbit;
}
function orbit(w,h,t,page,motion=true,progress=scrollPosition()){
  if(!page)return readingOrbit(w,h,t,progress,motion);
  // The impact lifts the camera above the near rim. Keep the same planet
  // in frame as the crew works, then cross behind the near Moon on return.
  const phone=w/h<.93,ratio=w/h;
  const rise=ease(.91,3.39,t),flight=ease(4.62,9.74,t);
  const swing=ease(8.75,10.31,t),dive=ease(10.48,11.55,t);
  const settle=ease(11.35,12.55,t);
  const bank=ease(10.65,11.17,t)*(1-ease(11.43,12.55,t));
  const path=readingOrbit(w,h,t,flight*2.56,true);
  const far=mix(max(0,path.far),1,swing)*(1-dive);
  const radius=1.95/sqrt(pow(mix(1.77,10.75,far),2)-1);
  const firstRadius=1.95/sqrt(pow(mix(1.77,10.75,path.far),2)-1);
  const px=mix(path.x,phone?.42:.287,swing);
  const py=mix(path.y-firstRadius,phone?.535:.393,swing);
  const weight=mix(path.weight,1,swing)*(1-settle);
  const config={far,weight,
    x:mix(px,.49,dive),y:mix(py,.59,dive)+radius,
    yaw:(mix(path.yaw,.55,swing)+.17*bank)*(1-settle),
    bank:(mix(path.bank,-.175,swing)+.347*bank)*(1-settle),
    dx:path.dx*flight*(1-swing),dy:path.dy*flight*(1-swing)};
  if(t>.90&&t<12.35){
    config.earth=c=>{
      const crossing=ease(10.45,11.02,t);
      const returnRise=ease(10.98,11.61,t),out=ease(11.60,12.24,t);
      const angle=sin(Math.PI*flight);
      // Work in projected radii so the apparent change in size describes
      // a continuous approach on a widescreen monitor or a portrait phone.
      const er=phone?ratio*(.132+.042*flight-.016*angle):
        min(.097+.112*flight,.094*ratio+.041*flight);
      const depth=mix(3.67*sqrt(1+(c.f/er)**2),phone?47:22.8,swing)+returnRise*7;
      const ex=phone?.67+.091*flight+.058*angle:.735+.128*ease(4.49,5.88,t)+.022*angle-.056*flight;
      const ey=phone?max(.17+.027*flight,72/h+er):.172+.194*flight-.017*angle;
      const x=mix(ex,phone?.58:.718,swing),y=mix(ey,phone?.247:.421,swing);
      let u=mix(w*(phone?.79:.844),w*x,rise);
      const limb=c.cy-sqrt(max(0,(c.f*h)**2/(c.dist**2-1)-(u-c.cx)**2));
      let v=mix(limb+er*h*1.045,y*h,rise);
      u=mix(u,w*(.48+.104*returnRise),crossing)+w*out*.56;
      v=mix(v,h*(.951-.643*returnRise),crossing)-h*out*.67;
      return {p:c.at(u,v,c.dist-depth),rot:turn(-.86+.089*(t-1.51),.04-.1*flight,-.26+.095*returnRise)};
    };
  }
  return config;
}
