// Regression for the 1-degree upper-air wind grid (PANORAE-EARTH-009): relay grid option (api/earth-upper-wind.js,
// api/_lib/upper-wind.js) and the V20 page patch (earth-wind.js: 1 degree first, 2 degrees as fallback).
// Plain Node, no packages, no network: upstream and relay responses come from recorded fixtures.
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const D=path.join(__dirname,'..'),src=f=>fs.readFileSync(path.join(D,'src',f),'utf8'),fix=f=>new Uint8Array(fs.readFileSync(path.join(D,'fixtures',f)));
const results=[];
function check(name,cond,detail){const ok=!!cond;results.push({name,ok});console.log((ok?'PASS ':'FAIL ')+name+(ok||!detail?'':'  -- '+detail));}
const W=require(path.join(D,'src/api/_lib/upper-wind.js'));
const NC={1:fix('up-250-s1.nc'),2:fix('up-250-s2.nc')};
// --- relay library
const u1=W.upstreamUrl(250,1),u2=W.upstreamUrl(250,2),u0=W.upstreamUrl(250);
check('default upstream query is the 2-degree one',u0===u2&&/horizStride=2&/.test(u0));
check('grid 1 differs only in horizStride=1',u1===u2.replace('horizStride=2&','horizStride=1&'));
check('upstream host and dataset fixed',[u1,u2].every(u=>u.startsWith('https://thredds.ucar.edu/thredds/ncss/grid/grib/NCEP/GFS/Global_onedeg/Best?')));
let rej=0;for(const g of [0.5,'1',3,0,null])try{W.upstreamUrl(250,g);}catch(_){rej++;}
check('upstreamUrl rejects other grids',rej===5);
const j1=W.convert(NC[1],250,1),j2=W.convert(NC[2],250,2);
check('1-degree fixture converts to 181 x 360, step 1',j1.nlat===181&&j1.nlon===360&&j1.dlat===-1&&j1.dlon===1&&j1.lat0===90&&j1.lon0===0);
check('2-degree fixture converts to 91 x 180, step 2 (unchanged)',j2.nlat===91&&j2.nlon===180&&j2.dlat===-2&&j2.dlon===2&&j2.lat0===90&&j2.lon0===0);
check('convert default grid is 2',JSON.stringify(W.convert(NC[2],250))===JSON.stringify(j2));
let mis=0;try{W.convert(NC[2],250,1);}catch(e){mis+=/wrong grid spacing/.test(e.message);}try{W.convert(NC[1],250,2);}catch(e){mis+=/wrong grid spacing/.test(e.message);}
check('convert refuses a grid of the wrong spacing',mis===2);
let same=true;for(let r=0;r<91&&same;r++)for(let c=0;c<180;c++){if(j1.u[2*r*360+2*c]!==j2.u[r*180+c]||j1.v[2*r*360+2*c]!==j2.v[r*180+c]){same=false;break;}}
check('every 2-degree node equals the 1-degree node at the same point',same&&j1.time===j2.time);
const b1=JSON.stringify(j1).length;
check('1-degree JSON under 1 MB and upstream under the 2 MB cap',b1<1048576&&NC[1].length<2*1048576,'json '+b1);
// --- relay handler
const H=require(path.join(D,'src/api/earth-upper-wind.js'));let calls=[];
global.fetch=async url=>{calls.push(url);const s=/horizStride=1&/.test(url)?1:2;const b=NC[s];
 return {ok:true,status:200,headers:{get:k=>k.toLowerCase()==='content-length'?String(b.length):null},body:null,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length)};};
