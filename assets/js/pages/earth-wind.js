/* NOAA GFS model weather (NCEP Global Forecast System, 0.5 degree, 3-hourly) from the PacIOOS
   ERDDAP mirror (University of Hawaii). The upwell.pfeg.noaa.gov endpoint redirects there, and the
   browser refuses that redirect, so the mirror is used directly. These are model values valid at
   the stated time, not observations. Never substitute invented winds. */
(function(){
'use strict';
const ERDDAP='https://pae-paha.pacioos.hawaii.edu/erddap/griddap/ncep_global';
const K=()=>window.EarthWindCore;
let field=null,revision=0,busy=false,tried='';
const status=msg=>document.querySelectorAll('.wind-status').forEach(el=>el.textContent=msg);
const slot=(offsetSlots=0)=>new Date((Math.floor(Date.now()/10800000)-offsetSlots)*10800000).toISOString().replace('.000','');
const get=url=>fetch(url,{signal:AbortSignal.timeout(30000),credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>r.ok?r.text():Promise.reject(Error('wind HTTP '+r.status)));
async function update(){
 if(busy||document.hidden||!K())return;
 const now=slot();if(field?.time===now||tried===now)return;
 busy=true;tried=now;
 // 1 degree on desktop, 1.5 degrees on touch devices (about 600 kB and 270 kB gzip).
 const s=matchMedia('(pointer:coarse)').matches?3:2;
 try{
  let text=null,used=null;
  for(const t of [now,slot(1)]){
   const r='%5B('+t+')%5D%5B(90):'+s+':(-90)%5D%5B(0):'+s+':(359.5)%5D';
   try{text=await get(ERDDAP+'.csv0?ugrd10m'+r+',vgrd10m'+r);used=t;break;}catch(_){}
  }
  if(!text)throw Error('wind unavailable');
  const f=K().parseCsv0(text);if(f.time!==used)throw Error('wind time');
  field=f;revision++;
  status('NOAA GFS model · 10 m wind · valid '+used.slice(0,16).replace('T',' ')+' UTC');
  document.dispatchEvent(new Event('earth-wind-change'));
 }catch(_){tried='';status(field?'NOAA GFS model · valid '+field.time.slice(0,16).replace('T',' ')+' UTC · last available':'Wind data unavailable');}
 finally{busy=false;}
}
// Model values at one grid cell (nearest 0.5 degree point), for the location query panel.
async function point(lat,lon){
 const t=field?.time||slot(),la=Math.max(-90,Math.min(90,lat)).toFixed(2),lo=(((lon%360)+360)%360).toFixed(2);
 const v=['tmp2m','rh2m','prmslmsl','pratesfc','ugrd10m','vgrd10m'].map(n=>n+'%5B('+t+')%5D%5B('+la+')%5D%5B('+lo+')%5D').join(',');
 const text=await get(ERDDAP+'.csv0?'+v);
 const c=text.trim().split(',');
 if(c.length!==9||c[0]!==t)throw Error('point schema');
 const [tmp,rh,p,pr,u,w]=c.slice(3).map(Number);
 return {time:t,lat:+c[1],lon:+c[2]>180?+c[2]-360:+c[2],temperature:tmp-273.15,humidity:rh,pressure:p/100,precipitation:pr*3600,u,v:w};
}
window.EarthWind={get:()=>({field,stamp:field?.time||null,revision}),sample:(lat,lon)=>field&&K()?K().sample(field,lat,lon):null,point};
update();setInterval(update,600000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void update();});
})();
