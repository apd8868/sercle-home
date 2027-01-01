(()=>{
'use strict';
// Meteorological barbs point upwind. Round only the symbol, never the sampled wind.
window.EarthWindSymbolMath={parts:s=>parts(s),arrowLength:(s,top=30)=>s<.3?0:7+12*Math.min(1,s/top)};
function parts(speed){
 const units=Math.round(speed*3600/1852/5);
 return {flags:Math.floor(units/10),full:Math.floor(units%10/2),half:units%2};
}
function symbol(g,mode,x,y,angle,speed,south,color,top=30){
 g.save();g.translate(x,y);g.rotate(angle+(mode==='research'?Math.PI:0));
 g.lineCap='round';g.lineJoin='round';
 const segment=(a,b,c,d)=>{g.moveTo(a,b);g.lineTo(c,d)};
 const outline=()=>{g.strokeStyle='#02101ede';g.lineWidth=4;g.stroke();g.strokeStyle=color;g.lineWidth=2;g.stroke()};
 g.beginPath();
 if(mode==='learn'){
  if(speed<.3)g.arc(0,0,2,0,Math.PI*2);
  else{const len=7+12*Math.min(1,speed/top);/* linear in speed up to the top band of this level */segment(-len,0,len,0);segment(len-6,-4,len,0);g.lineTo(len-6,4)}
  outline();
 }else{
  const {flags,full,half}=parts(speed),sign=south?-1:1;
  if(!flags&&!full&&!half){g.arc(0,0,4,0,2*Math.PI);outline()}
  else{
   let end=Math.max(24,6+flags*6+(full+half)*4);
   segment(0,0,end,0);
   for(let i=0;i<flags;i++){g.moveTo(end,0);g.lineTo(end,sign*10);g.lineTo(end-5,0);g.closePath();end-=6}
   if(!flags&&!full)end-=4;
   for(let i=0;i<full;i++,end-=4)segment(end,0,end+4,sign*10);
   if(half)segment(end,0,end+2,sign*5);
   outline();g.fillStyle=color;g.fill();
  }
 }
 g.restore();
}
function install(C,viewer,host){
 const {scene,camera}=viewer,canvas=document.createElement('canvas');
 canvas.className='wind-symbols';canvas.hidden=true;canvas.setAttribute('aria-hidden','true');host.append(canvas);
 const g=canvas.getContext('2d');if(!g)return;
 let last='';
 function refresh(){
  const mode=window.PanoraeWindMode,wind=window.EarthWind,data=wind?.get(),field=data?.field;
  const w=scene.canvas.clientWidth,h=scene.canvas.clientHeight,alt=camera.positionCartographic.height;
  if(!['learn','research'].includes(mode)||!field||!window.EarthLayerControl.isOn('wind')||alt<=12000||!w||!h){
   canvas.hidden=true;last='';return;
  }
  const ratio=Math.min(2,window.devicePixelRatio||1);
  const key=[mode,w,h,ratio,data.revision,...C.Matrix4.toArray(camera.viewMatrix)].join('/');
  if(key===last)return;
  canvas.hidden=false;
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)}
  g.setTransform(ratio,0,0,ratio,0,0);g.clearRect(0,0,w,h);
  const bands=window.PanoraeWindScale(wind.level()),gap=mode==='learn'?90:73;
  const ellipsoid=scene.globe.ellipsoid;
  for(let y=h/2-Math.floor((h/2-30)/gap)*gap;y<h-28;y+=gap)
   for(let x=w/2-Math.floor((w/2-30)/gap)*gap;x<w-28;x+=gap){
    const p=camera.pickEllipsoid(new C.Cartesian2(x,y),ellipsoid);if(!p)continue;
    const loc=ellipsoid.cartesianToCartographic(p),lat=C.Math.toDegrees(loc.latitude),lon=C.Math.toDegrees(loc.longitude);
    const uv=wind.sample(lat,lon);if(!uv)continue;
    const speed=Math.hypot(uv.u,uv.v);if(!Number.isFinite(speed))continue;
    // Project the local east/north tangent, so arrows follow rotation and perspective.
    const enu=C.Transforms.eastNorthUpToFixedFrame(p,ellipsoid);
    const scale=Math.min(2000,alt*.002)/(speed||1);
    const q=C.Matrix4.multiplyByPoint(enu,new C.Cartesian3(uv.u*scale,uv.v*scale,0),new C.Cartesian3());
    const tip=C.SceneTransforms.worldToWindowCoordinates(scene,q);if(!tip)continue;
    const angle=Math.atan2(tip.y-y,tip.x-x);
    let color=bands[0][1];for(const [min,c] of bands)if(speed>=min)color=c;
    symbol(g,mode,x,y,angle,speed,lat<0,color,bands[bands.length-1][0]);
   }
  last=key;
 }
 scene.postRender.addEventListener(refresh);
 for(const event of ['earth-layer-change','earth-wind-change','panorae-wind-mode'])document.addEventListener(event,()=>{last='';scene.requestRender()});
}
window.EarthWindSymbols={parts,symbol,install};
})();
