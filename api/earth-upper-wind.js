/* Relay for NOAA GFS upper-air wind (200, 250, 300, 500, 700, 850 hPa) for the Earth page. UCAR THREDDS serves
   the data keyless but without CORS, so the browser cannot read it directly. This function makes
   one fixed upstream query per level (no caller-supplied URL or parameters beyond the level and grid),
   converts the grid to compact JSON, and lets the Vercel CDN cache it for 3 hours.
   Approved by the Owner on 2026-12-21 (EARTH-004). Optional grid=1 (native GFS 1-degree grid, 0.63 MB of JSON,
   0.18 MB gzipped) approved 2026-12-26 (PANORAE-EARTH-009); without it the 2-degree grid, as before. */
'use strict';
const {LEVELS,GRIDS,convert,upstreamUrl}=require('./_lib/upper-wind.js');
const MAX_BYTES=2*1024*1024;
// Read the body, stopping as soon as it passes MAX_BYTES (also without Content-Length).
async function readCapped(r){
 if(!r.body||!r.body.getReader){const b=new Uint8Array(await r.arrayBuffer());if(b.length>MAX_BYTES)throw Error('upstream too large');return b;}
 const reader=r.body.getReader(),parts=[];let n=0;
 for(;;){
  const {done,value}=await reader.read();if(done)break;
  n+=value.length;if(n>MAX_BYTES){await reader.cancel().catch(()=>{});throw Error('upstream too large');}
  parts.push(value);
 }
 const out=new Uint8Array(n);let o=0;for(const p of parts){out.set(p,o);o+=p.length;}
 return out;
}
module.exports=async function handler(req,res){
 res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='GET'&&req.method!=='HEAD'){res.setHeader('Allow','GET, HEAD');res.statusCode=405;return res.end();}
 // Only the exact spellings of LEVELS ("250", not "0250" or "250.0"): one CDN cache entry per level.
 let raw=null;try{raw=new URL(req.url,'http://relay').searchParams.get('level');}catch(_){}
 const level=LEVELS.map(String).includes(raw)?Number(raw):NaN;
 if(!LEVELS.includes(level)){
  res.statusCode=400;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','public, max-age=3600');
  return res.end(JSON.stringify({error:'level must be one of '+LEVELS.join(', ')}));
 }
 // grid: absent (2 degrees, as before) or exactly "1" or "2"; no other parameter changes the upstream query.
 let grids=[];try{grids=new URL(req.url,'http://relay').searchParams.getAll('grid');}catch(_){}
 const rawGrid=grids.length?grids[0]:null;
 const grid=grids.length>1?NaN:rawGrid===null?2:GRIDS.map(String).includes(rawGrid)?Number(rawGrid):NaN;
 if(!GRIDS.includes(grid)){
  res.statusCode=400;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','public, max-age=3600');
  return res.end(JSON.stringify({error:'grid must be one of '+GRIDS.join(', ')}));
 }
 try{
  const r=await fetch(upstreamUrl(level,grid),{signal:AbortSignal.timeout(20000),headers:{'User-Agent':'sercle-earth-relay'}});
  if(!r.ok)throw Error('upstream HTTP '+r.status);
  const len=Number(r.headers.get('content-length'));if(len>MAX_BYTES)throw Error('upstream too large');
  const buf=await readCapped(r);
  const body=JSON.stringify(convert(buf,level,grid));
  res.statusCode=200;
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Cache-Control','public, max-age=900, s-maxage=10800, stale-while-revalidate=3600');
  res.end(req.method==='HEAD'?undefined:body);
 }catch(e){
  res.statusCode=502;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','public, max-age=60, s-maxage=300');
  res.end(JSON.stringify({error:'upper-air wind unavailable'}));
 }
};
