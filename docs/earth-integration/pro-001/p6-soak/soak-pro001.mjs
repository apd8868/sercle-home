// EARTH-PRO-001 P6.4 stability soak of the Panorae candidate: a copy of soak-v2.mjs (EARTH-004 r3 harness) that serves
// <buildDir>/panorae-candidate at the site root (relays from <buildDir>/api) and drives the globe inside the Panorae
// page's earth-runtime frame. Same gate, measurements and cycle as v2. Own port 4329, lock, stop file and browser marker.
// Usage: node soak-pro001.mjs <minutes> <outdir> <buildDir>
// Started from the EARTH-PRO-001 session as a background job (not the v2 scheduled task),
// which does not depend on any Claude Code session once started. Separate port (4329), browser marker (--soak-pro001-profile), lock file
// and stop file from soak-v2.mjs and soak-next.mjs, so it can run beside them without touching them.
// Covers: 1 wind + currents together; 2 clouds/rain/weather auto refresh; 3 seafloor, sea temperature
// and sea ice; 4 day/night, sun and moon; 5 street map and 3D buildings; 6 network loss and recovery;
// 7 host CPU, GPU utilisation, VRAM, memory by process, frame rate; 8 resource release after repeated
// layer toggling. Stop: create soak/STOP-pro001 (ends at the next minute) or stop this process by its id.
import {chromium} from 'file:///C:/GitHub/earth-timeline-globe/node_modules/playwright/index.mjs';
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {execSync} from 'node:child_process';import os from 'node:os';
const require=createRequire(import.meta.url);
const HERE=path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/,'$1');
const MIN=Number(process.argv[2]||1440),OUT=path.resolve(HERE,process.argv[3]||'run-v2'),ROOT=path.resolve(HERE,process.argv[4]||'').replace(/\\/g,'/');
const PORT=4329,MARK='--soak-pro001-profile',LOCK=path.join(HERE,'soak-pro001.lock'),STOPF=path.join(HERE,'STOP-pro001');
// Single instance: refuse to start while another v2 soak holds the lock and its process is alive.
const alive=pid=>{try{process.kill(pid,0);return true;}catch(e){return e.code==='EPERM';}};
if(fs.existsSync(LOCK)){const old=+fs.readFileSync(LOCK,'utf8');if(old&&alive(old)){console.error('another v2 soak is running, pid',old);process.exit(3);}}
fs.writeFileSync(LOCK,String(process.pid));
const unlock=()=>{try{if(+fs.readFileSync(LOCK,'utf8')===process.pid)fs.unlinkSync(LOCK);}catch(_){}};
process.on('exit',unlock);
// Host resource gate (rule agreed with the AE-V1 VM line 2026-12-23: host tests > 1 h and > 2 GB queue here).
// Blocks until one worker slot is reserved; the reservation is released when this process exits.
// Estimate from run-v2-b: renderer ~2.5 GB + browser ~2.4 GB + GPU process -> 6 GB, VRAM ~2 GB.
{const {execFileSync}=await import('node:child_process');
 const PY='C:/Users/apd88/AppData/Local/Programs/Python/Python312/python.exe',GATE='C:/Sercle-Test-VMs/Sercle-AE-V1/host/host_resource_gate.py';
 try{console.log(new Date().toISOString(),'gate:',execFileSync(PY,[GATE,'--per-worker-gb',String(process.env.SOAK_GATE_GB||6),'--vram-gb','2','--want','1','--name','earth-soak-pro001','--owner-pid',String(process.pid),'--max-wait','7200'],{encoding:'utf8',windowsHide:true}).trim().slice(0,300));}
 catch(e){console.error(new Date().toISOString(),'gate refused or timed out:',String(e.stdout||e.message).slice(0,300));process.exit(4);}}
