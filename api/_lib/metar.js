/* Pure conversion of the NOAA Aviation Weather Center global METAR cache (metars.cache.csv) into the
   compact JSON the Earth page reads. Shared by the relay function and the AE-V1 regression tests.
   Only values the reports state are kept; nothing is estimated. */
'use strict';
const SOURCE='NOAA Aviation Weather Center METAR cache (aviationweather.gov/data/cache/metars.cache.csv.gz)';
// RFC 4180-style line split: commas outside double quotes; "" is a literal quote.
function splitCsv(line){
 const out=[];let cur='',q=false;
 for(let i=0;i<line.length;i++){
  const c=line[i];
  if(q){if(c==='"'){if(line[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=c;}
  else if(c==='"')q=true;else if(c===','){out.push(cur);cur='';}else cur+=c;
 }
 out.push(cur);return out;
}
const num=s=>{if(s==null)return null;const t=String(s).trim();if(t===''||!/^-?\d+(\.\d+)?$/.test(t))return null;return +t;};
// Visibility in statute miles, possibly '10+' (at least): -> {km, atLeast}
function visibility(s){
 const t=String(s||'').trim();if(!t)return null;
 const m=/^(\d+(?:\.\d+)?)(\+)?$/.exec(t);if(!m)return null;
 return {km:Math.round(+m[1]*1.609344*100)/100,atLeast:!!m[2]};
}
/* Metric reports state visibility in metres ("0800", "9999" = 10 km or more, CAVOK = 10 km or more);
   the AWC CSV converts these to statute miles and caps them at "6+" (9.66 km), which would understate
   them, so the raw group is used when present. Statute-mile (US/Canada "SM") reports keep the CSV value. */
function rawVisibility(raw){
 const body=String(raw||'').split(' RMK')[0].split(/\s+/);
 for(let i=2;i<body.length;i++){
  const t=body[i];
  if(t==='CAVOK')return {km:10,atLeast:true};
  if(/SM$/.test(t))return null;
  const m=/^(\d{4})(NDV|[NSEW]{1,2})?$/.exec(t);
  if(m)return m[1]==='9999'?{km:10,atLeast:true}:{km:+m[1]/1000,atLeast:false};
 }
 return null;
}
function convert(text,now=Date.now()){
 const lines=String(text).split(/\r?\n/).filter(l=>l.trim());
 // The file starts with a few comment/summary lines before the header in some versions.
 const h=lines.findIndex(l=>l.startsWith('raw_text,station_id,'));
 if(h<0)throw Error('metar: header');
 const head=splitCsv(lines[h]),col=n=>head.indexOf(n);
 const need=['raw_text','station_id','observation_time','latitude','longitude','temp_c','dewpoint_c','wind_dir_degrees','wind_speed_kt','wind_gust_kt','visibility_statute_mi','altim_in_hg','sea_level_pressure_mb','wx_string','elevation_m'];
 for(const n of need)if(col(n)<0)throw Error('metar: column '+n);
 const C=Object.fromEntries(need.map(n=>[n,col(n)]));
 const best=new Map();
 for(let i=h+1;i<lines.length;i++){
  const r=splitCsv(lines[i]);if(r.length<head.length-12)continue;
  const id=String(r[C.station_id]||'').trim();if(!/^[A-Z0-9]{3,5}$/.test(id))continue;
  const lat=num(r[C.latitude]),lon=num(r[C.longitude]),t=Date.parse(r[C.observation_time]);
  if(lat===null||lon===null||Math.abs(lat)>90||Math.abs(lon)>180||!Number.isFinite(t))continue;
  if(t>now+15*60000||t<now-6*3600000)continue;  // future-dated or older than 6 h: not current
  const prev=best.get(id);if(prev&&prev.t>=t)continue;
  const kt=num(r[C.wind_speed_kt]),g=num(r[C.wind_gust_kt]),dir=num(r[C.wind_dir_degrees]),alt=num(r[C.altim_in_hg]),slp=num(r[C.sea_level_pressure_mb]);
  best.set(id,{t,row:[id,Math.round(lat*1e4)/1e4,Math.round(lon*1e4)/1e4,new Date(t).toISOString().slice(0,16)+'Z',
   num(r[C.temp_c]),num(r[C.dewpoint_c]),
   kt===null?null:Math.round(kt*0.514444*10)/10,dir,g===null?null:Math.round(g*0.514444*10)/10,
   rawVisibility(r[C.raw_text])||visibility(r[C.visibility_statute_mi]),
   slp!==null?{hPa:slp,kind:'slp'}:alt!==null?{hPa:Math.round(alt*33.8639*10)/10,kind:'altimeter'}:null,
   String(r[C.wx_string]||'').trim()||null,num(r[C.elevation_m]),String(r[C.raw_text]||'').slice(0,240)]});
 }
 const stations=[...best.values()].map(x=>x.row).sort((a,b)=>a[0]<b[0]?-1:1);
 if(stations.length<500)throw Error('metar: too few stations');
 return {source:SOURCE,retrieved:new Date(now).toISOString().slice(0,16)+'Z',
  fields:['id','lat','lon','time','tempC','dewC','windMs','windFromDeg','gustMs','visibility{km,atLeast}','pressure{hPa,kind}','weather','elevM','raw'],stations};
}
const UPSTREAM='https://aviationweather.gov/data/cache/metars.cache.csv.gz';
module.exports={convert,splitCsv,visibility,rawVisibility,UPSTREAM,SOURCE};
