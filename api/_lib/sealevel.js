/* Pure conversion for the sea-level relay, shared with the AE-V1 regression tests.
   gauge: UHSLC near-real-time RAPID station file (hourly observed, predicted and residual sea level in
   metres above the station's MLLW tidal datum; times are UTC - checked against NOAA CO-OPS Honolulu
   1612340 over 72 h: best offset 0 h, sd 6 mm, bias -1 mm; the time_zone column is station information)
   -> last 72 h in UTC. sla: one NOAA CoastWatch ERDDAP griddap CSV row of the NOAA/NESDIS daily
   sea surface height anomaly (multi-mission altimetry, 0.25 degree) -> {time, lat, lon, sla}. */
'use strict';
const STATIONS=require('../../assets/data/earth/sealevel-stations.json');
const IDS=new Set(STATIONS.stations.map(s=>s[0]));
const gaugeUrl=id=>'https://uhslc.soest.hawaii.edu/stations/RAPID/'+String(id).padStart(3,'0')+'.csv';
// Grid cell centres of nesdisSSH1day: -89.875..89.875 and -179.875..179.875 every 0.25 degrees.
const snap=(v,lim)=>{const c=(Math.floor((v+lim)/.25)+.5)*.25-lim;return Math.round(Math.max(-lim+.125,Math.min(lim-.125,c))*1000)/1000;};
const slaUrl=(lat,lon)=>'https://coastwatch.pfeg.noaa.gov/erddap/griddap/nesdisSSH1day.csv?sla%5B(last)%5D%5B('+lat+')%5D%5B('+lon+')%5D';
const n=s=>{const t=String(s??'').trim();return t===''||/nan/i.test(t)||!/^-?\d+(\.\d+)?(e-?\d+)?$/i.test(t)?null:+t;};
function convertGauge(text,id,now=Date.now()){
 const lines=String(text).split(/\r?\n/).filter(Boolean);
 const head=lines[0]?.split(',')||[];const c=k=>head.indexOf(k);
 for(const k of ['Time','Prediction','Observation','Residual','time_zone'])if(c(k)<0)throw Error('gauge: column '+k);
 if(!head.some(h=>/_MLLW_/.test(h)))throw Error('gauge: datum');
 const tz=n(lines[1]?.split(',')[c('time_zone')]);if(tz===null||Math.abs(tz)>14)throw Error('gauge: time zone');
 const rows=[];
 for(let i=1;i<lines.length;i++){
  const r=lines[i].split(','),m=/^(\d{4})-(\d\d)-(\d\d) (\d\d)$/.exec(r[c('Time')]||'');if(!m)continue;
  const t=Date.UTC(+m[1],m[2]-1,+m[3],+m[4]);
  rows.push({t,obs:n(r[c('Observation')]),pred:n(r[c('Prediction')]),res:n(r[c('Residual')])});
 }
 const withObs=rows.filter(r=>r.obs!==null&&r.t<=now+3600000);
 if(!withObs.length)throw Error('gauge: no observations');
 const last=withObs[withObs.length-1];
 const r3=x=>x===null?null:Math.round(x*1000)/1000,iso=t=>new Date(t).toISOString().slice(0,13)+':00Z';
 const from=last.t-72*3600000,to=last.t+48*3600000;
 const s=rows.filter(r=>r.t>from&&r.t<=to);
 return {source:'UHSLC near-real-time (RAPID) station '+id,id,datum:'MLLW',units:'m',stationUtcOffset:tz,
  last:{t:iso(last.t),obs:r3(last.obs),pred:r3(last.pred),res:r3(last.res)},
  start:iso(s[0].t),obs:s.map(r=>r.t<=last.t?r3(r.obs):null),pred:s.map(r=>r3(r.pred))};
}
function convertSla(text){
 const L=String(text).split(/\r?\n/).filter(Boolean);
 if(L[0]!=='time,latitude,longitude,sla'||L.length<3)throw Error('sla: header');
 const [t,la,lo,v]=L[2].split(',');
 if(!/^\d{4}-\d\d-\d\dT/.test(t))throw Error('sla: time');
 const sla=n(v);
 return {source:'NOAA/NESDIS sea surface height anomaly from altimetry (CoastWatch nesdisSSH1day)',time:t,lat:+la,lon:+lo,sla:sla===null?null:Math.round(sla*1000)/1000,units:'m'};
}
module.exports={IDS,gaugeUrl,slaUrl,snap,convertGauge,convertSla};
