/* Earth wind flow: particles advected through the NOAA GFS 10 m wind field (EarthWind), drawn as
   short trails over the visible part of the globe. Every motion comes from the model field; with
   no field loaded nothing moves. Runs only while the layer is on, the page is visible and the
   camera is above city scale. */
(function(){
'use strict';
/* Options (all optional) let the same renderer draw another u/v field, e.g. ocean currents:
   source() -> field, ramp [[speed,css]], scale(field,b) -> time compression, minSpeed, height, count,
   trail (points), width (px), alphaFor(speed) -> 0..1. */
window.EarthWindFlow=function(C,viewer,isOn,opt={}){
 const coarse=matchMedia('(pointer:coarse)').matches;
 const COUNT=opt.count?opt.count(coarse):coarse?900:2200,TRAIL=opt.trail??(opt.source?10:16),HEIGHT=opt.height??9000,MAX_AGE=110,MIN_SPEED=opt.minSpeed??.3;
 const lines=viewer.scene.primitives.add(window.EarthFlowLines(C,COUNT,TRAIL,opt.width??(coarse?1.8:1.6)));
 const view=new C.Rectangle(),parts=[];
 const ramp=stops=>stops.map(([s,c,width=1])=>[s,C.Color.fromCssColorString(c),width]);
 const surface=ramp(window.PanoraeWindScale(10)),upper=ramp(window.PanoraeWindScale(250));
 const custom=opt.ramp?ramp(opt.ramp):null;
 const wind=!opt.source;
 if(wind)window.EarthWindRamp=window.PanoraeWindScale;
 let colors=custom||surface,previous;
 const colorFor=s=>{let c=colors[0];for(const stop of colors)if(s>=stop[0])c=stop;return c;};
 let running=false,raf,last=0,visible=0,seed=1;
 const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 function bounds(){
  const r=viewer.camera.computeViewRectangle(viewer.scene.globe.ellipsoid,view);
  let w=-180,e=180,s=-85,n=85;
  if(r&&r.north-r.south>1e-4){w=C.Math.toDegrees(r.west);e=C.Math.toDegrees(r.east);s=Math.max(-85,C.Math.toDegrees(r.south));n=Math.min(85,C.Math.toDegrees(r.north));}
  if(e<=w)e+=360;
  return {w,e,s,n};
 }
 function spawn(p,b){
  // Uniform in sin(lat): equal seeds per unit area at every latitude (uniform lat/lon would crowd the poles).
 const s0=Math.sin(b.s*Math.PI/180),s1=Math.sin(b.n*Math.PI/180);p.lat=Math.asin(s0+(s1-s0)*rnd())*180/Math.PI;p.lon=b.w+(b.e-b.w)*rnd();if(p.lon>180)p.lon-=360;
  p.age=Math.floor(rnd()*MAX_AGE);p.trail.length=0;p.times.length=0;
 }
 for(let i=0;i<COUNT;i++){
  parts.push({lat:0,lon:0,age:0,trail:[],times:[],speed:0});
 }
 function step(now){
  if(!running)return;
  raf=requestAnimationFrame(step);
  if(now-last<33)return;
  const dt=Math.min(.1,(now-last)/1000);last=now;
  const field=opt.source?opt.source():window.EarthWind?.get().field,K=window.EarthWindCore;
  const h=viewer.camera.positionCartographic.height;
  const fade=Math.max(0,Math.min(1,wind?(h-12000)/28000:(h-250e3)/650e3));
  const mode=window.PanoraeWindMode;
  const on=(!wind||mode!=='research')&&isOn()&&field&&K&&fade>0&&!document.hidden;
  if(!on){if(wind)previous=null;if(visible){lines.begin();lines.end();visible=0;viewer.scene.requestRender();}return;}
  if(wind&&previous!==field){previous=field;for(const p of parts)p.trail.length=p.times.length=0;}
  const b=bounds();if(!b)return;
  // Compress model time uniformly within each level group, preserving local speed ratios.
  const up=!!field.level;colors=custom||(up?upper:surface);
  // Upper-level winds are about three times faster; slow the time compression to match.
  const k=opt.scale?opt.scale(field,b):(b.n-b.s)*111320/(wind?(up?400:140):(up?600:200));
  visible=0;lines.begin();
  for(const p of parts){
   if(!p.trail.length||p.age++>MAX_AGE||p.lat<b.s||p.lat>b.n||(wind&&((p.lon-b.w+360)%360)>b.e-b.w)){spawn(p,b);}
   const w=K.sample(field,p.lat,p.lon);
   if(!w){spawn(p,b);continue;}
   const next=K.advect(p.lat,p.lon,w.u,w.v,dt,k);
   p.lat=next.lat;p.lon=next.lon;p.speed=Math.hypot(w.u,w.v);
   p.trail.push(C.Cartesian3.fromDegrees(p.lon,p.lat,HEIGHT));
   // A fixed time window keeps length tied to speed even when frames slow down.
   if(wind){
    const life=mode==='learn'?320:460;
    while(p.trail.length>1&&now-p.times[0]>life){p.trail.shift();p.times.shift()}
    p.times.push(now);
   }
   if(p.trail.length>TRAIL){p.trail.shift();if(wind)p.times.shift()}
   if(p.trail.length<2||p.speed<MIN_SPEED)continue;
   const [,c,width]=colorFor(p.speed);
   lines.add(p.trail,c.red,c.green,c.blue,c.alpha*(wind?Math.min(1,.55+.23*width):.85)*fade*Math.min(1,p.age/8)*(opt.alphaFor?opt.alphaFor(p.speed):1),wind,wind?width:1);
   visible++;
  }
  lines.end();viewer.scene.requestRender();
 }
 function sync(){
  const want=isOn();
  if(want&&!running){running=true;last=performance.now();raf=requestAnimationFrame(step);}
  else if(!want&&running){running=false;cancelAnimationFrame(raf);previous=null;lines.begin();lines.end();visible=0;viewer.scene.requestRender();}
 }
 sync();
 return {sync};
};
})();
