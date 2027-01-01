/* Ocean surface currents: NOAA AOML near-real-time geostrophic currents from satellite altimetry
   (daily, 1 degree, 64.5S-64.5N), read through the site's relay. Geostrophic currents leave out
   wind-driven (Ekman) and tidal flow, and are not defined near the equator, so they are labelled as
   such. Fetched only while the layer is on; refreshed every 6 hours. */
(function(){
'use strict';
let field=null,busy=false,tried=0,revision=0,failed=false,on=false;
const status=m=>document.querySelectorAll('.currents-status').forEach(e=>{e.textContent=m;e.hidden=!m;});
async function update(){
 if(busy||Date.now()-tried<6*3600000&&field)return;busy=true;tried=Date.now();failed=false;
 try{
  const r=await fetch('/api/earth-currents',{credentials:'omit',signal:AbortSignal.timeout(25000)});
  if(!r.ok)throw Error('currents '+r.status);
  field=window.EarthWindCore.parseCurrents(await r.json());revision++;failed=false;
  status('Ocean currents: NOAA AOML geostrophic (satellite altimetry) · '+field.time.slice(0,10)+' (daily analysis) · not tidal or wind-driven flow');
 }catch(e){tried=Date.now()-6*3600000+120000;if(!field){failed=true;status(window.EarthStatus?.text?.('Ocean currents','NOAA AOML',e,'retrying in 2 min')||'Ocean currents unavailable');}}
 finally{busy=false;}
}
window.EarthCurrents={
 get:()=>({field,revision}),
 // True while the layer is on and has no field because the last relay request failed (not when off or reloading).
 failed:()=>on&&failed&&!field,
 start(){on=true;void update();},
 stop(){on=false;status('');},
 // Speed and direction at a point (bilinear on the 1-degree grid), or null on land / outside.
 point(lat,lon){
  if(!field)return null;const w=window.EarthWindCore.sample(field,lat,lon);if(!w)return null;
  const speed=Math.hypot(w.u,w.v),to=(Math.atan2(w.u,w.v)*180/Math.PI+360)%360;
  return {speed,to,time:field.time};
 }
};
setInterval(()=>{if(field&&!document.hidden)void update();},3600000);
})();
