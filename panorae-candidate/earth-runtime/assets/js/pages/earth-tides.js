/* Tide gauges: NOAA CO-OPS water-level stations (US coasts, islands and Great Lakes). The station list
   is a compact copy of the CO-OPS Metadata API (date inside the file); levels come live from the
   CO-OPS Data API per click: observed water level (preliminary, 6-minute), the astronomical tide
   prediction for the same minute, their difference (surge or other non-tidal effects) and the next
   high and low tide. Great Lakes stations (CO-OPS 'greatlakes' flag) use IGLD; all others use mean
   sea level (MSL). Only stations flagged tidal get tide predictions. */
(function(){
'use strict';
const API='https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?units=metric&time_zone=gmt&format=json&application=sercle_earth';
const opt={credentials:'omit',referrerPolicy:'no-referrer'};
let list=null,points=null;
const status=m=>document.querySelectorAll('.tides-status').forEach(e=>{e.textContent=m;e.hidden=!m;});
async function stations(){
 if(!list){const r=await fetch('assets/data/earth/tide-stations.json',{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('stations '+r.status);list=await r.json();}
 return list;
}
async function sync(C,viewer,on){
 if(!on){if(points){viewer.scene.primitives.remove(points);points=null;}status('');viewer.scene.requestRender();return;}
 if(points)return;
 try{
  const L=await stations();if(points)return;
  points=viewer.scene.primitives.add(new C.PointPrimitiveCollection());
  for(const [,,lat,lon,tidal] of L.stations)window.EarthHorizon(viewer).point(points,{position:C.Cartesian3.fromDegrees(lon,lat,50),pixelSize:7,color:C.Color.fromCssColorString(tidal?'#5ee6c4':'#8fb8ff'),outlineColor:C.Color.BLACK,outlineWidth:1,disableDepthTestDistance:0});
  let nU=0;try{const U=await uhslc();if(points){for(const [,,,lat,lon] of U.stations)window.EarthHorizon(viewer).point(points,{position:C.Cartesian3.fromDegrees(lon,lat,50),pixelSize:7,color:C.Color.fromCssColorString('#ffa24a'),outlineColor:C.Color.BLACK,outlineWidth:1,disableDepthTestDistance:0});nU=U.stations.length;}}catch(_){}
  status('Tide gauges: NOAA CO-OPS (green/blue, US) · '+L.stations.length+' stations (list '+L.retrieved+')'+(nU?' · UHSLC near-real-time (orange) · '+nU+' selected stations, mostly tropical Pacific, Indian Ocean and the Americas (none in Europe north of Portugal, Japan or Australia) · hourly, typically 6-24 h behind':' · UHSLC gauges unavailable')+' · click near a gauge for observed level vs predicted tide; open-ocean clicks add the satellite sea-level anomaly (daily, about 3 weeks behind)');
 }catch(e){status(window.EarthStatus?.text?.('Tide gauges','NOAA CO-OPS station list (tide-stations.json)',e)||'Tide gauge data unavailable');}
 viewer.scene.requestRender();
}
const km=(a,b,c,d)=>{const r=Math.PI/180,x=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 12742*Math.asin(Math.sqrt(x));};
async function get(q,ms=15000){const r=await fetch(API+q,{...opt,signal:AbortSignal.timeout(ms)});if(!r.ok)throw Error('coops '+r.status);const j=await r.json();if(j.error)throw Error(j.error.message||'coops');return j;}
const ymd=d=>d.toISOString().slice(0,10).replace(/-/g,'');
// Nearest gauge within maxKm: {id,name,km,datum,observed:{t,v,quality},predicted:{t,v}|null,residual|null,next:[{t,v,type}]}
async function point(lat,lon,maxKm=30){
 const L=await stations();let best=null;
 for(const s of L.stations){const d=km(lat,lon,s[2],s[3]);if(d<=maxKm&&(!best||d<best.d))best={s,d};}
 if(!best)return null;
 const [id,name,,,tidal,lakes]=best.s,datum=lakes?'IGLD':'MSL',q='&station='+id+'&datum='+datum;
 const none={id,name,km:best.d,datum,unavailable:true};
 const obs=await get(q+'&product=water_level&date=latest').catch(()=>null);const o=obs?.data?.[0];
 // CO-OPS reports a gap as "v":""; +'' would read as 0 m.
 const num=x=>x===''||x==null?NaN:+x;
 if(!o||!Number.isFinite(num(o.v)))return none;
 const out={id,name,km:best.d,datum,observed:{t:o.t.replace(' ','T')+':00Z',v:num(o.v),quality:o.q==='v'?'verified':'preliminary'},predicted:null,residual:null,next:[]};
 if(tidal){
  const [six,hilo]=await Promise.all([get(q+'&product=predictions&date=latest&interval=6').catch(()=>null),get(q+'&product=predictions&interval=hilo&begin_date='+ymd(new Date(Date.parse(o.t.replace(' ','T')+':00Z')))+'&range=48').catch(()=>null)]);
  const at=six?.predictions?.find(p=>p.t===o.t);
  if(at&&Number.isFinite(num(at.v))){out.predicted={t:out.observed.t,v:num(at.v)};out.residual=+(out.observed.v-out.predicted.v).toFixed(3);}
  const now=Date.parse(out.observed.t);
  out.next=(hilo?.predictions||[]).map(p=>({t:p.t.replace(' ','T')+':00Z',v:num(p.v),type:p.type})).filter(p=>Date.parse(p.t)>now&&Number.isFinite(p.v)).slice(0,2);
 }
 return out;
}
// Observed weather at the nearest NOAA CO-OPS weather station within maxKm (US coasts, islands, Great
// Lakes): {id,name,km,vis:bool,airTemp,pressure,humidity,visibility,wind} where each value is
// {t (ISO UTC), v...} or null when the station does not report it. Visibility is in km from the
// sensor, which reads at most 10 km (atLimit). Nothing is filled in from other sources.
let met=null;
async function weather(lat,lon,maxKm=50){
 // List (static, same site) 8 s + products 12 s = 20 s, inside the query panel's 25 s limit.
 if(!met){const r=await fetch('assets/data/earth/met-stations.json',{signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('met stations '+r.status);met=await r.json();}
 let best=null;
 for(const s of met.stations){const d=km(lat,lon,s[2],s[3]);if(d<=maxKm&&(!best||d<best.d))best={s,d};}
 if(!best)return null;
 const [id,name,,,hasVis]=best.s,q='&station='+id+'&date=latest';
 const num=x=>x===''||x==null?NaN:+x,iso=t=>t.replace(' ','T')+':00Z';
 const one=async(product,pick)=>{const j=await get(q+'&product='+product,12000).catch(()=>null),o=j?.data?.[0];if(!o)return null;const r=pick(o);return r?{t:iso(o.t),...r}:null;};
 const val=o=>Number.isFinite(num(o.v))?{v:num(o.v)}:null;
 const [airTemp,pressure,humidity,visibility,wind]=await Promise.all([
  one('air_temperature',val),one('air_pressure',val),one('humidity',val),
  hasVis?one('visibility',o=>Number.isFinite(num(o.v))?{v:num(o.v),atLimit:num(o.v)>=10}:null):null,
  one('wind',o=>Number.isFinite(num(o.s))?{speed:num(o.s),from:num(o.d),gust:Number.isFinite(num(o.g))?num(o.g):null}:null)]);
 return {id,name,km:best.d,vis:!!hasVis,airTemp,pressure,humidity,visibility,wind};
}
// UHSLC near-real-time gauges worldwide (list: assets/data/earth/sealevel-stations.json; values through the
// site's relay /api/earth-sealevel, metres above the gauge's MLLW tidal datum, UTC).
let ulist=null;
async function uhslc(){if(!ulist){const r=await fetch('assets/data/earth/sealevel-stations.json',{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('uhslc list '+r.status);ulist=await r.json();}return ulist;}
async function relay(q){const r=await fetch('/api/earth-sealevel?'+q,{credentials:'omit',signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('sealevel '+r.status);return r.json();}
// Nearest UHSLC gauge within maxKm: {id,name,country,km,datum,last:{t,obs,pred,res}} or null.
async function gauge(lat,lon,maxKm=50){
 const L=await uhslc();let best=null;
 for(const s of L.stations){const d=km(lat,lon,s[3],s[4]);if(d<=maxKm&&(!best||d<best.d))best={s,d};}
 if(!best)return null;
 const [id,name,country]=best.s,j=await relay('gauge='+id);
 return {id,name,country,km:best.d,datum:j.datum,last:j.last};
}
// Satellite sea surface height anomaly at the 0.25-degree cell (null over land): {time,lat,lon,sla}.
const cell=(v,lim)=>((Math.floor((Math.max(-lim,Math.min(lim-1e-9,v))+lim)/.25)+.5)*.25-lim).toFixed(3);
async function anomaly(lat,lon){const j=await relay('sla='+cell(lat,90)+','+cell(((lon+540)%360)-180,180));return j.sla===null?null:j;}
window.EarthTides={sync,point,weather,gauge,anomaly};
})();
