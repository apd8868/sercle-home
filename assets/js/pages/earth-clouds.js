/* Live clouds: geostationary infrared from NASA GIBS (GOES-East, GOES-West, Himawari; a new image
   every 10 minutes, typically 20-40 minutes behind real time). Each tile's colour-mapped brightness
   temperature is compared with the NOAA GFS model surface temperature; only pixels clearly colder
   than the surface are drawn as cloud. There is no geostationary coverage here for Europe, Africa
   and the western Indian Ocean in GIBS; there EUMETSAT Meteosat 0-degree SEVIRI infrared 10.8 um
   (every 15 minutes, EUMETView WMS; an Advanced Image Product, Core, CC BY 4.0 under the EUMETSAT Data
   Policy Art. 4-6: 'Contains modified EUMETSAT Meteosat data') goes through the same temperature test,
   its grey scale mapped to brightness temperature by a fit to GOES-East (meteosatIrBt), so the cloud
   look matches across the junction; faded out beyond 50-60 degrees from 0 E like the other disks. Between that disk and Himawari (about 60-80 E:
   Arabian Sea, western India, central Indian Ocean) the Meteosat Indian Ocean service (IODC, 45.5 E, same
   SEVIRI channel, EUMETView layer and fit) fills only what no other disk covers (fillWeight). The newest
   daily NASA MODIS Aqua cloud-top temperature (about 13:30 local solar time) fills only the polar
   regions beyond every geostationary view, labelled as delayed. */
