/* Relay for real lightning: NOAA GOES-East and GOES-West Geostationary Lightning Mapper flashes of the
   last 10 minutes (Owner-approved 2026-12-22, EARTH-004 round 3). No parameters are accepted. Upstream
   is fixed: the NOAA open-data S3 hourly listings and those files themselves (NetCDF4, read by
   _lib/hdf5-glm.js), with UCAR THREDDS OPeNDAP text for the same files only as a fallback.
   Caps: 512 KB per upstream body, 8 s per request, 6 requests at a time, 20 s overall; the CDN keeps
   the result 5 minutes, so upstream sees at most about 12 refreshes an hour whatever the traffic.
   Coverage is the two satellites' view (the Americas, Atlantic and eastern/central Pacific); the page
   says so and never presents it as global. */
'use strict';
const L=require('./_lib/lightning.js');
const {readGlmFlashes}=require('./_lib/hdf5-glm.js');
const MAX=512*1024;
// The overall deadline is hard: no request starts after it, and each request's timeout ends at it.
// The 512 KB cap is applied while the body streams in, so an oversized body is never buffered.
async function bytes(url,deadline){
 const ms=Math.min(8000,deadline-Date.now());if(!(ms>0))throw Error('deadline');
 const ac=new AbortController(),signal=AbortSignal.any([AbortSignal.timeout(ms),ac.signal]);
 try{
  const r=await fetch(url,{signal,headers:{'User-Agent':'sercle-earth-relay'}});
  if(!r.ok)throw Error('HTTP '+r.status);
  if(Number(r.headers.get('content-length'))>MAX)throw Error('too large');
  if(!r.body){const b=Buffer.from(await r.arrayBuffer());if(b.length>MAX)throw Error('too large');return b;}
  const parts=[];let n=0;const rd=r.body.getReader();
  for(;;){const {done,value}=await rd.read();if(done)break;n+=value.length;if(n>MAX){ac.abort();throw Error('too large');}parts.push(Buffer.from(value));}
  return Buffer.concat(parts,n);
 }finally{ac.abort();}
}
const text=(url,deadline)=>bytes(url,deadline).then(b=>b.toString('utf8'));
// One file's flashes: the NetCDF4 file on S3 first, THREDDS text for the same file if that fails.
async function flashes(f,deadline){
 if(Date.now()>=deadline)throw Error('deadline');
 try{const x=readGlmFlashes(await bytes(L.fileUrl(f),deadline));return {lat:Array.from(x.flash_lat),lon:Array.from(x.flash_lon),via:'s3'};}
 catch(_){return {...L.parseAscii(await text(L.opendapUrl(f),deadline)),via:'thredds'};}
}
async function pool(items,n,fn){const out=new Array(items.length);let i=0;await Promise.all(Array.from({length:n},async()=>{while(i<items.length){const k=i++;out[k]=await fn(items[k]).catch(()=>null);}}));return out;}
module.exports=async function handler(req,res){
 res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='GET'&&req.method!=='HEAD'){res.setHeader('Allow','GET, HEAD');res.statusCode=405;return res.end();}
 let q='';try{q=new URL(req.url,'http://relay').search;}catch(_){q='?';}
 if(q){res.statusCode=400;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','public, max-age=3600');return res.end(JSON.stringify({error:'no parameters accepted'}));}
 const now=Date.now(),deadline=now+20000;
 try{
  const hours=[now];if(new Date(now).getUTCMinutes()<11)hours.push(now-3600000);
  const lists=await pool(Object.keys(L.SATS).flatMap(s=>hours.map(h=>[+s,h])),4,([s,h])=>text(L.listUrl(s,h),deadline).then(x=>L.parseList(x,s)));
  if(lists.every(x=>x===null))throw Error('no listing');
  const files=L.recent(lists.filter(Boolean).flat(),now);
  const got=await pool(files,6,f=>flashes(f,deadline).then(x=>({f,...x})));
  const parts=got.filter(Boolean),missing=files.length-parts.length;
  if(files.length&&!parts.length)throw Error('no files');
  const sats=Object.fromEntries(Object.keys(L.SATS).map(s=>[s,{files:parts.filter(p=>p.f.sat===+s).length,expected:files.filter(f=>f.sat===+s).length,subLon:L.SATS[s].lon}]));
  const via={s3:parts.filter(p=>p.via==='s3').length,thredds:parts.filter(p=>p.via==='thredds').length};
  const body=JSON.stringify({source:'NOAA GOES-R GLM L2 flashes (GOES-East G19, GOES-West G18) from the NetCDF4 files on NOAA open data on AWS (UCAR THREDDS as fallback)',filesVia:via,
   retrieved:new Date(now).toISOString().slice(0,19)+'Z',windowMinutes:10,from:files[0]?new Date(files[0].t).toISOString().slice(0,19)+'Z':null,to:files.length?new Date(files[files.length-1].t+20000).toISOString().slice(0,19)+'Z':null,
   missingFiles:missing,satellites:sats,fields:['lat','lon','fileStartUnixSeconds'],flashes:L.combine(parts)});
  res.statusCode=200;res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Cache-Control','public, max-age=120, s-maxage=300, stale-while-revalidate=120');
  res.end(req.method==='HEAD'?undefined:body);
 }catch(e){
  res.statusCode=502;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','public, max-age=60, s-maxage=120');
  res.end(JSON.stringify({error:'lightning unavailable'}));
 }
};
