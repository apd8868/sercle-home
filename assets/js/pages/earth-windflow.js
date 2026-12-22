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
 const COUNT=opt.count?opt.count(coarse):coarse?900:2200,TRAIL=opt.trail??10,HEIGHT=opt.height??9000,MAX_AGE=110,MIN_SPEED=opt.minSpeed??.3;
 const lines=viewer.scene.primitives.add(new C.PolylineCollection());
 const view=new C.Rectangle(),parts=[];
 const ramp=stops=>stops.map(([s,c])=>[s,C.Color.fromCssColorString(c)]);
 const surface=ramp([[0,'#5ab4e8'],[5,'#62d6e0'],[10,'#9ff0c9'],[15,'#f3e48a'],[22,'#f6b65d'],[30,'#f2785c']]);
 // Upper air: jet cores reach 60-110 m/s, so the same colours span a wider range.
 const upper=ramp([[0,'#5ab4e8'],[15,'#62d6e0'],[30,'#9ff0c9'],[45,'#f3e48a'],[60,'#f6b65d'],[75,'#f2785c'],[95,'#d45bc4']]);
 const custom=opt.ramp?ramp(opt.ramp):null;
 let colors=custom||surface;
 const colorFor=s=>{let c=colors[0][1];for(const [k,v] of colors)if(s>=k)c=v;return c;};
 let running=false,last=0,visible=0,seed=1;
 const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 function bounds(){
  const r=viewer.camera.computeViewRectangle(viewer.scene.globe.ellipsoid,view);
  let w=-180,e=180,s=-85,n=85;
  if(r&&r.north-r.south>1e-4){w=C.Math.toDegrees(r.west);e=C.Math.toDegrees(r.east);s=Math.max(-85,C.Math.toDegrees(r.south));n=Math.min(85,C.Math.toDegrees(r.north));}
  if(e<=w)e+=360;
  return {w,e,s,n};
 }
 function spawn(p,b){
  p.lat=b.s+(b.n-b.s)*rnd();p.lon=b.w+(b.e-b.w)*rnd();if(p.lon>180)p.lon-=360;
  p.age=Math.floor(rnd()*MAX_AGE);p.trail.length=0;
 }
 for(let i=0;i<COUNT;i++){
  const line=lines.add({positions:[C.Cartesian3.ZERO,C.Cartesian3.ZERO],width:opt.width??(coarse?1.8:1.6),material:C.Material.fromType('Color',{color:C.Color.WHITE.withAlpha(.8)}),show:false});
  parts.push({lat:0,lon:0,age:0,trail:[],line,speed:0});
 }
 function step(now){
  if(!running)return;
  requestAnimationFrame(step);
  if(now-last<33)return;
  const dt=Math.min(.1,(now-last)/1000);last=now;
  const field=opt.source?opt.source():window.EarthWind?.get().field,K=window.EarthWindCore;
  const h=viewer.camera.positionCartographic.height;
  const fade=Math.max(0,Math.min(1,(h-250e3)/(900e3-250e3)));
  const on=isOn()&&field&&K&&fade>0&&!document.hidden;
  if(!on){if(visible){for(const p of parts)p.line.show=false;visible=0;viewer.scene.requestRender();}return;}
  const b=bounds();if(!b)return;
  // Visual time compression scales with the view: a 10 m/s wind crosses the view in about 20 s.
  const up=!!field.level;colors=custom||(up?upper:surface);
  // Upper-level winds are about three times faster; slow the time compression to match.
  const k=opt.scale?opt.scale(field,b):(b.n-b.s)*111320/(up?600:200);
  visible=0;
  for(const p of parts){
   if(!p.trail.length||p.age++>MAX_AGE||p.lat<b.s||p.lat>b.n){spawn(p,b);}
   const w=K.sample(field,p.lat,p.lon);
   if(!w){spawn(p,b);p.line.show=false;continue;}
   const next=K.advect(p.lat,p.lon,w.u,w.v,dt,k);
   p.lat=next.lat;p.lon=next.lon;p.speed=Math.hypot(w.u,w.v);
   p.trail.push(C.Cartesian3.fromDegrees(p.lon,p.lat,HEIGHT));
   if(p.trail.length>TRAIL)p.trail.shift();
   if(p.trail.length<2||p.speed<MIN_SPEED){p.line.show=false;continue;}
   p.line.positions=p.trail;
   p.line.material.uniforms.color=colorFor(p.speed).withAlpha(.85*fade*Math.min(1,p.age/8)*(opt.alphaFor?opt.alphaFor(p.speed):1));
   p.line.show=true;visible++;
  }
  viewer.scene.requestRender();
 }
 function sync(){
  const want=isOn();
  if(want&&!running){running=true;last=performance.now();requestAnimationFrame(step);}
  else if(!want&&running){running=false;for(const p of parts)p.line.show=false;visible=0;viewer.scene.requestRender();}
 }
 sync();
 return {sync};
};
})();
