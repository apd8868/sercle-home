/* Airport weather: current METAR reports worldwide from the NOAA Aviation Weather Center, read through
   the site's own relay (/api/earth-metar: one fixed upstream file, CDN-cached 10 minutes). Coverage is
   airports only (about 5,000 reporting stations, dense in North America, Europe, Japan and Australia,
   sparse in Africa, open ocean and polar regions); nothing is interpolated between airports. Each value
   keeps its own station, observation time and source. Relative humidity is computed from the reported
   temperature and dew point (Magnus formula) and labelled as computed. */
(function(){
'use strict';
let data=null,loaded=0,points=null,pending=null;
const status=m=>document.querySelectorAll('.metar-status').forEach(e=>{e.textContent=m;e.hidden=!m;});
async function load(){
 if(data&&Date.now()-loaded<10*60000)return data;
 if(!pending)pending=fetch('/api/earth-metar',{credentials:'omit',signal:AbortSignal.timeout(30000)}).then(async r=>{if(!r.ok)throw Error('metar '+r.status);const j=await r.json();if(!Array.isArray(j.stations))throw Error('metar shape');data=j;loaded=Date.now();return j;}).finally(()=>{pending=null;});
 return pending;
}
// Present weather and visibility -> one class for the marker colour. Order: most significant first.
function classify(wx,vis){
 const w=String(wx||'');
 if(/(^|\s)[-+]?(VC)?TS/.test(w)||/TS(RA|SN|GR|GS|PL)/.test(w))return 'thunder';
 if(/FZ(RA|DZ|FG)/.test(w))return 'freezing';
 // Fog = FG reported. Visibility under 1 km counts as fog only when no other weather is recognised
 // (checked last): snow, rain or haze reported with low visibility keep their own class (WMO/ICAO
 // METAR rules report FG only for fog; 20 of 58 low-visibility reports on 2026-12-24 named another cause).
 if(/(^|\s)(MI|BC|PR|VC)?FG/.test(w))return 'fog';
 if(/SN|SG|PL|GR|GS/.test(w))return 'snow';
 if(/RA|DZ|UP/.test(w))return 'rain';
 if(/BR|HZ|FU|DU|SA|SS|DS|VA/.test(w))return 'haze';
 if(vis&&!vis.atLeast&&vis.km<1)return 'fog';
 return 'none';
}
const COL={thunder:'#ffd23f',freezing:'#ff6bd6',fog:'#e9edf2',snow:'#7fd3ff',rain:'#4fd16b',haze:'#b9a98a',none:'#5d7ea8'};
async function sync(C,viewer,on){
 if(!on){if(points){viewer.scene.primitives.remove(points);points=null;}status('');viewer.scene.requestRender();return;}
 if(points)return;
 status('Airport weather: loading NOAA METAR reports…');
 try{
  const j=await load();if(points||!document.querySelector('[data-layer="metar"]')?.checked)return;
  points=viewer.scene.primitives.add(new C.PointPrimitiveCollection());
  const n={};
  for(const s of j.stations){const k=classify(s[11],s[9]);n[k]=(n[k]||0)+1;
   window.EarthHorizon(viewer).point(points,{position:C.Cartesian3.fromDegrees(s[2],s[1],60),pixelSize:k==='none'?4:7,color:C.Color.fromCssColorString(COL[k]),outlineColor:C.Color.BLACK,outlineWidth:1,disableDepthTestDistance:0});}
  status('Airport weather: NOAA Aviation Weather Center METAR · '+j.stations.length+' airports reporting in the last 6 h (retrieved '+j.retrieved.replace('T',' ').slice(0,16)+' UTC) · thunderstorm '+(n.thunder||0)+' · fog '+(n.fog||0)+' · snow '+(n.snow||0)+' · freezing '+(n.freezing||0)+' · colours: yellow thunderstorm, pink freezing, white fog, cyan snow, green rain or drizzle, tan mist or haze, small blue none · airports only: no reports over open ocean, sparse in Africa and polar regions');
 }catch(e){status(window.EarthStatus?.text?.('Airport weather (METAR)','NOAA Aviation Weather Center relay',e)||'Airport weather (METAR) unavailable');}
 viewer.scene.requestRender();
}
const km=(a,b,c,d)=>{const r=Math.PI/180,x=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 12742*Math.asin(Math.sqrt(x));};
// Magnus formula (Alduchov & Eskridge 1996 constants) over water.
function rh(t,td){if(!Number.isFinite(t)||!Number.isFinite(td))return null;const f=x=>Math.exp(17.625*x/(243.04+x));return Math.max(0,Math.min(100,Math.round(100*f(td)/f(t))));}
// Nearest reporting airport within maxKm, or null. Fields as the relay's 'fields' list.
async function nearest(lat,lon,maxKm=60){
 const j=await load();let best=null;
 for(const s of j.stations){if(Math.abs(s[1]-lat)>maxKm/100)continue;const d=km(lat,lon,s[1],s[2]);if(d<=maxKm&&(!best||d<best.d))best={s,d};}
 if(!best)return null;
 const [id,la,lo,time,tempC,dewC,windMs,windFrom,gustMs,vis,pres,wx,elevM,raw]=best.s;
 return {id,lat:la,lon:lo,km:best.d,time,tempC,dewC,rh:rh(tempC,dewC),windMs,windFrom,gustMs,vis,pres,wx,elevM,raw,kind:classify(wx,vis),retrieved:j.retrieved};
}
window.EarthMetar={sync,nearest,classify,rh,load};
})();
