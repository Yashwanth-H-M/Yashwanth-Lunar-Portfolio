'use strict';
const TAU=2*Math.PI,{sin,cos,exp,sqrt,pow,abs,min,max}=Math;
const sat=v=>min(1,max(0,v)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t),ease=(a,b,t)=>smooth(sat((t-a)/(b-a)));
const plus=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,t)=>a.map(x=>x*t),lerp=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
function turn(y=0,x=0,z=0) {
  const a=cos(y),b=sin(y),c=cos(x),d=sin(x),e=cos(z),g=sin(z);
  return [e*a-g*d*b,g*a+e*d*b,-c*b,-g*c,e*c,d,e*b+g*d*a,g*b-e*d*a,c*a];
}
function mat(m,v){return [0,1,2].map(i=>m[i]*v[0]+m[i+3]*v[1]+m[i+6]*v[2])}
let seed=459268;
const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const byId=id=>document.getElementById(id);
const impact=1.54;
function view(w,h,time,orbit) {
  const narrow=w/h<.93,age=time-impact;
  const fly=ease(.0,1.94,time), recoil=age<0?0:exp(-age*8.6);
  const s=ease(2.18,4.4,time);
  const far=orbit?.far||0;
  const dist=mix(1.54+.145*s+.085*fly+.058*recoil,10.75,far);
  const f=1.95;
  const spin=turn(.075*(fly-1)+.037*(s-1)+(orbit?.yaw||0),.014*sin(fly*3.142),.03*(s-1)+.03*recoil*cos(58*age)+(orbit?.bank||0));
  const hit=mat(spin,[-.21,.53,.8213]);
  let x=mix(.58,narrow?.71:.755,s)*w+recoil*h*.046*sin(age*91+.48);
  let y=(.682+.124*s+.063*(1-fly))*h+recoil*h*.05*cos(age*74);
  const z=f*h/(dist-hit[2]);
  let cx=x-hit[0]*z,cy=y+hit[1]*z;
  if(orbit){
    cx=mix(cx,w*orbit.x,orbit.weight)+orbit.dx*h;
    cy=mix(cy,h*orbit.y,orbit.weight)+orbit.dy*h;
  }
  const c={w,h,time,age,cx,cy,dist,hit,f,spin,narrow,heat:pow(sat(time/impact),6)};
  c.p=([X,Y,Z])=>[cx+X*f*h/(dist-Z),cy-Y*f*h/(dist-Z),f*h/(dist-Z)];
  c.at=(X,Y,Z)=>[(X-cx)*(dist-Z)/(f*h),(cy-Y)*(dist-Z)/(f*h),Z];
  c.target=c.p(hit);
  c.fade=ease(.0,.42,time);
  if(time<impact) {
    // A very close pass at the upper left, then the angular speed accelerates.
    const q=sat((time-.27)/(impact-.27)), travel=pow(q,1.44);
    const depth=mix(dist-.195,hit[2],pow(q,1.48));
    const enter=1-ease(.28,.93,time);
    const X=mix(-.23*w,x,q*.84+travel*.16)-h*.91*enter,Y=mix(-.08*h,y,(narrow?.56:.79)*q+(narrow?.44:.21)*q*q)-.31*h*enter;
    const a=(narrow?.041:.057)*(1-.72*ease(.934,1,q));
    c.rock={p:c.at(X,Y,depth),rot:turn(1.1+q*2.27,q*.76,-.24-q*.75),size:[a*1.32,a*.84,a*.97]};
  }
  if(orbit?.earth)c.earth=orbit.earth(c);
  return c;
}
const specks=Array.from({length:1480},()=>[random(),random(),random(),random(),random()]);
const starCtx=byId('stars').getContext('2d'),ctx=byId('dust').getContext('2d');
function ellipse(g,x,y,r,color) {
  g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
}
function glow(g,x,y,r,alpha,colour='245,177,94',squash=1) {
  if(alpha<.004||r<=0)return;
  g.save(); g.translate(x,y); g.scale(1,squash);
  const grad=g.createRadialGradient(0,0,0,0,0,r);
  for(const [k,val] of [[0,1],[.08,.58],[.33,.17],[1,0]])grad.addColorStop(k,'rgba('+colour+','+sat(alpha*val)+')');
  g.fillStyle=grad;g.fillRect(-r,-r,2*r,2*r);g.restore();
}
function stars(c){
  const {w,h,time,cx,cy}=c, g=starCtx;
  g.clearRect(0,0,w,h);
  g.fillStyle='#cadbf9';
  for(const [u,v,m,b,t] of specks){
    const x=((u*1.24-.12)*w+(cx-.8*w)*.049*m+1.25*sin(time*.18+u));
    const y=(v*1.32-.16)*h+(.051*cy-.09*h)*m;
    if(x<0||y<0||x>w||y>h)continue;
    const r=(.31+1.22*pow(b,13))*min(1.2,w/1000+.36);
    const a=(.13+.69*pow(b,3))*(.85+.15*sin(2.2*time+50*t));
    if(b>.981)glow(g,x,y,r*6,a*.39,t<.3?'255,212,171':'153,194,250');
    g.globalAlpha=a;
    g.fillStyle=t<.3?'#ffe4c8':'#dfebff';g.fillRect(x,y,r,r);
    g.globalAlpha=1;
  }
  byId('sky').style.transform='translate3d('+((cx/w-.9)*.55)+'%,'+((cy/h-1.9)*.75)+'%,0)';
}
