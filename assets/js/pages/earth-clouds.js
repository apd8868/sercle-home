/* Live clouds: geostationary infrared from NASA GIBS (GOES-East, GOES-West, Himawari; a new image
   every 10 minutes, typically 20-40 minutes behind real time). Each tile's colour-mapped brightness
   temperature is compared with the NOAA GFS model surface temperature; only pixels clearly colder
   than the surface are drawn as cloud. There is no geostationary coverage here for Europe, Africa
   and the western Indian Ocean, and that gap is stated rather than filled with old imagery. */
(function(){
'use strict';
const GIBS='https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/';
const COLORMAP='https://gibs.earthdata.nasa.gov/colormaps/v1.3/Clean_Longwave_Infrared_Window_Band.xml';
const TSFC='https://pae-paha.pacioos.hawaii.edu/erddap/griddap/ncep_global.csv0?tmpsfc';
// Usable disk of each satellite (degrees), away from the limb.
// Beyond about 60 degrees from the sub-satellite point the slant view reads colder than the
// scene, which would show as false cloud, so each disk is cut there and feathered over 8 degrees.
const SATS=[
 {id:'GOES-West_ABI_Band13_Clean_Infrared',name:'GOES-West',disk:[160,-60,286,60]},
 {id:'GOES-East_ABI_Band13_Clean_Infrared',name:'GOES-East',disk:[-136,-60,-14,60]},
 {id:'Himawari_AHI_Band13_Clean_Infrared',name:'Himawari',disk:[80,-60,202,60]}
];
const FEATHER=8;
// Split a disk that crosses the antimeridian into Cesium rectangles.
const rects=([w,s,e,n])=>e<=180?[[w,s,e,n]]:w>=180?[[w-360,s,e-360,n]]:[[w,s,180,n],[-180,s,e-360,n]];
const opts={credentials:'omit',referrerPolicy:'no-referrer'};
const get=(u,type='text')=>fetch(u,{...opts,signal:AbortSignal.timeout(30000)}).then(r=>r.ok?r[type]():Promise.reject(Error(String(r.status))));
window.EarthClouds=function(C,viewer){
 const K=window.EarthCloudsCore;
 let lut=null,tsfc=null,layers=[],times={},onChange=()=>{};
 async function latest(id){
  const d=new Date(),day=s=>s.toISOString().slice(0,10);
  const from=day(new Date(d-86400000))+'T00:00:00Z',to=day(d)+'T23:59:59Z';
  const xml=await get(GIBS+'1.0.0/'+id+'/default/GoogleMapsCompatible_Level6/all/'+from+'--'+to+'.xml');
  const doms=[...xml.matchAll(/<Domain>([^<]+)<\/Domain>/g)].map(m=>m[1]).join(',').split(',').filter(Boolean);
  const last=doms.map(s=>s.split('/')).filter(p=>p.length>=2).map(p=>p[1]).sort().pop();
  if(!last||!/T\d\d:\d\d/.test(last))throw Error('no time');
  return last.replace(/\.\d+Z$/,'Z');
 }
 async function surfaceTemps(){
  const t=new Date(Math.floor(Date.now()/10800000)*10800000).toISOString().replace('.000','');
  for(const tt of [t,new Date(Date.parse(t)-10800000).toISOString().replace('.000','')]){
   try{const f=K.parseScalarCsv0(await get(TSFC+'%5B('+tt+')%5D%5B(90):4:(-90)%5D%5B(0):4:(359.5)%5D'));for(let i=0;i<f.v.length;i++)f.v[i]-=273.15;return f;}catch(_){}
  }
  return null;
 }
 function process(img,x,y,z,disk){
  const c=document.createElement('canvas');c.width=c.height=256;
  const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,256,256);
  const im=ctx.getImageData(0,0,256,256),d=im.data;
  for(let py=0;py<256;py++){
   let ts=NaN,edge=0;
   for(let px=0;px<256;px++){
    const i=(py*256+px)*4;
    if(d[i+3]===0){continue;}
    if((px&1)===0){const p=K.pixelLatLon(z,x,y,px,py);ts=tsfc?K.sampleScalar(tsfc,p.lat,p.lon):NaN;edge=K.edgeWeight(p.lat,p.lon,disk,FEATHER);}
    const bt=K.brightness(lut,d[i],d[i+1],d[i+2]);
    const a=K.cloudAlpha(bt,ts)*edge;
    // Colder (higher) tops are brighter white; thin or low tops a little grey.
    const v=Math.round(205+50*Math.max(0,Math.min(1,(-bt-10)/50)));
    d[i]=d[i+1]=d[i+2]=v;d[i+3]=Math.round(255*a);
   }
  }
  ctx.putImageData(im,0,0);
  return c;
 }
 function provider(sat,time,rect){
  const disk=sat.disk;
  const p=new C.UrlTemplateImageryProvider({url:GIBS+sat.id+'/default/'+time+'/GoogleMapsCompatible_Level6/{z}/{y}/{x}.png',tilingScheme:new C.WebMercatorTilingScheme(),maximumLevel:6,rectangle:C.Rectangle.fromDegrees(...rect),credit:new C.Credit('Clouds: '+sat.name+' infrared via NASA GIBS, '+time.slice(0,16).replace('T',' ')+' UTC; surface temperature NOAA GFS')});
  const base=p.requestImage.bind(p);
  p.requestImage=(x,y,level,request)=>{const r=base(x,y,level,request);return r&&r.then(img=>process(img,x,y,level,disk));};
  return p;
 }
 async function refresh(){
  if(document.hidden)return;
  try{
   if(!lut)lut=K.buildLut(K.parseColormap(await get(COLORMAP)));
   const nt=await surfaceTemps();if(nt)tsfc=nt;
   const found=await Promise.all(SATS.map(s=>latest(s.id).catch(()=>null)));
   if(!found.some(Boolean))throw Error('no imagery');
   const changed=SATS.some((s,i)=>found[i]&&found[i]!==times[s.id]);
   if(!changed&&layers.length)return;
   const next=[];
   SATS.forEach((s,i)=>{if(!found[i])return;times[s.id]=found[i];for(const r of rects(s.disk))next.push(viewer.imageryLayers.addImageryProvider(provider(s,found[i],r)));});
   for(const l of layers)viewer.imageryLayers.remove(l,true);
   layers=next;onChange(layers,status());
  }catch(e){onChange(layers,status(e));}
 }
 function status(err){
  const t=Object.entries(times);
  if(!t.length)return err?'Live clouds unavailable':'';
  const oldest=t.map(([,v])=>v).sort()[0];
  return 'Clouds: GOES · Himawari infrared · '+oldest.slice(11,16)+' UTC · no live coverage over Europe and Africa'+(tsfc?'':' · deep cloud only');
 }
 return {
  start(cb){onChange=cb;void refresh();setInterval(refresh,600000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});},
  layers:()=>layers
 };
};
})();
