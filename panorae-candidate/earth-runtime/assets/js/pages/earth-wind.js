/* NOAA GFS model weather (NCEP Global Forecast System, 0.5 degree, 3-hourly) from the PacIOOS
   ERDDAP mirror (University of Hawaii). The upwell.pfeg.noaa.gov endpoint redirects there, and the
   browser refuses that redirect, so the mirror is used directly. These are model values valid at
   the stated time, not observations. Never substitute invented winds. */
(function(){
'use strict';
const ERDDAP='https://pae-paha.pacioos.hawaii.edu/erddap/griddap/ncep_global';
const K=()=>window.EarthWindCore;
let generation=0,failedLoad=false;
let field=null,revision=0,busy=false,tried='',level=10;
// Upper levels come through the site's own relay (api/earth-upper-wind), cached for 3 hours.
const LEVEL_TEXT={10:'10 m wind',850:'850 hPa wind (about 1.5 km)',700:'700 hPa wind (about 3 km)',500:'500 hPa wind (about 5.5 km)',300:'300 hPa wind (about 9 km)',250:'250 hPa wind (about 10 km, jet stream)',200:'200 hPa wind (about 12 km)'};
const status=msg=>document.querySelectorAll('.wind-status').forEach(el=>el.textContent=msg);
// Nearest 3-hourly GFS step (the dataset holds forecasts days ahead), not the step before now.
const slot=(offsetSlots=0)=>new Date((Math.round(Date.now()/10800000)-offsetSlots)*10800000).toISOString().replace('.000','');
const get=url=>fetch(url,{signal:AbortSignal.timeout(30000),credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>r.ok?r.text():Promise.reject(Error('wind HTTP '+r.status)));
async function update(id=generation){
 if(busy||document.hidden||!K())return;
 if(level!==10)return updateUpper(id);
 const now=slot();if(field?.level===undefined&&field?.time===now||tried===now)return;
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
  if(id!==generation)return;
  field=f;failedLoad=false;revision++;
  status('NOAA GFS model · 10 m wind · valid '+used.slice(0,16).replace('T',' ')+' UTC (forecast)');
  document.dispatchEvent(new Event('earth-wind-change'));
 }catch(_){if(id!==generation)return;failedLoad=true;tried='';status(field?'NOAA GFS model · valid '+field.time.slice(0,16).replace('T',' ')+' UTC · last available':'Wind data unavailable');}
 finally{if(id===generation){busy=false;document.dispatchEvent(new Event("wind-status-change"));}}
}
// Upper-air relay field: the 1-degree grid first (PANORAE-EARTH-009), then the original 2-degree grid if the
// 1-degree request fails (network, timeout, HTTP error or a response that does not parse). A relay without the
// grid option answers grid=1 with the 2-degree grid, which parses and is used as is.
async function relayField(want){
 let last=null;
 for(const [q,ms] of [['&grid=1',20000],['',30000]]){
  try{
   const r=await fetch('/api/earth-upper-wind?level='+want+q,{signal:AbortSignal.timeout(ms),credentials:'same-origin'});
   if(!r.ok)throw Error('relay HTTP '+r.status);
   const f=K().parseRelay(await r.json());if(f.level!==want)throw Error('level mismatch');
   return f;
  }catch(e){last=e;}
 }
 throw last;
}
async function updateUpper(id){
 const want=level,key=want+'@'+slot();if(tried===key&&field?.level===want)return;
 busy=true;tried=key;
 try{
  const f=await relayField(want);if(id!==generation)return;
  field=f;failedLoad=false;revision++;
  // Label from the relay's model run when it has one: run === valid time is the analysis, otherwise a forecast from that run.
  status('NOAA GFS model · '+LEVEL_TEXT[want]+' · valid '+f.time.slice(0,16).replace('T',' ')+' UTC'+(f.run?(f.run===f.time?' (analysis)':' (forecast, run '+f.run.slice(0,16).replace('T',' ')+' UTC)'):''));
  document.dispatchEvent(new Event('earth-wind-change'));
 }catch(_){if(id!==generation)return;failedLoad=true;tried='';if(level===want)status('Upper-air wind unavailable'+(field?' · showing '+LEVEL_TEXT[field.level||10]:''));}
 finally{if(id===generation){busy=false;document.dispatchEvent(new Event("wind-status-change"));}}
}
function setLevel(l){
 l=Number(l);if(!(l in LEVEL_TEXT)||l===level)return;
 generation++;level=l;field=null;revision++;failedLoad=false;tried='';busy=false;
 status('NOAA GFS · '+LEVEL_TEXT[l]+' …');
 document.dispatchEvent(new Event('earth-wind-change'));void update();
}
// Model values at one grid cell (nearest 0.5 degree point), for the location query panel, linearly
// interpolated in time between the 3-hourly steps either side of now (the step before now alone could
// be up to 3 h old: 2026-12-24 airport check, Europe 1-2.5 °C cold at 11 UTC from the 09 UTC step).
async function point(lat,lon){
 const H=10800000,now=Date.now(),a=Math.floor(now/H)*H,iso=x=>new Date(x).toISOString().replace('.000','');
 const t0=iso(a),t1=iso(a+H),la=Math.max(-90,Math.min(90,lat)).toFixed(2),lo=(((lon%360)+360)%360).toFixed(2);
 const v=['tmp2m','rh2m','prmslmsl','pratesfc','ugrd10m','vgrd10m'].map(n=>n+'%5B('+t0+'):1:('+t1+')%5D%5B('+la+')%5D%5B('+lo+')%5D').join(',');
 const rows=(await get(ERDDAP+'.csv0?'+v)).trim().split('\n').map(r=>r.trim().split(','));
 if(!rows.length||rows.some(c=>c.length!==9)||rows[0][0]!==t0||(rows[1]&&rows[1][0]!==t1))throw Error('point schema');
 const A=rows[0].slice(3).map(Number),B=rows[1]?rows[1].slice(3).map(Number):null,f=B?(now-a)/H:0;
 const [tmp,rh,p,pr,u,w]=A.map((x,i)=>B?x+(B[i]-x)*f:x),c=rows[0];
 return {time:B?iso(Math.floor(now/60000)*60000):t0,between:B?[t0,t1]:null,lat:+c[1],lon:+c[2]>180?+c[2]-360:+c[2],temperature:tmp-273.15,humidity:rh,pressure:p/100,precipitation:pr*3600,u,v:w};
}
// Closer in, the native 0.5° grid for the region in view (24° x 32°, ~130 kB) refines the global
// 1° field; elsewhere the global field is used, blended over the outer 2° of the box (EarthWindCore).
// 10 m wind only. A box crossing 0° is fetched as two pieces and joined (ERDDAP longitudes 0-359.5).
let detailBusy=false,lastView=null;const failed=new Map();
const csvRange=(t,la1,la0,a,b)=>{const r='%5B('+t+')%5D%5B('+la1+'):1:('+la0+')%5D%5B('+a+'):1:('+b+')%5D';return ERDDAP+'.csv0?ugrd10m'+r+',vgrd10m'+r;};
// Join a western piece (lon0 >= 180) and an eastern piece (lon0 0) into one grid with lon0 < 0.
function join(w,e){
 if(w.nlat!==e.nlat||w.lat0!==e.lat0||w.time!==e.time)throw Error('wind detail join');
 const nlon=w.nlon+e.nlon,u=new Float32Array(w.nlat*nlon),v=new Float32Array(w.nlat*nlon);
 for(let i=0;i<w.nlat;i++){u.set(w.u.subarray(i*w.nlon,(i+1)*w.nlon),i*nlon);u.set(e.u.subarray(i*e.nlon,(i+1)*e.nlon),i*nlon+w.nlon);v.set(w.v.subarray(i*w.nlon,(i+1)*w.nlon),i*nlon);v.set(e.v.subarray(i*e.nlon,(i+1)*e.nlon),i*nlon+w.nlon);}
 return {...w,lon0:w.lon0-360,nlon,u,v};
}
async function focus(lat,lon,alt){
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||!Number.isFinite(alt))return;
 lastView=[lat,lon,alt];
 if(level!==10||!field||field.level!==undefined||!K()||detailBusy||!(alt<3.5e6)||Math.abs(lat)>80)return;
 const snap=v=>Math.round(v*2)/2,la1=Math.min(89.5,snap(lat+12)),la0=Math.max(-89.5,snap(lat-12));
 const lo=((lon%360)+360)%360,c=lo>180?lo-360:lo;
 // Box in -180..180 when it would cross 0°, else in 0..360 (so it never needs to cross 180° there).
 let lo0=snap((Math.abs(c)<20?c:lo)-16),lo1=lo0+32;
 if(lo0>=0&&lo1>359.5){lo0-=lo1-359.5;lo1=359.5;}
 const d=field.detail,f=field;
 if(d&&d.lat0===la1&&d.lon0===lo0)return;  // this box is already loaded for this field
 // Still well inside the current detail grid (same field object): keep it.
 if(d){const x=(((lon-d.lon0)%360)+360)%360,w=(d.nlon-1)*d.dlon;if(lat<d.lat0-4&&lat>d.lat0+(d.nlat-1)*d.dlat+4&&x>5&&x<w-5)return;}
 const key=f.time+':'+la0+':'+lo0,fail=failed.get(key);
 if(fail&&Date.now()-fail<300000)return;  // back off 5 min after a failed box
 detailBusy=true;
 try{
  let g;
  if(lo0<0){
   const [w,e]=await Promise.all([get(csvRange(f.time,la1,la0,lo0+360,359.5)),get(csvRange(f.time,la1,la0,0,lo1))]);
   g=join(K().parseCsv0(w),K().parseCsv0(e));
  }else{
   g=K().parseCsv0(await get(csvRange(f.time,la1,la0,lo0,lo1)));
  }
  if(g.time!==f.time||field!==f)return;
  g.wraps=false;f.detail=g;revision++;failed.delete(key);
  document.dispatchEvent(new Event('earth-wind-change'));
 }catch(_){failed.set(key,Date.now());}
 finally{
  detailBusy=false;
  // The field changed (new time slot or level) while this box loaded: refine the new one for the latest view.
  if(field!==f&&lastView)void focus(...lastView);
 }
}
window.EarthWind={focus,setLevel,level:()=>level,get:()=>({failedLoad,field,stamp:field?.time||null,revision}),sample:(lat,lon)=>field&&K()?K().sample(field,lat,lon):null,point};
update();setInterval(()=>{if(failedLoad)void update()},60000);setInterval(update,600000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void update();});
})();
