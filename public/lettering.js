/* Custom monoline title lettering. Each movable glyph owns its final SVG. */
'use strict';
const letters=(()=>{
  const paths={
    Y:[76,'M5 7 38 57 71 7 M38 57V98'],
    a:[65,'M59 32V98 M59 65C59 19 6 20 6 65S59 111 59 65Z'],
    s:[56,'M49 50C47 28 8 29 8 49C8 70 50 58 50 81C50 102 7 103 5 79'],
    h:[61,'M6 3V98 M6 62C6 27 55 23 55 58V98'],
    w:[90,'M5 33 24 96H26L45 36 64 96H66L85 33'],
    n:[61,'M6 32V98 M6 62C6 27 55 23 55 58V98'],
    t:[40,'M15 12V78Q15 97 39 92 M0 38H39'],
    H:[77,'M6 6V98 M71 6V98 M6 51H71'],
    M:[97,'M6 98V8H8L48.5 91 89 8H91V98']
  };
  const name='YashwanthHM',gap=[0,-6,6,9,4,1,9,5,8,38,19];
  const h=document.querySelector('h1');
  const spans=[];let x=0;
  for(let i=0;i<name.length;i++){
    const [width,path]=paths[name[i]];
    const glyph=document.createElement('span');
    x+=gap[i];
    glyph.className='letter';glyph.dataset.x=x;
    glyph.innerHTML='<svg viewBox="0 0 '+width+' 104" aria-hidden="true"><path d="'+path+'" fill="none" stroke="currentColor" stroke-width="10.6" stroke-linejoin="round"/></svg>';
    spans.push(glyph);x+=width;
  }
  for(const g of spans){
    g.style.left=(100*g.dataset.x/x)+'%';
    g.style.width=(100*g.firstChild.viewBox.baseVal.width/x)+'%';
  }
  h.style.aspectRatio=x+'/104';h.replaceChildren(...spans);
  return spans;
})();
