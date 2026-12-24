/* Relay for NOAA AOML near-real-time geostrophic surface currents for the Earth page. The ERDDAP
   servers that publish them send no CORS headers, so the browser cannot read them directly. This
   function makes one fixed upstream query (no caller-supplied URL or parameters), converts the
   1-degree grid to compact JSON and lets the Vercel CDN cache it for 6 hours (the data are daily).
   Same pattern as the upper-air wind relay approved by the Owner on 2026-12-21. */
'use strict';
const {convert,UPSTREAM}=require('./_lib/currents.js');
const MAX_BYTES=2*1024*1024;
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
 try{
  const r=await fetch(UPSTREAM,{signal:AbortSignal.timeout(20000),headers:{'User-Agent':'sercle-earth-relay'}});
  if(!r.ok)throw Error('upstream HTTP '+r.status);
  const len=Number(r.headers.get('content-length'));if(len>MAX_BYTES)throw Error('upstream too large');
  const body=JSON.stringify(convert(await readCapped(r)));
  res.statusCode=200;
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Cache-Control','public, max-age=1800, s-maxage=21600, stale-while-revalidate=21600');
  res.end(req.method==='HEAD'?undefined:body);
 }catch(e){
  res.statusCode=502;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','public, max-age=60, s-maxage=300');
  res.end(JSON.stringify({error:'ocean currents unavailable'}));
 }
};
