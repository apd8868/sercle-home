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
// Sub-satellite longitudes; each image is used to 60 degrees from that point (see diskWeight).
const SATS=[
 {id:'GOES-West_ABI_Band13_Clean_Infrared',name:'GOES-West',sub:-137.2},
 {id:'GOES-East_ABI_Band13_Clean_Infrared',name:'GOES-East',sub:-75.2},
 {id:'Himawari_AHI_Band13_Clean_Infrared',name:'Himawari',sub:140.7}
].map(s=>{const w=((s.sub-60+540)%360)-180;return {...s,disk:[w,-60,w+120,60]};});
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
 function process(img,x,y,z,sub){
  const c=document.createElement('canvas');c.width=c.height=256;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  // Cesium decodes imagery as an ImageBitmap already flipped vertically (and leaves bitmaps
  // unflipped on upload), so un-flip it here to match tile rows to latitudes, and flip back below.
  const bitmap=typeof ImageBitmap!=='undefined'&&img instanceof ImageBitmap;
  if(bitmap){ctx.translate(0,256);ctx.scale(1,-1);}
  ctx.drawImage(img,0,0,256,256);ctx.setTransform(1,0,0,1,0,0);
  const im=ctx.getImageData(0,0,256,256),d=im.data;
  const A=new Float32Array(65536),V=new Uint8Array(65536);
  for(let py=0;py<256;py++){
   let ts=NaN,edge=0;
   for(let px=0;px<256;px++){
    const k=py*256+px,i=k*4;
    if(d[i+3]===0)continue;
    if((px&1)===0){const p=K.pixelLatLon(z,x,y,px,py);ts=tsfc?K.sampleScalar(tsfc,p.lat,p.lon):NaN;edge=K.diskWeight(p.lat,p.lon,sub);}
    const bt=K.brightnessAt(lut,d,i,256);
    A[k]=K.cloudAlpha(bt,ts)*edge;
    // Colder (higher) tops are brighter white; thin or low tops a little grey.
    V[k]=Math.round(205+50*Math.max(0,Math.min(1,(-bt-10)/50)));
   }
  }
  K.closeAlpha(A,256,256);
  for(let k=0;k<65536;k++){const i=k*4;d[i]=d[i+1]=d[i+2]=V[k]||235;d[i+3]=Math.round(255*A[k]);}
  ctx.putImageData(im,0,0);
  if(!bitmap)return c;
  const o=document.createElement('canvas');o.width=o.height=256;const g=o.getContext('2d');g.translate(0,256);g.scale(1,-1);g.drawImage(c,0,0);
  return createImageBitmap(o);
 }
 function provider(sat,time,rect){
  const sub=sat.sub;
  const p=new C.UrlTemplateImageryProvider({url:GIBS+sat.id+'/default/'+time+'/GoogleMapsCompatible_Level6/{z}/{y}/{x}.png',tilingScheme:new C.WebMercatorTilingScheme(),maximumLevel:6,rectangle:C.Rectangle.fromDegrees(...rect),credit:new C.Credit('Clouds: '+sat.name+' infrared via NASA GIBS, '+time.slice(0,16).replace('T',' ')+' UTC; surface temperature NOAA GFS')});
  const base=p.requestImage.bind(p);
  p.requestImage=(x,y,level,request)=>{const r=base(x,y,level,request);return r&&r.then(img=>process(img,x,y,level,sub));};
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
  return 'Clouds: GOES · Himawari infrared · '+oldest.slice(11,16)+' UTC · cold cloud tops only, no live coverage over Europe and Africa'+(tsfc?'':' · deep cloud only');
 }
 return {
  start(cb){onChange=cb;void refresh();setInterval(refresh,600000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});},
  layers:()=>layers
 };
};
})();
