/* Relay for observed sea level (Owner-approved 2026-12-22, EARTH-004 round 3: UHSLC tide gauges and
   compliant satellite altimetry). Exactly one of:
   ?gauge=<UHSLC id>   id must be in assets/data/earth/sealevel-stations.json; fixed UHSLC RAPID file.
   ?sla=<lat>,<lon>    snapped to the 0.25-degree altimetry grid (other spellings refused), one value
                       from NOAA CoastWatch ERDDAP nesdisSSH1day.
   No URL or free-form parameter reaches upstream. 1 MB body cap, 15 s timeout, CDN cache 30 min
   (gauges, which update hourly) or 12 h (daily altimetry). */
'use strict';
const {IDS,gaugeUrl,slaUrl,snap,convertGauge,convertSla}=require('./_lib/sealevel.js');
const MAX=1024*1024;
async function readCapped(r){
 if(!r.body||!r.body.getReader){const b=Buffer.from(await r.arrayBuffer());if(b.length>MAX)throw Error('too large');return b;}
 const rd=r.body.getReader(),parts=[];let n=0;
 for(;;){const {done,value}=await rd.read();if(done)break;n+=value.length;if(n>MAX){await rd.cancel().catch(()=>{});throw Error('too large');}parts.push(Buffer.from(value));}
 return Buffer.concat(parts,n);
}
function bad(res,msg){res.statusCode=400;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','public, max-age=3600');res.end(JSON.stringify({error:msg}));}
module.exports=async function handler(req,res){
 res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='GET'&&req.method!=='HEAD'){res.setHeader('Allow','GET, HEAD');res.statusCode=405;return res.end();}
 let q;try{q=new URL(req.url,'http://relay').searchParams;}catch(_){return bad(res,'bad request');}
 const keys=[...q.keys()];
 if(keys.length!==1||!['gauge','sla'].includes(keys[0]))return bad(res,'use exactly one of gauge=<id> or sla=<lat>,<lon>');
 let url,conv,maxAge;
 if(keys[0]==='gauge'){
  const raw=q.get('gauge');if(!/^[1-9]\d{0,2}$/.test(raw)||!IDS.has(+raw))return bad(res,'unknown gauge');
  const id=+raw;url=gaugeUrl(id);conv=t=>convertGauge(t,id);maxAge=1800;
 }else{
  const m=/^(-?\d{1,2}\.\d{3}),(-?\d{1,3}\.\d{3})$/.exec(q.get('sla')||'');
  if(!m)return bad(res,'sla must be lat,lon on the 0.25-degree grid');
  const lat=+m[1],lon=+m[2];
  if(snap(lat,90)!==lat||snap(lon,180)!==lon||Math.abs(lat)>90||Math.abs(lon)>180)return bad(res,'sla must be lat,lon on the 0.25-degree grid');
  url=slaUrl(lat.toFixed(3),lon.toFixed(3));conv=convertSla;maxAge=43200;
 }
 try{
  const r=await fetch(url,{signal:AbortSignal.timeout(15000),headers:{'User-Agent':'sercle-earth-relay'}});
  if(!r.ok)throw Error('upstream HTTP '+r.status);
  if(Number(r.headers.get('content-length'))>MAX)throw Error('too large');
  const body=JSON.stringify(conv((await readCapped(r)).toString('utf8')));
  res.statusCode=200;res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Cache-Control','public, max-age=600, s-maxage='+maxAge+', stale-while-revalidate=3600');
  res.end(req.method==='HEAD'?undefined:body);
 }catch(e){
  res.statusCode=502;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','public, max-age=60, s-maxage=300');
  res.end(JSON.stringify({error:'sea level unavailable'}));
 }
};