fs.mkdirSync(OUT,{recursive:true});
let seg=1;const log=o=>fs.appendFileSync(path.join(OUT,'seg-'+String(seg).padStart(2,'0')+'.jsonl'),JSON.stringify({t:new Date().toISOString(),...o})+'\n');
process.on('uncaughtException',e=>{log({fatal:String(e&&e.stack||e).slice(0,400)});process.exit(1);});
process.on('unhandledRejection',e=>{log({fatal:String(e&&e.stack||e).slice(0,400)});process.exit(1);});
const BUILD=fs.readFileSync(ROOT+'/BUILD.txt','utf8').trim();
const v=JSON.parse(fs.readFileSync(ROOT+'/vercel.json','utf8'));
const csp=v.headers.find(h=>h.source==='/earth').headers.find(x=>x.key==='Content-Security-Policy').value;
const API={};for(const n of ['earth-upper-wind','earth-currents','earth-metar','earth-lightning','earth-sealevel'])if(fs.existsSync(ROOT+'/api/'+n+'.js'))API['/api/'+n]=require(ROOT+'/api/'+n+'.js');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.wasm':'application/wasm','.glb':'model/gltf-binary','.woff2':'font/woff2','.xml':'application/xml','.ktx2':'image/ktx2','.pbf':'application/x-protobuf','.webp':'image/webp','.bin':'application/octet-stream'};
const PROXY=new Map(),proxyLog=new Set();let proxyBytes=0;
const server=http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://x');
 if(API[u.pathname]){try{return await API[u.pathname](req,res);}catch(e){res.statusCode=500;return res.end();}}
 let p=decodeURIComponent(u.pathname);if(p.endsWith('/'))p+='index.html';
 const SR=ROOT+'/panorae-candidate',f=path.join(SR,p);if(!f.startsWith(path.normalize(SR))){res.statusCode=404;return res.end();}
 // panorae-candidate holds only the files that differ from production (195 files); everything else (Cesium workers
 // and assets, textures, geoid, brand images) is production's. Like the test harness route, a file the candidate does
 // not have is proxied from https://panorae.sercle.com (kept in memory, nothing written to disk). Found 2027-01-01:
 // without this the engine could not start and the page ran on the basic-globe fallback.
 if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){
  if(PROXY.has(p)){const c=PROXY.get(p);res.setHeader('Content-Type',c.type);return res.end(c.body);}
  try{const r=await fetch('https://panorae.sercle.com'+p+u.search,{signal:AbortSignal.timeout(30000)});res.statusCode=r.status;const type=r.headers.get('content-type')||TYPES[path.extname(p)]||'application/octet-stream';res.setHeader('Content-Type',type);
   const body=Buffer.from(await r.arrayBuffer());if(r.ok&&proxyBytes+body.length<400e6){PROXY.set(p,{type,body});proxyBytes+=body.length;proxyLog.add(p);}return res.end(body);}
  catch(e){res.statusCode=502;return res.end();}}
 res.setHeader('Content-Type',TYPES[path.extname(f)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
}).listen(PORT,'127.0.0.1');
const b=await chromium.launch({headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--enable-precise-memory-info',MARK]});
const ctx=await b.newContext({viewport:{width:1440,height:900}});const p=await ctx.newPage();
// WebGL context loss (2026-12-29): count webglcontextlost events and read isContextLost() of the Cesium canvas each minute.
await p.addInitScript(()=>{window.__ctxLostN=0;window.__ctxRestoredN=0;document.addEventListener('webglcontextlost',()=>window.__ctxLostN++,true);document.addEventListener('webglcontextrestored',()=>window.__ctxRestoredN++,true);});
const cdp=await ctx.newCDPSession(p);await cdp.send('Performance.enable');
const errors=[];let partial=false;
p.on('pageerror',e=>errors.push('pageerror '+e.message.slice(0,160)));
p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|inline style|accounts\.sercle|CONNECTION_RESET|INTERNET_DISCONNECTED|GPU stall/.test(m.text()))errors.push(m.text().slice(0,160))});
// Failed requests by host and reason (the console message alone has no URL); deliberate aborts excluded.
p.on('requestfailed',r=>{const f=r.failure()?.errorText||'';if(/ERR_ABORTED|INTERNET_DISCONNECTED/.test(f))return;let h='';try{h=new URL(r.url()).host;}catch(_){}errors.push('reqfail '+h+' '+f);});
await p.route(/gibs\.earthdata\.nasa\.gov|pae-paha\.pacioos\.hawaii\.edu/,r=>partial?r.abort('internetdisconnected'):r.continue());
await p.goto('http://127.0.0.1:'+PORT+'/#weather');
const F=()=>p.frames().find(f=>f.url().includes('/earth-runtime/'))||p.mainFrame();
{const t0=Date.now();while(Date.now()-t0<180000){if(await F().evaluate(()=>!!window.EarthView?.native).catch(()=>false))break;await p.waitForTimeout(2000);}}
const gl=await F().evaluate(()=>{try{const c=document.createElement('canvas').getContext('webgl2');const e=c.getExtension('WEBGL_debug_renderer_info');return c.getParameter(e.UNMASKED_RENDERER_WEBGL);}catch(_){return null;}});
let pageId=null;try{pageId=(await cdp.send('Target.getTargetInfo')).targetInfo.targetId;}catch(_){}
function browserPid(){try{return +execSync('powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter \\"Name=\'chrome-headless-shell.exe\'\\" | Where-Object {$_.CommandLine -like \'*'+MARK+'*\' -and $_.CommandLine -notlike \'*--type=*\'}).ProcessId"',{encoding:'utf8',timeout:60000,windowsHide:true}).trim().split(/\s+/)[0]||null;}catch(_){return null;}}
let cpuPrev=os.cpus().map(c=>c.times);
function hostCpu(){const now=os.cpus().map(c=>c.times);let busy=0,tot=0;now.forEach((t,i)=>{const q=cpuPrev[i];const d=k=>t[k]-q[k];const all=d('user')+d('nice')+d('sys')+d('idle')+d('irq');tot+=all;busy+=all-d('idle');});cpuPrev=now;return tot?Math.round(100*busy/tot):null;}
async function res(){try{return JSON.parse(execSync('powershell -NoProfile -ExecutionPolicy Bypass -File "'+path.join(HERE,'mem-v2.ps1')+'" -Mark '+MARK,{encoding:'utf8',timeout:60000,windowsHide:true}).trim());}catch(e){return {procMB:null,memError:String(e.message).slice(0,120)};}}
const BPID=browserPid();const t0=Date.now();
log({start:true,build:BUILD,nodePid:process.pid,browserPid:BPID,pageId,url:p.url(),gl,headless:true,launchedBy:process.env.SOAK_LAUNCHER||'manual'});
const STATUS=path.join(OUT,'status.json');
const status=o=>{try{fs.writeFileSync(STATUS,JSON.stringify({pid:process.pid,browserPid:BPID,pageId,out:OUT,build:BUILD,started:new Date(t0).toISOString(),updated:new Date().toISOString(),target:MIN,...o}));}catch(_){}};
const setLayer=(k,on)=>F().evaluate(([k,on])=>{const x=document.querySelector(`[data-layer="${k}"]`);if(x&&x.checked!==on)x.click();return !!x;},[k,on]);
// Base state for the whole run: defaults (clouds, wind, storms, rain, quakes, volcanoes, buildings, roads,
// labels) plus currents, seafloor, sea temperature/ice and day/night.
const BASE=['currents','seafloor','ocean','daynight'];
for(const k of BASE)await setLayer(k,true);
const views=[['globe',20,-30,2.2e7],['atlantic',35,-40,9e6],['arctic-ice',80,0,6e6],['pacific',10,-160,1.2e7],['london-street',51.5074,-0.1278,1800],['tokyo-street',35.6812,139.7671,1800],['antarctic-ice',-70,20,7e6],['hongkong-street',22.2819,114.1580,1800]];
const STRESS=['seafloor','ocean','currents','waves','tides','metar','lightning','snow','weathermap','depthsource','buildings','roads','clouds','wind'];
const fpsOf=s=>F().evaluate(s=>new Promise(r=>{let n=0;const t=performance.now();const f=()=>{n++;if(performance.now()-t<s*1000)requestAnimationFrame(f);else r(Math.round(n/s))};requestAnimationFrame(f);}),s);
// V8 heap plus external memory: embedder heap and ArrayBuffer backing stores (typed arrays for
// terrain, wind and imagery) are outside usedJSHeapSize; logged every 5 min to locate native growth.
const v8=async()=>{try{const h=await cdp.send('Runtime.getHeapUsage');return Object.fromEntries(Object.entries(h).map(([k,v])=>[k,Math.round(v/1048576)]));}catch(_){return null;}};
const heapMB=async()=>Math.round((await cdp.send('Runtime.getHeapUsage')).usedSize/1048576);
const GC_EVERY=Number(process.env.SOAK_GC_EVERY||0),SNAP=new Set(String(process.env.SOAK_SNAP_MINS||'').split(',').filter(Boolean).map(Number));
const gcHeap=async()=>{await cdp.send('HeapProfiler.enable');await cdp.send('HeapProfiler.collectGarbage');await cdp.send('HeapProfiler.collectGarbage');return heapMB();};
const snapshot=async min=>{const f=path.join(OUT,'heap-'+min+'.heapsnapshot');const w=fs.createWriteStream(f);const on=e=>w.write(e.chunk);cdp.on('HeapProfiler.addHeapSnapshotChunk',on);
 await cdp.send('HeapProfiler.takeHeapSnapshot',{reportProgress:false});cdp.off('HeapProfiler.addHeapSnapshotChunk',on);await new Promise(res=>w.end(res));return f;};
