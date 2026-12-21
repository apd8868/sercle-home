/* Decorative homepage motion. All imagery is local; the existing static globe is the fallback. */
(function () {
  'use strict';
  const hero = document.querySelector('.hero');
  const earth = hero && hero.querySelector('.hero-earth');
  const canvas = earth && earth.querySelector('.hero-globe');
  const toggle = hero && hero.querySelector('.hero-motion-toggle');
  if (!hero || !earth || !canvas || !toggle) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const dustCanvas=hero.querySelector('.hero-dust');
  let dust=null;
  const front = hero.querySelector('.glint-front');
  const back = hero.querySelector('.glint-back');
  const TAU = Math.PI * 2;
  let paused = false, visible = true, frame = 0, last = 0, elapsed = 0, renderer = null, loading = false, generation = 0;
  const paths = ['earth-day-2048.jpg', 'earth-clouds-2048.jpg', 'earth-night-2048.jpg'];
  const url = name => 'assets/img/' + name;
  function canRun() { return !paused && !reduce.matches && visible && !document.hidden; }
  function orbit(t) {
    const a = Math.PI - t * TAU / 22, x = 452 * Math.cos(a), y = 150 * Math.sin(a), tilt = -14 * Math.PI / 180;
    const px = 460 + x * Math.cos(tilt) - y * Math.sin(tilt), py = 210 + x * Math.sin(tilt) + y * Math.cos(tilt);
    for (const dot of [front, back]) { if (!dot) continue; dot.removeAttribute('transform'); dot.setAttribute('cx', px.toFixed(2)); dot.setAttribute('cy', py.toFixed(2)); dot.setAttribute('opacity', (dot === front) === (y >= 0) ? '1' : '0'); }
  }
  function tick(now) {
    frame = 0;
    if (!canRun()) return;
    if (!last) last = now;
    if (now - last >= 1000 / 30) {
      elapsed += Math.min((now - last) / 1000, .12);
      last = now; orbit(elapsed);
      if (renderer) renderer.draw(elapsed);
      if(dust) dust(elapsed);
    }
    frame = requestAnimationFrame(tick);
  }
  function update() {
    const active = canRun();
    hero.classList.toggle('motion-enabled', !reduce.matches);
    hero.classList.toggle('motion-paused', !active);
    toggle.hidden = reduce.matches;
    toggle.textContent = paused ? 'Resume motion' : 'Pause motion';
    if (reduce.matches) earth.classList.remove('is-animated');
    if (active) {
      if (!renderer && !loading) void init();
      if (!dust) dust=makeDust();
      if (renderer) { renderer.draw(elapsed); earth.classList.add('is-animated'); }
      if (!frame) { last = 0; frame = requestAnimationFrame(tick); }
    } else if (frame) { cancelAnimationFrame(frame); frame = 0; last = 0; }
  }
  // Forward-flight perspective: particles approach the viewpoint continuously and
  // accelerate radially from the vanishing point; distant scenery remains slower.
  function makeDust(){
    if(!dustCanvas)return null;
    const ctx=dustCanvas.getContext('2d');
    if(!ctx)return null;
    let seed=167037;
    function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
    const particles=Array.from({length:156},(_,i)=>({
      angle:random()*TAU,spread:.08+random()*.66,offset:random(),
      speed:.13+random()*.21,brightness:.40+random()*.60,warm:i%9===0
    }));
    const fract=n=>n-Math.floor(n);
    const clamp=n=>Math.max(0,Math.min(1,n));
    return t=>{
      const w=dustCanvas.clientWidth,h=dustCanvas.clientHeight;if(!w||!h)return;
      const ratio=Math.min(devicePixelRatio||1,1.25,1600/w,1000/h);
      const cw=Math.max(1,Math.round(w*ratio)),ch=Math.max(1,Math.round(h*ratio));
      if(dustCanvas.width!==cw||dustCanvas.height!==ch){dustCanvas.width=cw;dustCanvas.height=ch;}
      ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
      const ox=w*(w<600?.52:.61),oy=h*.44,scale=Math.min(w,h)*.64;
      const count=w<600?96:particles.length;
      for(let i=0;i<count;i++){
        const p=particles[i],phase=fract(p.offset+t*p.speed);
        const z=1.18-phase*1.02;
        const dx=Math.cos(p.angle)*p.spread*scale,dy=Math.sin(p.angle)*p.spread*scale;
        const x=ox+dx/z,y=oy+dy/z;
        if(x<-20||x>w+20||y<-20||y>h+20)continue;
        const edge=clamp(Math.min((x+20)/45,(w+20-x)/45,(y+20)/45,(h+20-y)/45));
        const fade=clamp(phase*9)*clamp((1-phase)*12);
        const focus=.22+.78*clamp((x/w-.20)/.47);
        const near=clamp((1.08-z)/.82);
        const alpha=edge*fade*focus*p.brightness*(.30+.66*near);
        if(alpha<.018)continue;
        const radius=.36+near*.99;
        const trailDepth=.026+.115*near;
        let tx=ox+dx/(z+trailDepth),ty=oy+dy/(z+trailDepth);
        const len=Math.hypot(x-tx,y-ty),maxLen=w<600?24:44;
        if(len>maxLen){tx=x+(tx-x)*maxLen/len;ty=y+(ty-y)*maxLen/len;}
        const rgb=p.warm?'255,218,164':'194,227,255';
        if(len>2.0){
          const grad=ctx.createLinearGradient(tx,ty,x,y);
          grad.addColorStop(0,'rgba('+rgb+',0)');
          grad.addColorStop(1,'rgba('+rgb+','+(alpha*(.52+.31*near)).toFixed(3)+')');
          ctx.globalAlpha=1;ctx.strokeStyle=grad;ctx.lineWidth=.52+near*.75;
          ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(x,y);ctx.stroke();
        }
        ctx.fillStyle=p.warm?'#fff0d2':'#edf8ff';ctx.globalAlpha=alpha;
        ctx.beginPath();ctx.arc(x,y,radius,0,TAU);ctx.fill();
      }
      ctx.globalAlpha=1;
    };
  }
  function image(path) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Earth texture unavailable'));
      img.src = url(path);
    });
  }
  function shader(gl, kind, text) {
    const obj = gl.createShader(kind);
    gl.shaderSource(obj, text); gl.compileShader(obj);
    if (!gl.getShaderParameter(obj, gl.COMPILE_STATUS)) { gl.deleteShader(obj); throw new Error('Globe shader could not compile'); }
    return obj;
  }
  function makeRenderer(gl, images) {
    const vert = shader(gl, gl.VERTEX_SHADER, 'attribute vec2 point; void main(){gl_Position=vec4(point,0.0,1.0);}');
    const precision = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT).precision ? 'highp' : 'mediump';
    const frag = shader(gl, gl.FRAGMENT_SHADER, 'precision ' + precision + ' float;\n' + `
      uniform vec2 resolution;
      uniform float time;
      uniform sampler2D dayMap;
      uniform sampler2D cloudMap;
      uniform sampler2D nightMap;
      const float PI=3.14159265359;
      vec2 mapUV(vec3 v,float phase) {
        return vec2(fract(.5+atan(v.x,v.z)/(2.0*PI)+phase),.5-asin(clamp(v.y,-1.0,1.0))/PI);
      }
      void main(){
        vec2 p=(gl_FragCoord.xy-resolution*.5)/(min(resolution.x,resolution.y)*.435);
        float r=length(p);
        if(r>1.018) { gl_FragColor=vec4(0.0); return; }
        if(r>1.0){
          float sunward=smoothstep(-.12,.88,dot(normalize(p),normalize(vec2(-.48,.36))));
          float d=r-1.0;
          // 0.0157 Earth radii is roughly 100 km; the optical limb fades within this scale.
          float haze=(.28*exp(-d*205.0)+.12*exp(-d*90.0))*(.025+.975*sunward)*(1.0-smoothstep(.009,.018,d));
          gl_FragColor=vec4(mix(vec3(.23,.32,.43),vec3(.61,.80,.96),sunward),haze); return;
        }
        float z=sqrt(max(0.0,1.0-dot(p,p)));
        vec3 n=vec3(p,z);
        float tilt=.20;
        vec3 v=vec3(cos(tilt)*n.x+sin(tilt)*n.y,-sin(tilt)*n.x+cos(tilt)*n.y,n.z);
        float lat=.13;
        v=vec3(v.x,cos(lat)*v.y+sin(lat)*v.z,-sin(lat)*v.y+cos(lat)*v.z);
        float phase=.045-time/105.0;
        vec2 uv=mapUV(v,phase);
        vec3 base=texture2D(dayMap,uv).rgb;
        vec2 cloudUV=mapUV(v,phase-time/950.0);
        float cloudMask=texture2D(cloudMap,cloudUV).r;
        float cloud=pow(smoothstep(.025,.78,cloudMask),.76)*.94;
        vec3 sun=normalize(vec3(-.48,.36,1.15));
        float facing=dot(n,sun);
        float day=smoothstep(-.18,.21,facing);
        float diffuse=pow(max(0.0,facing),.78);
        // Retain the true geographic colors and softly compress bright land.
        float luma=dot(base,vec3(.2126,.7152,.0722));
        vec3 grade=mix(vec3(luma),base,.76);
        float ocean=smoothstep(.035,.16,base.b-max(base.g,base.r))*(1.0-smoothstep(.22,.52,luma));
        grade=mix(grade,vec3(.035,.15,.27)+base*vec3(.48,.71,.98),ocean*.82);
        grade=grade*(1.03-.15*smoothstep(.60,1.0,luma));
        float shadow=texture2D(cloudMap,cloudUV+vec2(.002,-.002)).r;
        vec3 surface=mix(grade*(1.0-.10*shadow*day),vec3(.91,.94,.96),cloud);
        vec3 lit=surface*(.17+.86*diffuse);
        lit+=vec3(.035,.062,.094)*(1.0-z)*day;
        float glint=pow(max(0.0,dot(reflect(-sun,n),vec3(0.0,0.0,1.0))),36.0);
        lit+=vec3(.24,.31,.32)*glint*ocean*(1.0-cloud);
        float city=texture2D(nightMap,uv).r*(1.0-day)*(1.0-cloud);
        lit+=vec3(1.0,.73,.39)*pow(city,1.4)*.72;
        float rim=pow(1.0-z,14.0);
        lit+=vec3(.12,.21,.30)*rim*smoothstep(.04,.62,facing);
        gl_FragColor=vec4(clamp(lit,0.0,1.0),1.0);
      }
    `);
    const program = gl.createProgram(); gl.attachShader(program, vert); gl.attachShader(program, frag); gl.linkProgram(program); gl.deleteShader(vert); gl.deleteShader(frag);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Globe shader could not link');
    gl.useProgram(program);
    const buffer=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buffer); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const point=gl.getAttribLocation(program,'point'); gl.enableVertexAttribArray(point); gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0);
    const uniforms=['dayMap','cloudMap','nightMap'], textures=[];
    for (let i=0;i<images.length;i++){
      const texture=gl.createTexture(); textures.push(texture);
      gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,images[i]); gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1i(gl.getUniformLocation(program,uniforms[i]),i);
    }
    if(gl.getError()!==gl.NO_ERROR) throw new Error('Globe texture upload failed');
    const res=gl.getUniformLocation(program,'resolution'), clock=gl.getUniformLocation(program,'time');
    return {
      draw(t) {
        if(gl.isContextLost())return;
        const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
        const dpr=Math.min(window.devicePixelRatio||1,1.5,960/w,1120/h);
        const x=Math.max(1,Math.round(w*dpr)),y=Math.max(1,Math.round(h*dpr));
        if(canvas.width!==x||canvas.height!==y){canvas.width=x;canvas.height=y;}
        gl.viewport(0,0,x,y);gl.uniform2f(res,x,y);gl.uniform1f(clock,t%99750);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      },
      destroy(){for(const texture of textures)gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program);}
    };
  }
  let unavailable = false;
  async function init() {
    if (unavailable || reduce.matches) return;
    loading = true; const current = ++generation;
    try {
      const gl = canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
      if (!gl) { unavailable = true; return; }
      const images = await Promise.all(paths.map(image));
      if (current !== generation || gl.isContextLost()) return;
      renderer = makeRenderer(gl,images);
      renderer.draw(elapsed);
      if (!reduce.matches) earth.classList.add('is-animated');
    } catch (_) { unavailable = true; earth.classList.remove('is-animated'); }
    finally { if (current === generation) loading = false; }
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); generation++; renderer=null; loading=false; unavailable=true; earth.classList.remove('is-animated'); });
  canvas.addEventListener('webglcontextrestored', () => { unavailable=false; if(canRun())void init(); });
  toggle.addEventListener('click',()=>{paused=!paused;update();});
  if (reduce.addEventListener) reduce.addEventListener('change',update); else reduce.addListener(update);
  document.addEventListener('visibilitychange',update);
  if ('IntersectionObserver' in window) {
    const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;update();},{threshold:0.01});
    observer.observe(hero);
  }
  window.addEventListener('resize',()=>{if(renderer&&!reduce.matches)renderer.draw(elapsed);if(dust&&!reduce.matches)dust(elapsed);},{passive:true});
  window.addEventListener('pagehide',()=>{last=0;if(frame){cancelAnimationFrame(frame);frame=0;}});
  window.addEventListener('pageshow',()=>{update();});
  update();
})();
