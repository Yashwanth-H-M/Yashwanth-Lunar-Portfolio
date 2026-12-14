'use strict';
const particles=Array.from({length:1180},(_,i)=>{
  const a=random()*TAU,group=i%6,r=.2+random()*.9;
  const v=[cos(a)*r*.45-.035,.13+random()*.33+.12*sin(a),sin(a)*.15+.14*random()];
  const size=.00022+pow(random(),7)*.0034;
  return {i,v,a,group,r,size,s:random(),k:random(),m:random()};
});
let slots=[];
function measure(){
  const h=document.querySelector('h1').getBoundingClientRect();
  slots=letters.map(el=>[h.x+h.width*(parseFloat(el.style.left)+parseFloat(el.style.width)/2)*.01,h.y+h.height*.49,h.height]);
}
const drop=i=>3.31+.127*i;
function fragment(c,g,t){
  const u=(g-2.5)/2.5;
  const end=c.at(c.w*(.49+.352*u),c.h*(.175+.216*u*u+.052*sin(g*8)),.96+.09*cos(g*4));
  const progress=sat(t/(1.39+.053*sin(g*2)));
  const p=lerp(c.hit,end,1-pow(1-progress,1.63));
  p[1]+=sin(progress*Math.PI)*(.034+.017*(g%3));
  return p;
}
function agent(c,g,time){
  const age=max(0,time-impact);
  let p=fragment(c,g,age);
  const idle=c.at(c.target[0]+(.078*cos(g*3.11+time*.43)+.05*(g-2.5))*c.h,
    c.target[1]-(.10+.054*sin(g*3+time*.66))*c.h,.96+.05*cos(time+g));
  if(time>5.45)return c.page?crewTask(c,g,time,idle):idle;
  const destination=i=>{
    const [x,y,h]=slots[i];
    return c.at(x,y-h*.58,.99+.017*(i%3));
  };
  const carry=(from,to,t,arc)=>{
    const a=lerp(from,to,t);
    a[1]+=sin(t*Math.PI)*arc;
    a[2]+=sin(t*Math.PI)*.014;
    return a;
  };
  const first=drop(g),start=2.79+g*.084;
  p=carry(p,destination(g),ease(start,first,time),.013+.018*(g%2));
  const last=g+6;
  if(last<slots.length) p=carry(p,destination(last),ease(first+.048,drop(last),time),.015+.013*(g%2));
  const end=drop(last<slots.length?last:g);
  const task=c.at(c.w*(g===5?.23:.11+g*.092),slots[0][1]+slots[0][2]*(g===5?2.07:1.12),.976);
  p=carry(p,task,ease(end+.04,max(end+.24,4.73),time),-.047);
  return carry(p,c.page?crewTask(c,g,time,idle):idle,ease(4.78+.023*g,5.4+.023*g,time),-.053);
}
function line(g,a,b,col,width=1){
  g.strokeStyle=col;g.lineWidth=width;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();
}
function shard(x,y,r,angle,shade,hot){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(r,r);
  ctx.beginPath();ctx.moveTo(-1.1,-.3);ctx.lineTo(-.65,-.95);ctx.lineTo(.51,-.69);
  ctx.lineTo(1.08,.05);ctx.lineTo(.4,.75);ctx.lineTo(-.68,.48);ctx.closePath();
  ctx.fillStyle=shade>.5?'#46464a':'#232730';ctx.fill();
  ctx.beginPath();ctx.moveTo(-1.1,-.3);ctx.lineTo(-.65,-.95);ctx.lineTo(.51,-.69);ctx.lineTo(-.27,-.22);ctx.closePath();
  ctx.fillStyle=hot?'#ffd9a3':shade>.42?'#aaaeb4':'#7f807e';ctx.fill();
  ctx.beginPath();ctx.moveTo(1.08,.05);ctx.lineTo(.4,.75);ctx.lineTo(-.68,.48);ctx.lineTo(.29,.08);ctx.closePath();
  ctx.fillStyle=hot?'#e08236':'#151922';ctx.fill();ctx.restore();
}
function light(c){
  const {age,h,w,target:[x,y],rock}=c;
  ctx.globalCompositeOperation='lighter';
  if(rock){
    const [a,b,z]=c.p(rock.p),r=z*rock.size[1];
    const ang=Math.atan2(y-b,x-a);
    const ex=cos(ang),ey=sin(ang);
    const X=a+ex*r,Y=b+ey*r;
    glow(ctx,X,Y,r*2.02,.48,'240,102,32');
    glow(ctx,X,Y,r*.47,.57,'255,160,77');
    for(let i=0;i<189;i++){
      const {k,m,s}=particles[i],q=(m+c.time*1.89)%1;
      const off=(s-.5)*(2.65+.86*q)*r;
      const px=a-ex*r*(q*3.32+.59)-ey*off,py=b-ey*r*(q*3.32+.59)+ex*off;
      ctx.globalAlpha=(1-q)*k*.85;
      line(ctx,[px,py],[px-ex*r*.18*k,py-ey*r*.18*k],k>.68?'#ffa258':'#d28856',.5+1.12*k);
    }
    ctx.globalAlpha=1;
  }else{
    const kick=exp(-age*6.4);
    glow(ctx,x,y,h*.48,kick*1.58,'245,130,50');
    glow(ctx,x,y,h*.17,kick*4.9,'255,211,152');
    glow(ctx,x,y,h*.77,kick*1.3,'255,176,104',.027);
    glow(ctx,x,y,h*.25,kick*2,'255,218,137',.12);
    if(age<.84){
      for(let i=0;i<69;i++){
        const {v,s,k}=particles[i],pt=c.p(plus(c.hit,mul(v,age*(.32+s*.48))));
        const size=h*(.027+age*.12)*(.4+.85*k);
        glow(ctx,pt[0],pt[1],size,.11*exp(-age*2.9),'216,171,125',.74);
      }
    }
  }
  ctx.globalCompositeOperation='source-over';
}
function ejecta(c,team){
  const {age,h,w}=c;
  if(age<=0||age>2.6)return;
  const assembly=ease(.42,1.34,age);
  for(const {i,group,a,v,s,k,m,r,size} of particles){
    const bound=i<540;
    const life=bound?1-ease(.98+.25*m,1.39+.17*m,age):1-ease(.7+m*.69,1.61+.96*m,age);
    if(life<.005)continue;
    const fall=[0,-(.073+.087*m)*age*age,0];
    let p=plus(plus(c.hit,mul(v,age)),fall);
    if(bound){
      const gather=ease(.20+m*.34,1.13+m*.29,age);
      const spiral=a+7*gather;
      const offset=(1-gather)*gather*.29*r;
      p=plus(lerp(p,team[group],gather),[cos(spiral)*offset,sin(spiral)*offset,.055*gather*(1-gather)]);
    }
    if(p[2]>c.dist-.03||p[1]<c.hit[1]-.05)continue;
    const [x,y,z]=c.p(p);
    if(x<0||x>w||y<0||y>h)continue;
    const rad=min(h*.023,size*z*(.38+.5*life));
    const hot=(s>.72&&age<.96)||(bound&&s>.27&&age>.57);
    ctx.globalAlpha=life*(.43+k*.57);
    if(bound&&age>.44&&age<1.38&&i%3===0){
      const aim=c.p(team[group]);
      const toward=lerp([x,y],aim,.18*assembly);
      line(ctx,[x,y],toward,'rgba(255,193,128,.46)',.7+.56*m);
    }
    if(hot&&rad>.75)glow(ctx,x,y,rad*4,.45,'255,145,55');
    if(rad>2.2)shard(x,y,rad,age*(1+4*s)+a,m,hot);
    else if(hot&&age<.54)line(ctx,[x,y],[x-v[0]*z*.021,y+v[1]*z*.021],'#ffca82',min(rad,1.85));
    else ellipse(ctx,x,y,max(.36,rad),hot?'#ffe4be':k>.6?'#d5d9de':'#646771');
    ctx.globalAlpha=1;
  }
}
function firefly(c,point,g) {
  const age=c.age,t=c.time,start=ease(.67+.02*g,1.26+.013*g,age);
  if(start===0)return;
  const [x,y,z]=c.p(point);
  const prev=c.p(agent(c,g,t-.024));
  const idle=c.page?ease(9.06,9.69,t):ease(4.91,5.48,t);
  const alpha=(1-(c.crewFade||0))*mix(1,g%2===1?0:.92,idle)*(c.page?1-.99*c.page.exit+.99*c.page.back:1);
  if(alpha<=.001)return;
  const size=max(6,min(z*.0096,c.w*.037))*(.27+.73*start)*(1-idle*.54);
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha=alpha;
  let p=[x,y];
  for(let i=1;i<=19;i++){
    const k=i/19;
    const q=c.p(agent(c,g,t-k*(.23+.013*g)));
    ctx.globalAlpha=alpha*start*(1-k)*.58;
    line(ctx,p,q,'#ffc888',.5+1.05*(1-k));p=q;
  }
  ctx.globalAlpha=alpha;
  glow(ctx,x,y,size*3.32,start*.81,'255,142,46');
  glow(ctx,x,y,size*4.8,start*.58,'255,205,142',.042);
  ctx.globalCompositeOperation='source-over';
  const angle=Math.atan2(y-prev[1],x-prev[0]);
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(size,size);
  for(let j=0;j<5;j++) {
    const wing=(j-2)*.67+.092*sin(t*6+g);
    ctx.save();ctx.rotate(wing);ctx.translate(-.13-(1-start)*1.5,0);
    ctx.beginPath();ctx.moveTo(.18,0);ctx.lineTo(-.54,-.161);ctx.lineTo(-1.41+.22*(j%2),.012);ctx.lineTo(-.47,.10);ctx.closePath();
    ctx.fillStyle=(g+j)%2?'#fff2d5':'#bbbcc1';ctx.fill();
    ctx.beginPath();ctx.moveTo(.18,0);ctx.lineTo(-1.41+.22*(j%2),.012);ctx.lineTo(-.47,.16);ctx.closePath();ctx.fillStyle='#825537';ctx.fill();
    ctx.restore();
  }
  ellipse(ctx,.013,0,.28,'#f69141');ellipse(ctx,.07,0,.227,'#fffbd8');
  ctx.restore();ctx.globalAlpha=1;
}
function build(c,team) {
  const t=c.time;
  for(let i=0;i<letters.length;i++){
    const el=letters[i],d=drop(i),g=i%6;
    const alpha=ease(d-.33,d-.082,t),k=ease(d-.255,d,t);
    el.style.opacity=alpha;
    if(alpha===0||k===1){el.style.transform='';el.style.color='';continue}
    const [x,y]=c.p(team[g]),[u,v,h]=slots[i];
    const dx=(x-u)*(1-k),dy=(y-v+h*.58)*(1-k);
    el.style.transform='translate('+dx+'px,'+dy+'px) rotate('+((g%2?1:-1)*13*(1-k))+'deg) scale('+(.22+.78*k)+')';
    el.style.color=k<.76?'#ffca90':'';
  }
  for(const [selector,at] of [['.mission',4.33],['.hero-actions',4.55]]){
    const e=document.querySelector(selector),a=ease(at,at+.41,t);
    e.style.opacity=a;e.style.transform='translateY('+(1-a)*16+'px)';
  }
}
function motion(c,assembling){
  ctx.clearRect(0,0,c.w,c.h);
  if(!assembling&&c.crewFade>=.999)return;
  light(c);
  const team=Array.from({length:6},(_,i)=>agent(c,i,c.time));
  ejecta(c,team);
  if(assembling)build(c,team);
  team.forEach((p,i)=>firefly(c,p,i));
}
