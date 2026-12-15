/* All coordinates use the Moon's radius as one world unit. A shifted perspective
   lens keeps the horizon circular even when it lies outside the frame. */
'use strict';
window.makeOrrery = async function makeOrrery(node) {
  const gl=node.getContext('webgl2',{alpha:true,depth:true,antialias:true,premultipliedAlpha:false,powerPreference:'high-performance'});
  if (!gl) throw Error('WebGL 2 unavailable');
  const vertex=`#version 300 es
    precision highp float;
    layout(location=0) in vec2 uv;
    uniform mat3 rot;
    uniform vec3 scale,offset;
    uniform vec4 lens;
    uniform float aspect,displace,age;
    uniform vec3 strike;
    uniform highp int body;
    uniform sampler2D relief;
    out vec3 P,N,U;
    out vec2 st;
    const float tau=6.28318530718;
    void main() {
      float phi=(uv.x-.5)*tau,theta=(.5-uv.y)*tau*.5;
      vec3 n=vec3(sin(phi)*cos(theta),sin(theta),cos(phi)*cos(theta));
      st=uv;
      float h=textureLod(relief,uv,body==1?2.55:1.).b-.5;
      if(body==0){
        float baseMask=(1.-smoothstep(.146,.201,distance(rot*n,strike)))*(1.-smoothstep(.0,.16,age));
        h=mix(h,textureLod(relief,uv+vec2(.085,0.),1.).b-.5,baseMask);
      }
      P=offset+rot*(n*scale*(1.+h*displace));
      N=normalize(rot*(n/scale)); U=rot*vec3(cos(phi),0.,-sin(phi));
      float w=lens.z-P.z;
      gl_Position=vec4(P.xy*vec2(lens.w/aspect,lens.w)*2.+lens.xy*w,w-.04,w);
    }`;
  const fragment=`#version 300 es
    precision highp float;
    uniform sampler2D relief,colour;
    uniform highp int body;
    uniform vec4 lens;
    uniform vec3 strike;
    uniform float age,clockTime,approach;
    in vec3 P,N,U;
    in vec2 st;
    out vec4 col;
    const vec3 amber=vec3(1.,.52,.21);
    float sat(float a){return clamp(a,0.,1.);}
    float sq(float a){return a*a;}
    void main() {
      vec3 n=normalize(N), v=normalize(vec3(0.,0.,lens.z)-P);
      float nv=sat(dot(n,v));
      vec3 L=normalize(vec3(-.79,.58,-.32));
      if(body==2){
        vec2 q=st+vec2(.100,.0);
        vec3 c=texture(colour,q).rgb;
        float clouds=texture(relief,q+vec2(.004*clockTime,.002)).r;
        float land=smoothstep(-.1,.04,c.r-c.b);
        vec3 ocean=mix(vec3(.018,.10,.23),vec3(.045,.30,.50),sat(c.g*2.7));
        vec3 albedo=mix(ocean,c*vec3(.67,.80,.86),land);
        albedo=mix(albedo,vec3(.92,.96,1.),pow(clouds,.84));
        vec3 sun=normalize(vec3(-.68,.58,.25));
        float cosI=dot(n,sun),lit=smoothstep(-.14,.21,cosI);
        float spec=pow(sat(dot(reflect(-sun,n),v)),36.)*(1.-land)*(1.-clouds);
        vec3 haze=vec3(.23,.58,1.)*pow(1.-nv,2.6)*(.16+.92*lit);
        vec3 rgb=(albedo*pow(sat(cosI+.13),.56)+spec*vec3(.75,.82,.87))*lit+haze;
        col=vec4(rgb+vec3(.003,.008,.016),1.); return;
      }
      vec3 t=normalize(U-n*dot(n,U)),b=cross(n,t);
      float fade=(1.-smoothstep(.146,.201,distance(P,strike)))*(1.-smoothstep(.0,.16,age));
      vec2 rg=mix(texture(relief,st).rg,texture(relief,st+vec2(.085,.0)).rg,fade)*2.-1.;
      vec3 hp=normalize(t*rg.x+b*rg.y+n*sqrt(max(.012,1.-dot(rg,rg))));
      vec3 c=mix(texture(colour,st).rgb,texture(colour,st+vec2(.085,0.)).rgb,fade);
      if(body==1) {
        vec3 sun=normalize(vec3(-.65,.65,.10));
        float facing=sat(dot(n,sun));
        float key=sat(dot(hp,sun));
        float edge=pow(1.-nv,3.2);
        float hot=sat(dot(n,normalize(vec3(.72,-.64,-.32)))+.21);
        float fire=pow(hot,2.1)*(.62+approach*.92);
        float sparkle=pow(sat(dot(hp,normalize(sun+v))),18.);
        vec3 ash=vec3(.68,.77,.9)*(c.r*(key*(.28+facing)+.064)+sparkle*.4);
        ash+=vec3(.92,.84,.7)*(.32*edge+.24*key*key)*facing;
        float lava=(fire+.16)*pow(c.g,1.85)*2.7;
        vec3 heat=vec3(1.,.31,.055)*(lava+fire*(edge*.92+.3*c.r))+
          vec3(1.,.72,.28)*(pow(lava,1.7)+fire*edge*1.05);
        col=vec4(ash+heat,1.); return;
      }
      float d=distance(P,strike),nl=dot(n,L);
      vec2 grain=texture(relief,st*10.31).rg*2.-1.;
      grain+=.72*(texture(relief,st*36.42).rg*2.-1.);
      hp=normalize(hp+.56*(t*grain.x+b*grain.y));
      float direct=dot(hp,L);
      float albedo=pow(c.r,1.6)*1.53;
      float facing=smoothstep(-.092,.11,nl);
      float irradiance=pow(sat(direct+.015),.61)*smoothstep(-.016,.09,direct);
      float micro=texture(colour,st*14.).r;
      float light=irradiance*albedo*facing*(.64+micro*.65);
      float grit=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
      light*=1.+.35*grit;
      vec3 rgb=vec3(.012,.018,.031)+(.023+.064*sat(nl+.25))*albedo*vec3(.58,.78,1.);
      rgb+=light*mix(vec3(.83,.86,.97),vec3(1.,.97,.89),sat(nl*1.65+.22));
      float rim=pow(1.-nv,7.);
      rgb+=rim*vec3(.44,.53,.65)*smoothstep(-.15,.41,nl);
      if(age>0.){
        float wave=exp(-sq((d-.53*sqrt(age))/.013))*exp(-age*2.6);
        float flash=exp(-sq(d/(.067+.17*age)))*exp(-age*3.9);
        float lava=exp(-sq((d-.112)/.009))*(.34+2.2*abs(rg.y))*exp(-age*.94);
        rgb+=amber*(wave*1.32+flash*4.7+lava*.89);
      }
      float foot=exp(-sq(d/.22))*(age<0.?approach:exp(-age*3.1));
      rgb+=vec3(1.,.42,.12)*foot*(.14+.38*max(0.,dot(hp,normalize(strike*1.4-P))));
      col=vec4(rgb,1.);
    }`;
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type); gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const u={};
  for(const key of 'relief colour lens aspect age clockTime approach strike rot scale offset displace body'.split(' '))u[key]=gl.getUniformLocation(program,key);
  gl.uniform1i(u.relief,0);gl.uniform1i(u.colour,1);
  function geometry(w,h) {
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);
    const coords=[],ix=[];
    for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
      coords.push(i/w,j/h);
      if(i===w||j===h)continue;
      const k=j*(w+1)+i;
      ix.push(k,k+w+1,k+1,k+1,k+w+1,k+w+2);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(coords),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(ix),gl.STATIC_DRAW);
    return [vao,ix.length];
  }
  const dense=geometry(448,224), reading=geometry(248,124), regular=geometry(160,80);
  function texture(img) {
    const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);return tex;
  }
  const names=['selenite','maria','basalt','veins','clouds','terra'];
  const source=async name=>{
    const img=new Image();
    if(name!=='first-pass')img.fetchPriority='low';
    img.decoding='async';img.src=name+'.webp';await img.decode();
    return img;
  };
  // Start with one compact texture atlas. Each rectangle is a smaller
  // version of a production map, with the same UV and displacement data.
  let maps;
  try{
    const atlas=await source('first-pass');
    const regions=[[0,0,1536,768],[0,768,1536,768],[0,1536,768,384],
                   [768,1536,768,384],[0,1920,768,384],[768,1920,768,384]];
    const bitmaps=await Promise.all(regions.map(rect=>createImageBitmap(atlas,...rect)));
    maps=bitmaps.map(bitmap=>{const map=texture(bitmap);bitmap.close();return map});
    node.dataset.detail='initial';
    const frameCapture=new URLSearchParams(location.search).has('frame');
    const compact=!frameCapture&&(Math.min(innerWidth,innerHeight)<=740 ||
      ['slow-2g','2g','3g'].includes(navigator.connection?.effectiveType));
    // Leave the GPU to the impact and the agents. Swap a single material
    // between frames only once the reader has landed or skipped the film.
    let quietAt=0;
    const postpone=()=>{quietAt=performance.now()+300};
    addEventListener('scroll',postpone,{passive:true});
    addEventListener('wheel',postpone,{passive:true});
    addEventListener('pointerdown',postpone,{passive:true});
    const demo=document.getElementById('mars-film');
    const settle=async()=>{
      if(frameCapture)return;
      do{
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
        await new Promise(done=>window.requestIdleCallback?
          requestIdleCallback(done,{timeout:380}):setTimeout(done,30));
       }while(document.documentElement.classList.contains('tour')||document.hidden||performance.now()<quietAt||
          (demo?.networkState===2&&!demo.paused&&demo.readyState<3));
    };
    const replace=(i,image)=>{
      const next=texture(image),old=maps[i];maps[i]=next;gl.deleteTexture(old);
    };
    const enhance=async()=>{
      if(navigator.connection?.saveData){node.dataset.detail='compact';return}
      await settle();
      if(gl.isContextLost())return;
      let state=compact?'mobile':'full';
      if(compact){
        // The atlas already resolves more detail than a phone needs for
        // the small Earth and fragments. Only the near lunar terrain grows.
        try{
          const pair=await source('lunar-mobile');
          for(let i=0;i<2;i++){
            const map=await createImageBitmap(pair,0,1024*i,2048,1024);
            await settle();
            if(!gl.isContextLost())replace(i,map);
            map.close();
          }
        }catch{state='initial'}
      }else{
        for(const i of [1,0,4,5,2,3]){
          try{
            const original=await source(names[i]);
            await settle();
            if(gl.isContextLost())return;
            replace(i,original);
          }catch{state='mixed'}
        }
      }
      node.dataset.detail=state;
      node.dispatchEvent(new Event('detailready'));
    };
    // High resolution is progressive and never delays the document load event.
    if(document.readyState==='complete')setTimeout(enhance,40);
    else addEventListener('load',()=>setTimeout(enhance,40),{once:true});
  }catch{
    // Browsers without ImageBitmap can still run the full scene.
    maps=await Promise.all(names.map(async name=>texture(await source(name))));
    node.dataset.detail='full';
  }
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
  function model(index,pos,scale,rot,detail,displace){
    for(let i=0;i<2;i++){
      gl.activeTexture(gl.TEXTURE0+i);
      gl.bindTexture(gl.TEXTURE_2D,maps[index*2+i]);
    }
    gl.uniform1i(u.body,index);gl.uniform3fv(u.offset,pos);gl.uniform3fv(u.scale,scale);
    gl.uniformMatrix3fv(u.rot,false,rot);gl.uniform1f(u.displace,displace);
    const [vao,count]=detail===2?reading:detail?dense:regular;gl.bindVertexArray(vao);
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);
  }
  return c=>{
    gl.viewport(0,0,node.width,node.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(u.lens,2*c.cx/c.w-1,1-2*c.cy/c.h,c.dist,c.f);
    gl.uniform1f(u.aspect,c.w/c.h);gl.uniform1f(u.age,c.age);
    gl.uniform1f(u.clockTime,c.time);gl.uniform1f(u.approach,c.heat);
    gl.uniform3fv(u.strike,c.hit);
    model(0,[0,0,0],[1,1,1],c.spin,c.browsing?2:c.dist<3,.038);
    if(c.rock)model(1,c.rock.p,c.rock.size,c.rock.rot,true,.73);
    if(c.earth){
      // Correct off-axis perspective at the planet's centre, preserving world depth
      // and occlusion while avoiding edge stretch on tall phone screens.
      const [x,y]=c.p(c.earth.p);
      gl.uniform4f(u.lens,2*x/c.w-1,1-2*y/c.h,c.dist,c.f);
      model(2,[0,0,c.earth.p[2]],[3.67,3.67,3.67],c.earth.rot,false,0);
    }
  };
};
