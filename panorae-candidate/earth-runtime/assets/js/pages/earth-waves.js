/* Ocean waves: NOAA WaveWatch III global wave model (0.5 degree, hourly, 77.5S-77.5N) served by
   PacIOOS ERDDAP (University of Hawai'i). The colour layer is ERDDAP's own rendering of significant
   wave height for the current hour (0-10 m, ERDDAP Rainbow2: blue low, dark red high); clicking the ocean reads
   height, peak period and direction at the nearest model cell. Model values, labelled as forecast. */
(function(){
'use strict';
const BASE='https://pae-paha.pacioos.hawaii.edu/erddap/griddap/ww3_global_lon180';
const opt={credentials:'omit',referrerPolicy:'no-referrer'};
const hour=()=>new Date(Math.floor(Date.now()/3600000)*3600000).toISOString().replace('.000','');
const enc=s=>s.replace(/\[/g,'%5B').replace(/\]/g,'%5D').replace(/\|/g,'%7C');
let layer=null,shownHour=null,busy=false,timer=null;
const status=m=>document.querySelectorAll('.waves-status').forEach(e=>{e.textContent=m;e.hidden=!m;});
async function show(C,viewer){
 const h=hour();if(busy||(layer&&h===shownHour))return;busy=true;
 try{
  const q=enc('Thgt[('+h+')][0][(-77.5):(77.5)][(-179.5):(179.5)]')+'&.colorBar='+enc('Rainbow2|C|Linear|0|10|')+'&.size='+enc('1440|620');
  const r=await fetch(BASE+'.transparentPng?'+q,{...opt,signal:AbortSignal.timeout(25000)});
  if(!r.ok)throw Error('waves '+r.status);
  // Cesium fetches blob: URLs with XHR (blocked by connect-src); a data: URL it decodes directly.
  const bmp=await createImageBitmap(await r.blob()),cv=document.createElement('canvas');cv.width=bmp.width;cv.height=bmp.height;cv.getContext('2d').drawImage(bmp,0,0);
  const provider=await C.SingleTileImageryProvider.fromUrl(cv.toDataURL('image/png'),{rectangle:C.Rectangle.fromDegrees(-179.75,-77.75,179.75,77.75),credit:new C.Credit('Waves: NOAA WaveWatch III via PacIOOS ERDDAP · '+h.slice(0,13).replace('T',' ')+':00 UTC (model forecast)')});
  const l=viewer.imageryLayers.addImageryProvider(provider);l.alpha=.72;
  if(layer)viewer.imageryLayers.remove(layer,true);
  layer=l;shownHour=h;
  status('Waves: NOAA WaveWatch III model · significant height '+h.slice(0,13).replace('T',' ')+':00 UTC (forecast) · colour 0 m blue to 10 m dark red');
  viewer.scene.requestRender();
 }catch(e){if(!layer)status(window.EarthStatus?.text?.('Ocean waves','PacIOOS WaveWatch III',e)||'Wave data unavailable');}
 finally{busy=false;}
}
window.EarthWaves={
 async sync(C,viewer,on){
  clearInterval(timer);timer=null;
  if(on){timer=setInterval(()=>{if(!document.hidden)void show(C,viewer);},600000);return show(C,viewer);}
  if(layer){viewer.imageryLayers.remove(layer,true);layer=null;shownHour=null;viewer.scene.requestRender();}
  status('');
 },
 // Height (m), peak period (s) and direction the waves come from (deg) at the nearest model cell.
 async point(lat,lon){
  if(Math.abs(lat)>77.75)return null;
  const h=hour(),at='[('+h+')][0][('+lat.toFixed(3)+')][('+(((lon+180)%360+360)%360-180).toFixed(3)+')]';
  const r=await fetch(BASE+'.csv0?'+['Thgt','Tper','Tdir'].map(v=>enc(v+at)).join(','),{...opt,signal:AbortSignal.timeout(15000)});
  if(!r.ok)return null;
  const f=(await r.text()).trim().split(',');if(f.length<7)return null;
  const [time,,glat,glon,hgt,per,dir]=f,v={time,lat:+glat,lon:+glon,height:+hgt,period:+per,from:+dir};
  return Number.isFinite(v.height)?v:null;
 }
};
})();
