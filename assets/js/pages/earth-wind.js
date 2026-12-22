/* NOAA GFS model weather (NCEP Global Forecast System, 0.5 degree, 3-hourly) from the PacIOOS
   ERDDAP mirror (University of Hawaii). The upwell.pfeg.noaa.gov endpoint redirects there, and the
   browser refuses that redirect, so the mirror is used directly. These are model values valid at
   the stated time, not observations. Never substitute invented winds. */
(function(){
'use strict';
const ERDDAP='https://pae-paha.pacioos.hawaii.edu/erddap/griddap/ncep_global';
const K=()=>window.EarthWindCore;
let field=null,revision=0,busy=false,tried='',level=10;
// Upper levels come through the site's own relay (api/earth-upper-wind), cached for 3 hours.
const LEVEL_TEXT={10:'10 m wind',850:'850 hPa wind (about 1.5 km)',700:'700 hPa wind (about 3 km)',500:'500 hPa wind (about 5.5 km)',300:'300 hPa wind (about 9 km)',250:'250 hPa wind (about 10 km, jet stream)',200:'200 hPa wind (about 12 km)'};
const status=msg=>document.querySelectorAll('.wind-status').forEach(el=>el.textContent=msg);
const slot=(offsetSlots=0)=>new Date((Math.floor(Date.now()/10800000)-offsetSlots)*10800000).toISOString().replace('.000','');
const get=url=>fetch(url,{signal:AbortSignal.timeout(30000),credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>r.ok?r.text():Promise.reject(Error('wind HTTP '+r.status)));
async function update(){
 if(busy||document.hidden||!K())return;
 if(level!==10)return updateUpper();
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
  if(level!==10)return;
  field=f;revision++;
  status('NOAA GFS model · 10 m wind · valid '+used.slice(0,16).replace('T',' ')+' UTC');
  document.dispatchEvent(new Event('earth-wind-change'));
 }catch(_){tried='';status(field?'NOAA GFS model · valid '+field.time.slice(0,16).replace('T',' ')+' UTC · last available':'Wind data unavailable');}
 finally{busy=false;}
}
async function updateUpper(){
 const want=level,key=want+'@'+slot();if(tried===key&&field?.level===want)return;
 busy=true;tried=key;
 try{
  const r=await fetch('/api/earth-upper-wind?level='+want,{signal:AbortSignal.timeout(30000),credentials:'same-origin'});
  if(!r.ok)throw Error('relay HTTP '+r.status);
  const f=K().parseRelay(await r.json());if(f.level!==want||level!==want)return;
  field=f;revision++;
  status('NOAA GFS model · '+LEVEL_TEXT[want]+' · valid '+f.time.slice(0,16).replace('T',' ')+' UTC');
  document.dispatchEvent(new Event('earth-wind-change'));
 }catch(_){tried='';if(level===want)status('Upper-air wind unavailable'+(field?' · showing '+LEVEL_TEXT[field.level||10]:''));}
 finally{busy=false;}
}
function setLevel(l){
 l=Number(l);if(!(l in LEVEL_TEXT)||l===level)return;
 level=l;tried='';busy=false;void update();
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
// Closer in, the native 0.5° grid for the region in view (about 25° x 33°, ~130 kB) refines the
// global 1° field; elsewhere the global field is used. 10 m wind only; regions do not cross 0°.
let detailKey='',detailBusy=false;
async function focus(lat,lon,alt){
 if(level!==10||!field||field.level!==undefined||!K()||detailBusy||!(alt<3.5e6)||Math.abs(lat)>80)return;
 const snap=v=>Math.round(v*2)/2,la1=Math.min(89.5,snap(lat+12)),la0=Math.max(-89.5,snap(lat-12));
 let lo=((lon%360)+360)%360,lo0=snap(lo-16),lo1=snap(lo+16);
 if(lo0<0){lo1-=lo0;lo0=0;}if(lo1>359.5){lo0-=lo1-359.5;lo1=359.5;}
 const d=field.detail,key=field.time+':'+la0+':'+lo0;
 if(key===detailKey)return;
 // Still well inside the current detail grid: keep it.
 if(d&&d.time===field.time&&lat<d.lat0-4&&lat>d.lat0+(d.nlat-1)*d.dlat+4&&lo>d.lon0+5&&lo<d.lon0+(d.nlon-1)*d.dlon-5)return;
 detailBusy=true;detailKey=key;const f=field;
 try{
  const r='%5B('+f.time+')%5D%5B('+la1+'):1:('+la0+')%5D%5B('+lo0+'):1:('+lo1+')%5D';
  const g=K().parseCsv0(await get(ERDDAP+'.csv0?ugrd10m'+r+',vgrd10m'+r));
  if(g.time!==f.time||field!==f)return;
  g.wraps=false;f.detail=g;revision++;
  document.dispatchEvent(new Event('earth-wind-change'));
 }catch(_){detailKey='';}
 finally{detailBusy=false;}
}
window.EarthWind={focus,setLevel,level:()=>level,get:()=>({field,stamp:field?.time||null,revision}),sample:(lat,lon)=>field&&K()?K().sample(field,lat,lon):null,point};
update();setInterval(update,600000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void update();});
})();