status({state:'running',min:0});
let vi=0,offline=false,stopped=false;
for(let m=1;m<=MIN;m++){
 // Sample m is taken at start + m minutes (wall clock), so minutes never drift or skip and every
 // scheduled event (outages, offline, views, toggle stress) happens on its minute.
 await p.waitForTimeout(Math.max(0,t0+m*60000-Date.now()));
 const min=m,late=Math.round((Date.now()-t0-m*60000)/1000);seg=1+Math.floor((m-1)/240);
 if(fs.existsSync(STOPF)){log({stopped:'STOP-pro001 file',min});status({state:'stopped',reason:'STOP-pro001 file',min});stopped=true;break;}
 // 6a: minutes 30-39 of each hour, NASA GIBS and PacIOOS requests fail (partial outage).
 partial=(min%60)>=30&&(min%60)<40;
 // 6b: minutes 120-129 of each 4 h block, the whole page is offline (all hosts, relays included).
 const wantOff=(min%240)>=120&&(min%240)<130;
 if(wantOff!==offline){await ctx.setOffline(wantOff);offline=wantOff;log({min,network:wantOff?'offline':'online'});}
 // 5: a new view every 10 min (globe, oceans, sea ice, three street-level views with 3D buildings).
 // PRO-001: if the page has fallen back to the basic globe (graphicsLost after a WebGL context loss) EarthView has no
 // street(); record that state instead of aborting, and move the basic globe with location().
 if(m%10===0){const [name,la,lo,h]=views[vi++%views.length];
  const g=await F().evaluate(([a,o,h])=>{const v=window.EarthView||{};const cv=document.querySelector('.cesium-widget canvas,canvas');let lost=null;try{const gl=cv&&(cv.getContext('webgl2')||cv.getContext('webgl'));lost=gl?gl.isContextLost():'no context';}catch(e){lost='err '+e.message;}
   const st={native:!!v.native,hasStreet:typeof v.street==='function',lostEvents:window.__ctxLostN??null,isContextLost:lost,engineStatus:document.querySelector('#earth-engine-status')?.textContent?.slice(0,120)||''};
   if(st.hasStreet)v.street(a,o,h);else if(typeof v.location==='function')v.location(a,o,h);return st;},[la,lo,h]);
  log({min,view:name,...g});if(!g.native)log({min,graphicsFallback:true,...g});}
 // 8: minute 45 of each hour, every stress layer toggled on/off 3 times, then the base state restored;
 // renderer memory, JS heap and VRAM before, and 4 min after (min 49), are compared in the analysis.
 if(min%60===45){const before={...await res(),heapMB:await heapMB()};
  for(let r=0;r<3;r++)for(const k of STRESS){await F().evaluate(k=>document.querySelector(`[data-layer="${k}"]`)?.click(),k);await p.waitForTimeout(1500);await F().evaluate(k=>document.querySelector(`[data-layer="${k}"]`)?.click(),k);await p.waitForTimeout(500);}
  for(const k of BASE)await setLayer(k,true);
  log({min,stress:'toggle x3',layers:STRESS.length,before});}
 if(min%60===49)log({min,stressAfter:{...await res(),heapMB:await heapMB()}});
 if((GC_EVERY&&min%GC_EVERY===0)||SNAP.has(min)){const g=await gcHeap();let snap=null;if(SNAP.has(min)){try{snap=path.basename(await snapshot(min));}catch(e){snap='error '+e.message;}}log({min,gcHeapMB:g,snap});}
 const fps=await fpsOf(3);
 const st=await F().evaluate(()=>{const q=s=>document.querySelector(s)?.textContent||'';const on=[...document.querySelectorAll('[data-layer]')].filter(x=>x.checked).map(x=>x.dataset.layer);
  const cv=document.querySelector('.cesium-widget canvas');let gl=null;try{gl=cv&&(cv.getContext('webgl2')||cv.getContext('webgl'));}catch(_){}
  return {ctxLost:gl?gl.isContextLost():null,ctxLostEvents:window.__ctxLostN??null,ctxRestoredEvents:window.__ctxRestoredN??null,on,cloud:q('.cloud-status'),rain:q('.rain-status'),wind:q('.wind-status'),sky:q('.sky-status'),ocean:q('.ocean-status'),currents:q('.currents-status'),waves:q('.waves-status'),
   windTime:window.EarthWind?.get().field?.time||null,rainStamp:window.EarthWeather?.get().stamp||null,heap:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null,dom:document.getElementsByTagName('*').length};});
 const met=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.filter(x=>['JSHeapUsedSize','Nodes','JSEventListeners','Documents'].includes(x.name)).map(x=>[x.name,x.name==='JSHeapUsedSize'?Math.round(x.value/1048576):x.value]));
 const hc=hostCpu();log({min,late,partial,offline,fps,hostCpu:hc,contended:hc!==null&&hc>=90,...st,...met,...(m%5===0?{...await res(),v8:await v8()}:{}),errors:errors.splice(0)});
 status({state:'running',proxied:proxyLog.size,proxyMB:Math.round(proxyBytes/1e6),min,fps,ctxLost:st.ctxLost,ctxLostEvents:st.ctxLostEvents,hostCpu:hc,lastSample:new Date().toISOString()});
}
if(offline)await ctx.setOffline(false);
await b.close();server.close();if(!stopped){log({done:true});status({state:'done'});}unlock();process.exit(0);
