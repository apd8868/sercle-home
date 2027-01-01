// EARTH-PRO-001 P5.5: end-to-end study in Research Lab (headless simulation, live data). CAND=<cand> node e2e.mjs <out>
import {open} from '../tools/cand-context.mjs';import fs from 'fs';
const OUT=process.argv[2]||'out';fs.mkdirSync(OUT+'/files',{recursive:true});
const {b,p,errors}=await open();const res=[];
const earth=()=>p.frames().find(f=>f.url().includes('/earth-runtime/'));
const tick=re=>p.evaluate(src=>{const r=new RegExp(src);const i=[...document.querySelectorAll('input[data-variable]')].find(i=>r.test(i.closest('label')?.textContent||''));if(!i)return null;i.click();return i.closest('label').textContent.trim()},re);
const st=c=>earth().evaluate(c=>{const l=document.querySelector('.panel-note .'+c);return l&&!l.hidden?l.textContent:null},c);
const ok=(name,cond,info)=>{res.push({name,ok:!!cond,info});console.log(cond?'ok  ':'FAIL',name,'|',JSON.stringify(info).slice(0,500));};
const waitFor=async(fn,ms=60000)=>{const t0=Date.now();while(Date.now()-t0<ms){const v=await earth().evaluate(fn).catch(()=>null);if(v)return v;await p.waitForTimeout(1000);}return null;};
await p.goto('https://panorae.sercle.com/#research-lab',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(20000);
// 1. capture works with only a workspace tool on (real click on the globe)
const l1=await tick('^点位剖面|^Point profile');await p.waitForTimeout(3000);
const box=await p.evaluate(()=>{const f=[...document.querySelectorAll('iframe')].find(x=>x.src.includes('earth-runtime'));const r=f.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
await p.mouse.click(box.x,box.y);await p.waitForTimeout(2500);
const np=await earth().evaluate(()=>window.EarthResearch.points().length);
ok('workspace tool alone: own toggle, a globe click adds a study point (no point query popup)',!!l1&&np===1,{l1,np});
// 2. study area and tools
await earth().evaluate(()=>window.EarthResearch.set([{lat:38,lon:140},{lat:38,lon:146}]));
for(const re of ['^地震震源深度剖面|^Earthquake depth','^大气垂直廓线|^Atmospheric vertical','^区域栅格|^Region grid','^时间序列|^Time series','^统计与异常|^Statistics and','^导出|^Export','^研究项目|^Research project'])await tick(re);
const pt=await waitFor(()=>window.EarthWorkspace.state().pt&&window.EarthWorkspace.state().pt.lat===38?window.EarthWorkspace.state().pt:null);
ok('point profile at 38°N 146°E: ocean depth, slope, aspect from a 3×3 stencil',pt&&pt.ocean&&pt.elevation<-3000&&pt.slope!=null,pt&&{elev:pt.elevation,slope:pt.slope,aspect:pt.aspect,res:pt.resolution,step:pt.stencil_m});
const qs=await waitFor(()=>{const q=window.EarthWorkspace.state().quakes;return q?{n:q.events.length,deep:q.events.filter(e=>e.depth>=70).length,maxd:Math.max(...q.events.map(e=>e.depth)),capped:q.capped,westDeep:q.events.filter(e=>e.along<2.5e5&&e.depth>70).length,eastDeep:q.events.filter(e=>e.along>4e5&&e.depth>70).length}:null;},90000);
ok('earthquake depth section across the Japan Trench: hundreds of events, slab dipping west (deep events under Honshu, not under the Pacific side)',qs&&qs.n>200&&qs.deep>20&&qs.westDeep>qs.eastDeep,qs);
const ap=await waitFor(()=>{const s=window.EarthWorkspace.state().sounding;return s?{station:s.station[4],id:s.station[0],km:s.km,time:s.time,levels:s.levels.length}:null;},90000);
ok('atmospheric profile: nearest radiosonde to 38°N 146°E with distance stated',ap&&ap.levels>20&&ap.km<1000,ap);
const gr=await waitFor(()=>{const g=window.EarthWorkspace.state().grid;if(!g)return null;const A=window.EarthAnalysis;return {w:g.elev.w,h:g.elev.h,elev:A.gridStats(g.elev),t0:A.gridStats(g.t0),strat:A.gridStats(g.strat),slope:A.gridStats(g.slope)};},120000);
ok('region grid: land and trench elevations, WOA surface > 100 m temperature, slope computed',gr&&gr.elev.min<-5000&&gr.elev.max>200&&gr.t0.cells>50&&gr.strat.mean>0&&gr.slope.cells>50,gr);
const ts=await waitFor(()=>window.EarthResearch.lastSeries()?.TA?.length>30&&window.EarthWorkspace.state().stats?.describe?window.EarthWorkspace.state().stats:null,90000);
await earth().evaluate(()=>window.EarthWorkspace.refresh(true));await p.waitForTimeout(8000);
const sx=await earth().evaluate(()=>{const s=window.EarthWorkspace.state().stats;return s&&{n:s.describe?.n,trend:s.trend&&[s.trend.slope*10,s.trend.ci95.map(x=>x*10),s.trend.neff],flagged:s.anomalies?.flagged.length,r:s.annualTP?.pearson.r,grid:!!s.grid};});
ok('statistics: POWER monthly series described, anomalies vs 1991–2020, trend with autocorrelation, grid statistics',sx&&sx.n>400&&sx.trend&&sx.grid,sx);
await p.screenshot({path:`${OUT}/workspace.jpg`,quality:74,clip:{x:255,y:205,width:1045,height:650}});
// 3. exports: build every file in the page, save bytes for independent readers
const names=await earth().evaluate(()=>window.EarthWorkspace.files());
const got={};for(const n of names){const b64=await earth().evaluate(async n=>{let d=await window.EarthWorkspace.make(n);if(d instanceof Blob)d=new Uint8Array(await d.arrayBuffer());if(typeof d==='string')d=new TextEncoder().encode(d);let s='';for(let i=0;i<d.length;i+=32768)s+=String.fromCharCode(...d.subarray(i,i+32768));return btoa(s);},n);fs.writeFileSync(`${OUT}/files/${n}`,Buffer.from(b64,'base64'));got[n]=Buffer.from(b64,'base64').length;}
const need=['panorae-line.geojson','panorae-line.kml','panorae-line.kmz','panorae-timeseries.csv','panorae-timeseries.nc','panorae-statistics.json','panorae-quakes.csv','panorae-sounding.csv','panorae-elevation.tif','panorae-grid.nc','panorae-report.html'];
ok('export list covers CSV, JSON, GeoJSON, GeoTIFF, NetCDF, KML, KMZ, chart SVG/PNG, HTML report; all files non-empty',need.every(n=>got[n]>100)&&names.some(n=>n.endsWith('.png'))&&names.some(n=>n.endsWith('.svg'))&&Object.values(got).every(v=>v>100),{count:names.length,got});
// a real download through the button
const [dl]=await Promise.all([p.waitForEvent('download',{timeout:20000}).catch(()=>null),earth().evaluate(()=>document.querySelector('.ws-export button[data-file="panorae-quakes.csv"]')?.click())]);
ok('export button triggers a browser download with the right file name',dl&&dl.suggestedFilename()==='panorae-quakes.csv',dl&&dl.suggestedFilename());
// 4. project: save, change, restore, replay
await earth().evaluate(()=>{const i=document.querySelector('.ws-projects input');i.value='Japan Trench study';i.dispatchEvent(new Event('change'));[...document.querySelectorAll('.ws-proj button')].find(b=>/Save/.test(b.textContent)).click();});
const sv=await waitFor(()=>{const m=document.querySelector('.ws-msg')?.textContent||'';return /Saved version 1/.test(m)?m:null;},20000);
const pid=await earth().evaluate(()=>window.EarthWorkspace.project().project);
const v=await earth().evaluate(async id=>{const r=await window.EarthProjects.load(id);return {name:r.name,version:r.version,region:r.region,steps:r.workflow.map(w=>w.op),charts:r.charts.length,data:r.data.map(d=>d.name+':'+d.source),cit:r.citations.length,crs:r.crs,sw:r.software.panorae,gridElev:r.data.find(d=>d.name==='region grid')?.values.elev.length};},pid);
ok('project saved: name, region, workflow steps, charts, raw data with sources, citations, CRS, software version',/Saved version 1/.test(sv||'')&&v.name==='Japan Trench study'&&v.region.length===2&&v.steps.includes('rgrid')&&v.charts>=3&&v.gridElev>50&&v.cit>=4&&/EPSG:4326/.test(v.crs),{sv,...v});
await earth().evaluate(()=>window.EarthResearch.set([{lat:10,lon:10},{lat:11,lon:11}]));await p.waitForTimeout(3000);
const rp=await earth().evaluate(async id=>{const r=await window.EarthProjects.load(id,1);document.querySelector('.ws-versions button')?.click();await new Promise(z=>setTimeout(z,1500));const pts=window.EarthResearch.points();const msg=await window.EarthWorkspace.replay();return {pts,msg};},pid);
ok('restore version 1 brings back the study area; replay recomputes the grid and point profile identically',rp.pts.length===2&&rp.pts[1].lon===146&&/identical/.test(rp.msg)&&!/differs/.test(rp.msg),rp);
const second=await earth().evaluate(async id=>{await window.EarthProjects.save(window.EarthWorkspace.project(),'second');return (await window.EarthProjects.versions(id)).map(v=>v.version);},pid);
ok('saving again appends version 2 (version 1 kept)',JSON.stringify(second)==='[1,2]',second);
const acct=await earth().evaluate(()=>({name:window.EarthProjects.adapters.sercleAccount.name,available:window.EarthProjects.adapters.sercleAccount.available,storage:window.EarthProjects.storage()}));
ok('Sercle Account adapter reserved but not connected; storage is this browser',acct.available===false&&/IndexedDB/.test(acct.storage),acct);
// 5. off
for(const re of ['^点位剖面|^Point profile','^地震震源深度剖面|^Earthquake depth','^大气垂直廓线|^Atmospheric vertical','^区域栅格|^Region grid','^时间序列|^Time series','^统计与异常|^Statistics and','^导出|^Export','^研究项目|^Research project'])await tick(re);await p.waitForTimeout(2000);
ok('all workspace tools off: panel and statuses removed',!(await earth().evaluate(()=>!!document.querySelector('.ws-panel')))&&!(await st('qsection-status')),null);
ok('no page errors',errors.length===0,errors.slice(0,5));
fs.writeFileSync(`${OUT}/e2e.json`,JSON.stringify({when:new Date().toISOString(),kind:'headless simulation, live data',res,errors},null,1));console.log('pass',res.filter(r=>r.ok).length,'/',res.length);await b.close();