const call=async url=>{calls=[];const r={h:{},statusCode:0,setHeader(k,v){this.h[k]=v;},end(b){this.body=b;}};await H({method:'GET',url},r);return r;};
(async()=>{
 let r=await call('/api/earth-upper-wind?level=250');
 check('no grid: 2-degree upstream, 180 columns',r.statusCode===200&&calls.length===1&&/horizStride=2&/.test(calls[0])&&JSON.parse(r.body).nlon===180);
 check('cache headers unchanged',r.h['Cache-Control']==='public, max-age=900, s-maxage=10800, stale-while-revalidate=3600');
 r=await call('/api/earth-upper-wind?level=250&grid=1');
 check('grid=1: 1-degree upstream, 360 columns',r.statusCode===200&&calls.length===1&&/horizStride=1&/.test(calls[0])&&JSON.parse(r.body).nlon===360);
 r=await call('/api/earth-upper-wind?level=250&grid=2');
 check('grid=2: 2-degree upstream',r.statusCode===200&&/horizStride=2&/.test(calls[0]));
 let bad=0;for(const q of ['01','1.0','0.5','','3','1%20','one'])
  {r=await call('/api/earth-upper-wind?level=250&grid='+q);if(r.statusCode===400&&calls.length===0)bad++;}
 check('other grid spellings: 400, no upstream request',bad===7);
 r=await call('/api/earth-upper-wind?level=250&grid=1&grid=2');
 check('repeated grid: 400, no upstream request',r.statusCode===400&&calls.length===0);
 r=await call('/api/earth-upper-wind?level=999&grid=1');
 check('invalid level still 400',r.statusCode===400&&calls.length===0);
 r=await call('/api/earth-upper-wind?level=250&grid=1&url=https://example.com');
 check('extra parameters do not change the upstream query',calls.length===1&&calls[0]===u1);
 // --- V20 page patch
 const BASE=src('v20-earth-wind.js'),PATCHED=src('earth-wind.js'),PATCH=src('wind-1deg-v20.patch');
 check('base is the recorded V20 earth-wind.js',crypto.createHash('sha256').update(BASE).digest('hex')==='e3448528012fe4d8ad1649285894766c2b3f59d274962466d6f39263daaba315');
 function apply(base,patch){const B=base.split('\n'),out=[];let i=0;const L=patch.split('\n');
  for(let k=0;k<L.length;k++){const m=/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(L[k]);if(!m)continue;const start=+m[1]-1;
   while(i<start)out.push(B[i++]);
   for(k++;k<L.length&&!L[k].startsWith('@@');k++){const l=L[k];if(l.startsWith('\\'))continue;
    if(l.startsWith(' ')){if(B[i]!==l.slice(1))throw Error('context mismatch at '+(i+1));out.push(B[i++]);}
    else if(l.startsWith('-')){if(B[i]!==l.slice(1))throw Error('removal mismatch at '+(i+1));i++;}
    else if(l.startsWith('+'))out.push(l.slice(1));}
   k--;}
  while(i<B.length)out.push(B[i++]);return out.join('\n');}
 let applied=null;try{applied=apply(BASE,PATCH);}catch(e){console.log(e.message);}
 check('patch applies cleanly to V20 and gives the patched file',applied===PATCHED);
 let parses=true;try{new vm.Script(PATCHED);}catch(e){parses=false;}
 check('patched file parses',parses);
 const rm=PATCH.split('\n').filter(l=>l.startsWith('-')&&!l.startsWith('---'));
 check('patch removes only the old relay fetch lines',rm.length===4&&rm.every(l=>/earth-upper-wind|relay HTTP|parseRelay|level mismatch/.test(l)));
 check('no toolbar, status text or level list changed',!/LEVEL_TEXT|status\(|setLevel|querySelector|innerHTML/.test(PATCH.split('\n').filter(l=>l.startsWith('+')).join('\n')));
 // relayField from the patched file, with V20 EarthWindCore and a mocked fetch
 const ctx={window:{},console,AbortSignal,Error,JSON};vm.createContext(ctx);vm.runInContext(src('earth-wind-core.js'),ctx);
 const fn=/async function relayField\(want\)\{[\s\S]*?\n\}\r?\n/.exec(PATCHED)[0];
 vm.runInContext('var K=()=>window.EarthWindCore;'+fn+';this.relayField=relayField;',ctx);
 const ok=j=>({ok:true,status:200,json:async()=>JSON.parse(JSON.stringify(j))});
 const run=async beh=>{const seen=[];ctx.fetch=async u=>{seen.push(u);return beh(u);};let f=null,err=null;try{f=await ctx.relayField(250);}catch(e){err=e;}return {seen,f,err};};
 let x=await run(u=>ok(/grid=1/.test(u)?j1:j2));
 check('page asks for grid=1 first and uses it',x.seen.length===1&&/level=250&grid=1$/.test(x.seen[0])&&x.f?.nlon===360);
 x=await run(u=>/grid=1/.test(u)?{ok:false,status:502,json:async()=>({})}:ok(j2));
 check('HTTP error on 1 degree: falls back to the 2-degree request',x.seen.length===2&&/level=250$/.test(x.seen[1])&&x.f?.nlon===180);
 x=await run(u=>{if(/grid=1/.test(u))throw Error('network');return ok(j2);});
 check('network error on 1 degree: falls back',x.seen.length===2&&x.f?.nlon===180);
 x=await run(u=>/grid=1/.test(u)?{ok:true,status:200,json:async()=>{throw SyntaxError('bad json');}}:ok(j2));
 check('unparseable 1-degree response: falls back',x.seen.length===2&&x.f?.nlon===180);
 x=await run(u=>/grid=1/.test(u)?ok({...j1,u:j1.u.slice(1)}):ok(j2));
 check('incomplete 1-degree grid: falls back',x.seen.length===2&&x.f?.nlon===180);
 x=await run(u=>/grid=1/.test(u)?ok({...j1,level:200}):ok(j2));
 check('wrong level in 1-degree response: falls back',x.seen.length===2&&x.f?.nlon===180);
 x=await run(u=>ok(j2));
 check('relay without the grid option (answers 2 degrees): used as is, one request',x.seen.length===1&&x.f?.nlon===180);
 x=await run(u=>({ok:false,status:502,json:async()=>({})}));
 check('both fail: error reaches the caller (page shows unavailable)',x.seen.length===2&&x.f===null&&x.err);
 // sampling the 1-degree field with V20 EarthWindCore
 const K=ctx.window.EarthWindCore,F1=K.parseRelay(j1),F2=K.parseRelay(j2);
 const n=K.sample(F1,40,100),node=[j1.u[50*360+100]*.01,j1.v[50*360+100]*.01];
 check('1-degree sample at a node equals the node',n&&Math.abs(n.u-node[0])<1e-4&&Math.abs(n.v-node[1])<1e-4);
 let seam=0,inner=0;const sp=(f,la,lo)=>{const s=K.sample(f,la,lo);return Math.hypot(s.u,s.v);};
 for(let la=-80;la<=80;la+=1){seam=Math.max(seam,Math.abs(sp(F1,la,359.95)-sp(F1,la,0.05)));inner=Math.max(inner,Math.abs(sp(F1,la,179.95)-sp(F1,la,180.05)));}
 check('no seam at 0/360 degrees (jump no larger than twice an interior one)',seam<=2*inner+0.5,'seam '+seam+' inner '+inner);
 const failed=results.filter(r=>!r.ok).map(r=>r.name);
 fs.writeFileSync(path.join(__dirname,'results.json'),JSON.stringify({count:results.length,pass:failed.length===0,failed},null,1));
 console.log(results.length+' checks, '+failed.length+' failed');process.exit(failed.length?1:0);
})().catch(e=>{console.log('FATAL',e&&e.stack||e);fs.writeFileSync(path.join(__dirname,'results.json'),JSON.stringify({count:results.length,pass:false,failed:['fatal']}));process.exit(1);});
