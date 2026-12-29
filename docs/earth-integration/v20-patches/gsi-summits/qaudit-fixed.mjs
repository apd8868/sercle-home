// after switching on every toolbar layer; flags lines that are still mostly English.
import {chromium} from 'file:///C:/GitHub/earth-timeline-globe/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const LOC=process.argv[2],D='C:/GitHub/worktrees/earth-ae-tasks/integration-v20/status-audit/';
const b=await chromium.launch({headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});const ctx=await b.newContext({viewport:{width:1600,height:900}});
 await ctx.addInitScript(()=>{let C;Object.defineProperty(window,'Cesium',{configurable:true,get(){return C;},set(v){C=v;try{const V=v.CesiumWidget;C=Object.create(v,{CesiumWidget:{value:class extends V{constructor(...a){super(...a);window.__v=this;}}}});}catch(e){}}});});
await ctx.addInitScript(l=>{try{localStorage.setItem('panorae-ui-language',l);}catch(_){}},process.env.QLANG||'zh');

// Optional routed files: argv[2] = folder with earth-*.js to serve instead of production (or "none").
if(process.argv[2]&&process.argv[2]!=='none'){await ctx.route(/\/earth-runtime\/assets\/js\/pages\/(earth-[a-z0-9-]+\.js)(\?.*)?$/,r=>{const m=r.request().url().match(/pages\/(earth-[a-z0-9-]+\.js)/);const f=process.argv[2]+'/'+m[1];return fs.existsSync(f)?r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(f)}):r.continue();});}
if(process.env.QSM)await ctx.route(/summits\.json(\?.*)?$/,r=>r.fulfill({status:200,contentType:'application/json',body:fs.readFileSync(process.env.QSM)}));
if(process.env.QNF)await ctx.route(/natural-features\.json(\?.*)?$/,r=>r.fulfill({status:200,contentType:'application/json',body:fs.readFileSync(process.env.QNF)}));
if(process.env.QUS)await ctx.route(/undersea-shapes\.json(\?.*)?$/,r=>r.fulfill({status:200,contentType:'application/json',body:fs.readFileSync(process.env.QUS)}));
if(process.env.QLS)await ctx.route(/lake-shapes\.json(\?.*)?$/,r=>r.fulfill({status:200,contentType:'application/json',body:fs.readFileSync(process.env.QLS)}));
if(process.env.QMS)await ctx.route(/marine-shapes\.json(\?.*)?$/,r=>r.fulfill({status:200,contentType:'application/json',body:fs.readFileSync(process.env.QMS)}));
if(process.env.QRS)await ctx.route(/range-shapes\.json(\?.*)?$/,r=>r.fulfill({status:200,contentType:'application/json',body:fs.readFileSync(process.env.QRS)}));
if(process.env.QLD)await ctx.route(/land-shapes\.json(\?.*)?$/,r=>r.fulfill({status:200,contentType:'application/json',body:fs.readFileSync(process.env.QLD)}));
if(process.env.QRV)await ctx.route(/river-shapes\.json(\?.*)?$/,r=>r.fulfill({status:200,contentType:'application/json',body:fs.readFileSync(process.env.QRV)}));
if(process.env.QCN)await ctx.route(/canyon-shapes\.json(\?.*)?$/,r=>r.fulfill({status:200,contentType:'application/json',body:fs.readFileSync(process.env.QCN)}));
if(process.env.QCS)await ctx.route(/coast-shapes\.json(\?.*)?$/,r=>r.fulfill({status:200,contentType:'application/json',body:fs.readFileSync(process.env.QCS)}));
if(process.env.QIS)await ctx.route(/island-shapes\.json(\?.*)?$/,r=>r.fulfill({status:200,contentType:'application/json',body:fs.readFileSync(process.env.QIS)}));
if(process.env.QGS)await ctx.route(/group-shapes\.json(\?.*)?$/,r=>r.fulfill({status:200,contentType:'application/json',body:fs.readFileSync(process.env.QGS)}));
const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(String(e.message).slice(0,140)));
await p.goto('https://panorae.sercle.com/',{waitUntil:'domcontentloaded',timeout:120000});await p.waitForTimeout(25000);
const f=p.frames().find(x=>/earth-runtime/.test(x.url()));
await f.evaluate(()=>{for(const k of ['daynight','ocean','depthsource','clouds','currents','waves','tides','weathermap','metar','snow','lightning','wind'])try{window.EarthLayerControl?.set(k,true);}catch(_){}});
await p.waitForTimeout(40000);
const eng=s=>{const a=(s.match(/[A-Za-z]{3,}/g)||[]).filter(w=>!/^(NOAA|NASA|GOES|GLM|EUMETSAT|Meteosat|IODC|MODIS|MTG|USGS|EONET|IMERG|GFS|UTC|METAR|JPL|MUR|AOML|UHSLC|VIIRS|CC|BY|HYCOM|GEBCO|NCEI|ETOPO|GMRT|OpenStreetMap|Cesium|Himawari|WaveWatch|III|PacIOOS|CoastWatch|ESA|EOX|Sentinel|AWC|NDBC|SRTM|LI)$/.test(w));return a.length;};
const PTS=process.env.QPTS?JSON.parse(process.env.QPTS):process.env.QONLY?[['open Pacific (ocean)',20,-150],['Beijing (land, city)',39.9042,116.4074],['Gulf of Mexico (lightning area)',26,-90],['Arctic sea ice',82,0],['Mariana Trench',11.35,142.2]].filter(x=>x[0]===process.env.QONLY):[['open Pacific (ocean)',20,-150],['Beijing (land, city)',39.9042,116.4074],['Gulf of Mexico (lightning area)',26,-90],['Arctic sea ice',82,0],['Mariana Trench',11.35,142.2]];
const rows=[];
for(const [name,lat,lon] of PTS){
 await f.evaluate(([lat,lon])=>{const C=window.Cesium,v=window.__v;v.camera.setView({destination:C.Cartesian3.fromDegrees(lon,lat,2500000)});v.scene.requestRender();},[lat,lon]);
 await p.waitForTimeout(4000);
 // 2026-12-29 fix: query at the target's own window position (was the host centre, which is up to ~1 px off the
 // target; at the 2,500 km view 1 px = 2.8 km, the Rausu-dake 2.3 km offset). Records the pick error; no compensation.
 const pk=await f.evaluate(([lat,lon])=>{const C=window.Cesium,v=window.__v;v.scene.render();const h=[...document.querySelectorAll('*')].find(e=>e.__earthQuery);const hr=h.getBoundingClientRect(),cr=v.scene.canvas.getBoundingClientRect();
  const w=(C.SceneTransforms.worldToWindowCoordinates||C.SceneTransforms.wgs84ToWindowCoordinates)(v.scene,C.Cartesian3.fromDegrees(lon,lat,0));
  const at=(x,y)=>{const q=v.scene.globe.pick(v.camera.getPickRay(new C.Cartesian2(x,y)),v.scene)||v.camera.pickEllipsoid(new C.Cartesian2(x,y));const c=q&&C.Cartographic.fromCartesian(q);return c&&[C.Math.toDegrees(c.latitude),C.Math.toDegrees(c.longitude)];};
  const x=w.x+cr.left,y=w.y+cr.top,a=at(x-hr.left,y-hr.top),b=at(x-hr.left,y-hr.top+1);h.__earthQuery.query(x,y);return {x,y,a,b};},[lat,lon]);
 const KM=(a,b,c,d)=>{const D=Math.PI/180;return 6371*Math.acos(Math.min(1,Math.sin(a*D)*Math.sin(c*D)+Math.cos(a*D)*Math.cos(c*D)*Math.cos((b-d)*D)));};
 const pickErrKm=pk.a?+KM(lat,lon,pk.a[0],pk.a[1]).toFixed(3):null,kmPerPx=pk.a&&pk.b?+KM(pk.a[0],pk.a[1],pk.b[0],pk.b[1]).toFixed(3):null;
 if(pickErrKm==null||pickErrKm>Math.max(kmPerPx||0,0.001))errors.push('pick error '+pickErrKm+' km > 1 px ('+kmPerPx+' km) at '+name);
 await p.waitForTimeout(25000);
 const lines=await f.evaluate(()=>{const q=document.querySelector('.earth-query');if(!q)return [];return [...q.querySelectorAll('dt,dd,h2,h3,p,small,li')].map(e=>(e.textContent||'').trim()).filter(Boolean);});
 if(process.env.QSHOT){await f.evaluate(rx=>{const q=document.querySelector('.earth-query');const d=[...q.querySelectorAll('dt,dd')].find(e=>new RegExp(rx).test(e.textContent));if(d)d.scrollIntoView({block:'start'});},process.env.QSCROLL||'TID');await p.waitForTimeout(800);const q=await f.$('.earth-query');if(q)await q.screenshot({path:process.env.QSHOT});}
 const flagged=lines.filter(l=>eng(l)>=2);rows.push({name,lat,lon,pickErrKm,kmPerPx,lines,flagged});
 console.log('== '+name+': '+lines.length+' lines, '+flagged.length+' flagged');for(const l of flagged)console.log('   EN '+l.slice(0,160));}
fs.writeFileSync(process.argv[3],JSON.stringify({errors,rows},null,1));console.log('errors',errors.length);await b.close();
