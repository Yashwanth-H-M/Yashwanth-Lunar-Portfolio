/* A gesture is required even on replay. Nothing here changes system volume. */
'use strict';
const score=(()=>{
  let ac,bus,last=0,enabled=false,bed;
  const button=byId('sound');
  if(!window.AudioContext){button.hidden=true;return ()=>{}}
  function note(hz,target,duration,amp,wave='sine'){
    const src=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;
    src.type=wave;src.frequency.setValueAtTime(hz,t);
    src.frequency.exponentialRampToValueAtTime(target,t+duration);
    g.gain.setValueAtTime(.00001,t);
    g.gain.exponentialRampToValueAtTime(amp,t+.012);
    g.gain.exponentialRampToValueAtTime(.00001,t+duration);
    src.connect(g).connect(bus);src.start();src.stop(t+duration+.05);
  }
  function rush(){
    const n=ac.createBuffer(1,ac.sampleRate*1.8,ac.sampleRate);
    const d=n.getChannelData(0);
    for(let i=0;i<d.length;i++)d[i]=(Math.random()-.5)*2;
    const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();
    s.buffer=n;f.type='lowpass';const t=ac.currentTime;
    f.frequency.setValueAtTime(3100,t);f.frequency.exponentialRampToValueAtTime(82,t+1.1);
    g.gain.setValueAtTime(.53,t);g.gain.exponentialRampToValueAtTime(.0001,t+1.72);
    s.connect(f).connect(g).connect(bus);s.start();
  }
  button.onclick=async()=>{
    try{
      ac??=new AudioContext();
      if(!bus){
        bus=ac.createGain();bus.gain.value=0;bus.connect(ac.destination);
        bed=ac.createGain();bed.gain.value=.039;bed.connect(bus);
        for(const hz of [55,82.41,110,110.24,164.7]){
          const o=ac.createOscillator();o.frequency.value=hz;o.connect(bed);o.start();
        }
      }
      enabled=!enabled;
      if(enabled)await ac.resume();
      bus.gain.setTargetAtTime(enabled?.36:0,ac.currentTime,.035);
      if(enabled)note(329.63,329.63,1.1,.092);
      button.setAttribute('aria-pressed',String(enabled));button.title=enabled?'Sound on':'Sound off';
    }catch{button.hidden=true}
  };
  document.addEventListener('visibilitychange',()=>{if(ac&&enabled)(document.hidden?ac.suspend():ac.resume())});
  return t=>{
    const hit=x=>last<x&&t>=x;
    if(enabled){
      if(hit(.57))note(90,31,1.33,.36,'triangle');
      if(hit(impact)){note(127,27,1.36,.86);rush()}
      [2.58,2.79,3.31,3.68,4.14,4.58,6.02,7.03,8.27,9.24,10.73,11.94].forEach((at,i)=>{
        if(hit(at)){const f=220*pow(2,[7,12,16,19,21,24,16,19,14,12,7,19][i]/12);note(f*1.008,f,1.01,.075)}
      });
    }
    last=t;
  }
})();
