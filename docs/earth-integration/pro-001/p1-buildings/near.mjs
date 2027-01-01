// EARTH-PRO-001 P1.3 3D-building near-view probe (headless Chromium with GPU = simulation; not a physical device).
// CAND=<panorae-candidate> node near.mjs <out>
import {open} from '../tools/cand-context.mjs';import fs from 'fs';
const OUT=process.argv[2]||'out';fs.mkdirSync(OUT,{recursive:true});
const {b,ctx,p,errors}=await open();
await ctx.addInitScript(()=>{let C;Object.defineProperty(window,'Cesium',{configurable:true,get(){return C},set(v){C=v;try{
 const R=v.Scene.prototype.render;v.Scene.prototype.render=function(...a){window.__probeScene=this;return R.apply(this,a)};}catch(e){}}});
 window.__long=[];try{new PerformanceObserver(l=>{for(const e of l.getEntries())window.__long.push(e.duration)}).observe({type:'longtask',buffered:true});}catch(_){}});
const fails=[];p.on('requestfailed',r=>fails.push(new URL(r.url()).host+' '+(r.failure()?.errorText||'')));
await p.goto('https://panorae.sercle.com/',{waitUntil:'domcontentloaded',timeout:90000});
let f=null;for(let i=0;i<60&&!f;i++){await p.waitForTimeout(1000);for(const fr of p.frames())if(await fr.evaluate(()=>!!window.__probeScene).catch(()=>false)){f=fr;break;}}
await p.waitForTimeout(5000);
if(process.env.OFF)await f.evaluate(k=>{for(const x of k.split(',')){const i=document.querySelector(`[data-layer="${x}"]`);if(i&&i.checked)i.click();}},process.env.OFF);
const SITES=(process.env.SITES||'tokyo-shinjuku,139.700,35.690;new-york-midtown,-73.985,40.754;hong-kong-central,114.158,22.281').split(';').map(x=>{const [n,a,c]=x.split(',');return [n,+a,+c]});
const cdp=process.env.PROFILE?await ctx.newCDPSession(p):null;if(cdp){await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:500});}
const res=[];
for(const [name,lon,lat] of SITES){
 if(cdp)await cdp.send('Profiler.start');
 const r=await f.evaluate(async([lon,lat])=>{const C=window.Cesium,s=window.__probeScene;
  const ts=[];for(let i=0;i<s.primitives.length;i++){const q=s.primitives.get(i);if(q instanceof C.Cesium3DTileset)ts.push(q);}
  s.camera.setView({destination:C.Cartesian3.fromDegrees(lon,lat-0.05,40000),orientation:{heading:0,pitch:C.Math.toRadians(-60),roll:0}});await new Promise(r=>setTimeout(r,1500));window.__long.length=0;const t0=performance.now();
  s.camera.flyTo({destination:C.Cartesian3.fromDegrees(lon,lat-0.012,650),orientation:{heading:0,pitch:C.Math.toRadians(-22),roll:0},duration:3.5});
  const frames=[],arrived=[];let last=performance.now(),loadedAt=null,maxMem=0;
  await new Promise(res=>{const end=t0+25000;let k=0;function tick(){const n=performance.now();frames.push(n-last);if(n>t0+4000)arrived.push(n-last);last=n;
    if(n>t0+3000&&n<t0+20000&&(k++%8===0))s.camera.rotateRight(0.002);
    const all=ts.every(t=>!t.show||t.tilesLoaded)&&s.globe.tilesLoaded;if(n>t0+3000&&all&&loadedAt===null)loadedAt=n-t0;
    for(const t of ts)maxMem=Math.max(maxMem,t.totalMemoryUsageInBytes||0);
    s.requestRender();if(n<end)requestAnimationFrame(tick);else res();}requestAnimationFrame(tick);});
  frames.sort((a,b)=>a-b);const pct=q=>Math.round(frames[Math.floor(frames.length*q)]);
  arrived.sort((a,b)=>a-b);return {arrivedMax:Math.round(arrived.at(-1)||0),arrivedOver250:arrived.filter(x=>x>250).length,tilesets:ts.length,sse:ts.map(t=>t.maximumScreenSpaceError),frames:frames.length,fps:Math.round(frames.length/25),p50:pct(.5),p95:pct(.95),max:Math.round(frames.at(-1)),over100:frames.filter(x=>x>100).length,over250:frames.filter(x=>x>250).length,
   longTasks:window.__long.length,longMax:Math.round(Math.max(0,...window.__long)),loadedAt:loadedAt&&Math.round(loadedAt),tileMemMB:Math.round(maxMem/1e6)};},[lon,lat]);
 if(cdp){const {profile}=await cdp.send('Profiler.stop');const byId=new Map(profile.nodes.map(n=>[n.id,n]));const parent=new Map();for(const n of profile.nodes)for(const c of n.children||[])parent.set(c,n.id);
  const dt=profile.timeDeltas,S=profile.samples;const idle=id=>/^\((idle|program|garbage collector)\)$/.test(byId.get(id).callFrame.functionName)&&byId.get(id).callFrame.functionName==='(idle)';
  // busy runs
  const runs=[];let st=-1,acc=0;for(let i=0;i<S.length;i++){if(!idle(S[i])){if(st<0){st=i;acc=0;}acc+=dt[i]||0;}else if(st>=0){runs.push([st,i,acc]);st=-1;}}
  runs.sort((x,y)=>y[2]-x[2]);const rep=[];
  for(const [s0,s1,us] of runs.slice(0,4)){const incl=new Map();for(let i=s0;i<s1;i++){const seen=new Set();let id=S[i];while(id){const cf=byId.get(id).callFrame;const k=(cf.functionName||'(anon)')+' '+cf.url.split('/').pop()+':'+cf.lineNumber;if(!seen.has(k)){seen.add(k);incl.set(k,(incl.get(k)||0)+(dt[i]||0));}id=parent.get(id);}}
   rep.push('BUSY '+Math.round(us/1000)+'ms\n'+[...incl].filter(([k])=>!/^\(root\)|^\(program\)/.test(k)).sort((x,y)=>y[1]-x[1]).slice(0,22).map(([k,v])=>'  '+Math.round(v/1000)+'ms '+k).join('\n'));}
  fs.writeFileSync(`${OUT}/${name}-busy.txt`,rep.join('\n'));console.log(rep.join('\n'));}
 await p.screenshot({path:`${OUT}/${name}.jpg`,type:'jpeg',quality:65});res.push({name,...r});console.log(name,JSON.stringify(r));
}
const fc={};for(const x of fails)fc[x]=(fc[x]||0)+1;
fs.writeFileSync(`${OUT}/near.json`,JSON.stringify({when:new Date().toISOString(),kind:'headless Chromium, ANGLE d3d11 GPU (simulation)',cand:!!process.env.CAND,errors,fails:fc,res},null,1));
console.log('fails',fc,'errors',errors);await b.close();