(function(){
'use strict';
const GIBS='https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/';
const COLORMAP='https://gibs.earthdata.nasa.gov/colormaps/v1.3/Clean_Longwave_Infrared_Window_Band.xml';
const MODIS='MODIS_Aqua_Cloud_Top_Temp_Day';
const MODIS_COLORMAP='https://gibs.earthdata.nasa.gov/colormaps/v1.3/MODIS_Cloud_Top_Temp.xml';
const GAP=[-180,-85.05,180,85.05];
const EUMV='https://view.eumetsat.int/geoserver/';
const MSG={name:'Meteosat',sub:0,layer:'msg_fes:ir108',disk:[-60,-60,60,60]};
const IODC={name:'Meteosat IODC',sub:45.5,layer:'msg_iodc:ir108',disk:[-14.5,-60,105.5,60]};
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
 let lut=null,tsfc=null,layers=[],times={},onChange=()=>{},ctt=null,modisDay=null,msgTime=null,iodcTime=null;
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
  const t=new Date(Math.round(Date.now()/10800000)*10800000).toISOString().replace('.000','');
  for(const tt of [t,new Date(Date.parse(t)-10800000).toISOString().replace('.000','')]){
   try{const f=K.parseScalarCsv0(await get(TSFC+'%5B('+tt+')%5D%5B(90):4:(-90)%5D%5B(0):4:(359.5)%5D'));for(let i=0;i<f.v.length;i++)f.v[i]-=273.15;return f;}catch(_){}
  }
  return null;
 }
 function process(img,x,y,z,sub,btOf=(d,i)=>K.brightnessAt(lut,d,i,256),weightOf=(lat,lon)=>K.diskWeight(lat,lon,sub)){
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
    if((px&1)===0){const p=K.pixelLatLon(z,x,y,px,py);ts=tsfc?K.sampleScalar(tsfc,p.lat,p.lon):NaN;edge=weightOf(p.lat,p.lon);}
    const bt=btOf(d,i);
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
 // MODIS tiles are already cloud-masked (clear sky transparent). Drawn only where no
 // geostationary disk in use reaches (a satellite never found leaves its area to MODIS), blending across the disk edge.
 function processModis(img,x,y,z){
  const c=document.createElement('canvas');c.width=c.height=256;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  const bitmap=typeof ImageBitmap!=='undefined'&&img instanceof ImageBitmap;
  if(bitmap){ctx.translate(0,256);ctx.scale(1,-1);}
  ctx.drawImage(img,0,0,256,256);ctx.setTransform(1,0,0,1,0,0);
  const im=ctx.getImageData(0,0,256,256),d=im.data,subs=[...SATS.filter(s=>times[s.id]).map(s=>s.sub),...(msgTime?[MSG.sub]:[]),...(iodcTime?[IODC.sub]:[])];
  let gw=0;
  for(let py=0;py<256;py++)for(let px=0;px<256;px++){
   const i=(py*256+px)*4;
   if((px&3)===0){const p=K.pixelLatLon(z,x,y,px,py);gw=K.gapWeight(p.lat,p.lon,subs);}
   if(d[i+3]===0||gw<=0){d[i+3]=0;continue;}
   const k=K.valueFromPixel(ctt,d[i],d[i+1],d[i+2]);
   d[i]=d[i+1]=d[i+2]=Number.isFinite(k)?Math.round(205+50*Math.max(0,Math.min(1,(270-k)/50))):235;
   d[i+3]=Math.round(255*K.modisAlpha(k)*gw);
  }
  ctx.putImageData(im,0,0);
  if(!bitmap)return c;
  const o=document.createElement('canvas');o.width=o.height=256;const g=o.getContext('2d');g.translate(0,256);g.scale(1,-1);g.drawImage(c,0,0);
  return createImageBitmap(o);
 }
 // Newest Meteosat infrared time from the layer's own small capabilities document.
 async function latestMsg(layer=MSG.layer){
  const xml=await get(EUMV+layer.replace(':','/')+'/ows?service=WMS&version=1.3.0&request=GetCapabilities');
  const m=/<Dimension name="time"[^>]*>([^<]+)<\/Dimension>/.exec(xml);if(!m)throw Error('no time');
  // Comma list of times and/or ranges (one range per archive gap), items trimmed; the latest end wins.
  let last=null;for(const item of m[1].split(',')){const x=item.trim(),end=(x.includes('/')?x.split('/')[1]:x).trim();if(/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(end)&&Number.isFinite(Date.parse(end))&&(!last||Date.parse(end)>Date.parse(last)))last=end;}
  if(!last)throw Error('bad time');
  return last.replace(/\.\d+Z$/,'Z');
 }
 function msgProvider(time){
  const p=new C.WebMapServiceImageryProvider({url:EUMV+'ows',layers:MSG.layer,parameters:{format:'image/png',transparent:true,styles:'',time},tilingScheme:new C.WebMercatorTilingScheme(),maximumLevel:6,rectangle:C.Rectangle.fromDegrees(...MSG.disk),credit:new C.Credit('Clouds over Europe and Africa: contains modified EUMETSAT Meteosat data 2026 (SEVIRI infrared 10.8 µm, '+time.slice(0,16).replace('T',' ')+' UTC, CC BY 4.0)')});
  const base=p.requestImage.bind(p);
  p.requestImage=(x,y,level,request)=>{const r=base(x,y,level,request);return r&&r.then(img=>process(img,x,y,level,MSG.sub,(d,i)=>K.meteosatIrBt(d[i])));};
  return p;
 }
 // Indian Ocean Meteosat: same pipeline, weighted by fillWeight against every other disk drawn now.
 function iodcProvider(time,others){
  const p=new C.WebMapServiceImageryProvider({url:EUMV+'ows',layers:IODC.layer,parameters:{format:'image/png',transparent:true,styles:'',time},tilingScheme:new C.WebMercatorTilingScheme(),maximumLevel:6,rectangle:C.Rectangle.fromDegrees(...IODC.disk),credit:new C.Credit('Clouds over the Indian Ocean: contains modified EUMETSAT Meteosat data 2026 (Meteosat IODC SEVIRI infrared 10.8 µm, '+time.slice(0,16).replace('T',' ')+' UTC, CC BY 4.0)')});
  const base=p.requestImage.bind(p);
  p.requestImage=(x,y,level,request)=>{const r=base(x,y,level,request);return r&&r.then(img=>process(img,x,y,level,IODC.sub,(d,i)=>K.meteosatIrBt(d[i]),(lat,lon)=>K.fillWeight(lat,lon,IODC.sub,others)));};
  return p;
 }
 function modisProvider(day){
  const p=new C.UrlTemplateImageryProvider({url:GIBS+MODIS+'/default/'+day+'/GoogleMapsCompatible_Level6/{z}/{y}/{x}.png',tilingScheme:new C.WebMercatorTilingScheme(),maximumLevel:6,rectangle:C.Rectangle.fromDegrees(...GAP),credit:new C.Credit('NASA MODIS Aqua cloud-top temperature via NASA GIBS · '+day+' (daily)')});
  const base=p.requestImage.bind(p);
  p.requestImage=(x,y,level,request)=>{const r=base(x,y,level,request);return r&&r.then(img=>processModis(img,x,y,level));};
  return p;
 }
 // Aqua crosses the gap (30W-100E) around 06:00-14:00 UTC; take the newest UTC day whose pass
 // over it is complete.
 const modisDate=()=>new Date(Date.now()-15*3600000).toISOString().slice(0,10);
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
   const [found,mt,it]=await Promise.all([Promise.all(SATS.map(s=>latest(s.id).catch(()=>null))),latestMsg().catch(()=>null),latestMsg(IODC.layer).catch(()=>null)]);
   // GIBS back-end nodes answer DescribeDomains with different newest times (GOES-East 10:30, 10:00,
   // 10:20 within a minute, 2026-12-24), so only move a satellite forward in time, never back. A satellite
   // whose lookup failed keeps its last image (the status shows the oldest time in use) instead of vanishing.
   for(let i=0;i<SATS.length;i++){const was=times[SATS[i].id];if(was&&(!found[i]||found[i]<was))found[i]=was;}
   const mtNew=!mt?msgTime:msgTime&&mt<msgTime?msgTime:mt,itNew=!it?iodcTime:iodcTime&&it<iodcTime?iodcTime:it;
   if(!found.some(Boolean)&&!mtNew&&!itNew)throw Error('no imagery');
   if(!ctt)ctt=await get(MODIS_COLORMAP).then(x=>K.parseRangeColormap(x,'Cloud Top Temperature')).catch(()=>null);
   const day=ctt?modisDate():null;
   const changed=SATS.some((s,i)=>found[i]&&found[i]!==times[s.id])||day!==modisDay||mtNew!==msgTime||itNew!==iodcTime;
   if(!changed&&layers.length)return;
   const next=[];
   msgTime=mtNew;iodcTime=itNew;modisDay=day;if(day)next.push(viewer.imageryLayers.addImageryProvider(modisProvider(day)));
   if(mtNew)next.push(viewer.imageryLayers.addImageryProvider(msgProvider(mtNew)));
   if(itNew)next.push(viewer.imageryLayers.addImageryProvider(iodcProvider(itNew,[...SATS.filter((s,i)=>found[i]).map(s=>s.sub),...(mtNew?[MSG.sub]:[])])));
   SATS.forEach((s,i)=>{if(!found[i])return;times[s.id]=found[i];for(const r of rects(s.disk))next.push(viewer.imageryLayers.addImageryProvider(provider(s,found[i],r)));});
   for(const l of layers)viewer.imageryLayers.remove(l,true);
   layers=next;onChange(layers,status());
  }catch(e){onChange(layers,status(e));}
 }
 function status(err){
  const t=Object.entries(times);
  if(!t.length&&!msgTime&&!iodcTime)return err?'Live clouds unavailable':'';
  const oldest=t.map(([,v])=>v).sort()[0];
  return 'Clouds: '+(oldest?'GOES · Himawari infrared · '+oldest.slice(11,16)+' UTC'+(tsfc?'':' · deep cloud only'):'GOES · Himawari unavailable')+' · Europe, Africa: '+(msgTime?'EUMETSAT Meteosat infrared 10.8 µm '+msgTime.slice(11,16)+' UTC (contains modified EUMETSAT Meteosat data, CC BY 4.0)':'Meteosat unavailable')+' · Indian Ocean: '+(iodcTime?'EUMETSAT Meteosat IODC infrared 10.8 µm '+iodcTime.slice(11,16)+' UTC':'Meteosat IODC unavailable')+' · polar: '+(modisDay?'NASA MODIS daily pass '+modisDay+' (delayed)':'no coverage');
 }
 return {
  start(cb){onChange=cb;void refresh();setInterval(refresh,600000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});},
  layers:()=>layers
 };
};
})();
