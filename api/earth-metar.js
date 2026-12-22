/* Relay for current METAR airport observations worldwide (NOAA Aviation Weather Center). The AWC
   cache file is gzip CSV without CORS. This function fetches the one fixed file (no caller-supplied
   URL or parameters), checks sizes, converts it to compact JSON and lets the Vercel CDN cache it for
   10 minutes, so upstream sees at most a few requests per hour whatever the traffic.
   Approved by the Owner on 2026-12-22 (EARTH-004 round 3: METAR relay). */
'use strict';
const zlib=require('zlib');
const {convert,UPSTREAM}=require('./_lib/metar.js');
const MAX_GZ=3*1024*1024,MAX_CSV=16*1024*1024;
async function readCapped(r,max){
 if(!r.body||!r.body.getReader){const b=Buffer.from(await r.arrayBuffer());if(b.length>max)throw Error('upstream too large');return b;}
 const reader=r.body.getReader(),parts=[];let n=0;
 for(;;){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>max){await reader.cancel().catch(()=>{});throw Error('upstream too large');}parts.push(Buffer.from(value));}
 return Buffer.concat(parts,n);
}
module.exports=async function handler(req,res){
 res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='GET'&&req.method!=='HEAD'){res.setHeader('Allow','GET, HEAD');res.statusCode=405;return res.end();}
 // No parameters are accepted: any query string is refused, so there is exactly one cache entry.
 let q='';try{q=new URL(req.url,'http://relay').search;}catch(_){q='?';}
 if(q){res.statusCode=400;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','public, max-age=3600');return res.end(JSON.stringify({error:'no parameters accepted'}));}
 try{
  const r=await fetch(UPSTREAM,{signal:AbortSignal.timeout(20000),headers:{'User-Agent':'sercle-earth-relay'}});
  if(!r.ok)throw Error('upstream HTTP '+r.status);
  const len=Number(r.headers.get('content-length'));if(len>MAX_GZ)throw Error('upstream too large');
  const gz=await readCapped(r,MAX_GZ);
  const csv=zlib.gunzipSync(gz,{maxOutputLength:MAX_CSV}).toString('utf8');
  const body=JSON.stringify(convert(csv));
  res.statusCode=200;
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Cache-Control','public, max-age=300, s-maxage=600, stale-while-revalidate=600');
  res.end(req.method==='HEAD'?undefined:body);
 }catch(e){
  res.statusCode=502;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','public, max-age=60, s-maxage=120');
  res.end(JSON.stringify({error:'METAR observations unavailable'}));
 }
};
