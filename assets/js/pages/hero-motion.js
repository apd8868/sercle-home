/* Decorative homepage motion. All imagery is local; the existing static globe is the fallback. */
(function () {
  'use strict';
  const hero = document.querySelector('.hero');
  const earth = hero && hero.querySelector('.hero-earth');
  const canvas = earth && earth.querySelector('.hero-globe');
  const toggle = hero && hero.querySelector('.hero-motion-toggle');
  if (!hero || !earth || !canvas || !toggle) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const nebulaCanvas = hero.querySelector('.hero-nebula');
  let nebula = null, nebulaUnavailable = false, lastNebula = -1;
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
      if (nebula && elapsed-lastNebula >= 1/16) {nebula.draw(elapsed);lastNebula=elapsed;}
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
      if (!nebula && !nebulaUnavailable) initNebula();
      if (renderer) { renderer.draw(elapsed); earth.classList.add('is-animated'); }
      if (!frame) { last = 0; frame = requestAnimationFrame(tick); }
    } else if (frame) { cancelAnimationFrame(frame); frame = 0; last = 0; }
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
  // A low-resolution, layered gaseous field: flowing noise rather than a sliding photograph.
  function initNebula() {
    if (!nebulaCanvas || reduce.matches) {nebulaUnavailable=true;return;}
    try {
      const gl=nebulaCanvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
      if(!gl){nebulaUnavailable=true;return;}
      const vert=shader(gl,gl.VERTEX_SHADER,'attribute vec2 point; void main(){gl_Position=vec4(point,0.0,1.0);}');
      const precision=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT).precision?'highp':'mediump';
      const frag=shader(gl,gl.FRAGMENT_SHADER,'precision '+precision+' float;\n'+`
        uniform vec2 resolution;
        uniform float time;
        float hash(vec2 p) {
          vec3 p3=fract(vec3(p.xyx)*.1031);
          p3+=dot(p3,p3.yzx+33.33);
          return fract((p3.x+p3.y)*p3.z);
        }
        float noise(vec2 p) {
          vec2 i=floor(p), f=fract(p);
          f=f*f*(3.0-2.0*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
        }
        float fbm(vec2 p) {
          float n=0.0,a=.55;
          mat2 rot=mat2(.8,.6,-.6,.8);
          for(int i=0;i<4;i++){n+=a*noise(p);p=rot*p*2.03+vec2(13.1,7.3);a*=.49;}
          return n;
        }
        void main() {
          vec2 uv=gl_FragCoord.xy/resolution;
          float aspect=resolution.x/resolution.y;
          float t=time*.035;
          vec2 p=vec2((uv.x-.56)*aspect,uv.y-.5);
          float veil=fbm(p*2.9+vec2(t*.17,-t*.10));
          vec2 warp=vec2(fbm(p*2.3+vec2(t*.24,4.5)),fbm(p*2.4+vec2(9.2,-t*.21)));
          vec2 q=p+1.05*(warp-.5);
          float billows=fbm(q*5.1+vec2(-t*.62,t*.18));
          float dust=fbm(q*10.0+vec2(t*.38,-t*.13)+billows*1.7);
          float ridge=1.0-abs(2.0*billows-1.0);
          float thread=pow(clamp(ridge,0.0,1.0),3.2)*smoothstep(.24,.79,dust);
          float curve=.53+.22*sin((uv.x-.63)*3.5)+.09*(veil-.5);
          float band=exp(-pow((uv.y-curve)/.32,2.0));
          float envelope=band*smoothstep(.03,.53,uv.x)*(1.0-.22*smoothstep(.91,1.0,uv.x));
          float density=smoothstep(.29,.79,billows+.16*veil)*envelope;
          vec3 violet=vec3(.26,.17,.48), blue=vec3(.13,.31,.56), teal=vec3(.12,.45,.53);
          vec3 color=mix(violet,blue,smoothstep(.18,.75,veil));
          color=mix(color,teal,smoothstep(.48,.82,dust)*.65);
          color+=vec3(.28,.34,.50)*thread;
          float alpha=clamp((density*.70+thread*envelope*.23),0.0,.63);
          gl_FragColor=vec4(color,alpha);
        }
      `);
      const program=gl.createProgram();gl.attachShader(program,vert);gl.attachShader(program,frag);gl.linkProgram(program);gl.deleteShader(vert);gl.deleteShader(frag);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Nebula shader could not link');
      gl.useProgram(program);
      const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
      const point=gl.getAttribLocation(program,'point');gl.enableVertexAttribArray(point);gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0);
      const res=gl.getUniformLocation(program,'resolution'),clock=gl.getUniformLocation(program,'time');
      nebula={draw(t){
        if(gl.isContextLost())return;
        const w=nebulaCanvas.clientWidth,h=nebulaCanvas.clientHeight;if(!w||!h)return;
        const scale=Math.min(.65,560/w,340/h);
        const x=Math.max(1,Math.round(w*scale)),y=Math.max(1,Math.round(h*scale));
        if(nebulaCanvas.width!==x||nebulaCanvas.height!==y){nebulaCanvas.width=x;nebulaCanvas.height=y;}
        gl.viewport(0,0,x,y);gl.uniform2f(res,x,y);gl.uniform1f(clock,t);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      }};
      nebula.draw(elapsed);hero.classList.add('nebula-ready');
    } catch (_) {nebulaUnavailable=true;nebula=null;hero.classList.remove('nebula-ready');}
  }
  if(nebulaCanvas){
    nebulaCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();nebula=null;nebulaUnavailable=true;hero.classList.remove('nebula-ready');});
    nebulaCanvas.addEventListener('webglcontextrestored',()=>{nebulaUnavailable=false;if(canRun())initNebula();});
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
  window.addEventListener('resize',()=>{if(renderer&&!reduce.matches)renderer.draw(elapsed);if(nebula&&!reduce.matches)nebula.draw(elapsed);},{passive:true});
  window.addEventListener('pagehide',()=>{last=0;if(frame){cancelAnimationFrame(frame);frame=0;}});
  window.addEventListener('pageshow',()=>{update();});
  update();
})();
