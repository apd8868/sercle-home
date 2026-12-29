// after switching on every toolbar layer; flags lines that are still mostly English.
import {chromium} from 'file:///C:/GitHub/earth-timeline-globe/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const LOC=process.argv[2],D='C:/GitHub/worktrees/earth-ae-tasks/integration-v20/status-audit/';
const b=await chromium.launch({headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});const ctx=await b.newContext({viewport:{width:1600,height:900}});
 await ctx.addInitScript(()=>{let C;Object.defineProperty(window,'Cesium',{configurable:true,get(){return C;},set(v){C=v;try{const V=v.CesiumWidget;C=Object.create(v,{CesiumWidget:{value:class extends V{constructor(...a){super(...a);window.__v=this;}}}});}catch(e){}}});});
await ctx.addInitScript(l=>{try{localStorage.setItem('panorae-ui-language',l);}catch(_){}},process.env.QLANG||'zh');

// Optional routed files: argv[2] = folder with earth-*.js to serve instead of production (or "none").
if(process.argv[2]&&process.argv[2]!=='none'){await ctx.route(/\/earth-runtime\/assets\/js\/pages\/(earth-[a-z0-9-]+\.js)(\?.*)?$/,r=>{const m=r.request().url().match(/pages\/(earth-[a-z0-9-]+\.js)/);const f=process.argv[2]+'/'+m[1];return fs.existsSync(f)?r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(f)}):r.continue();});}
// pickprobe (2026-12-29): reproduce the Rausu-dake 2.3 km offset. For each camera height, compare the target with
// (a) the product pick at the host centre (what qaudit did), (b) a real mouse click at the target's own window position.
if(process.env.QSM)await ctx.route(/summits\.json(\?.*)?$/,r=>r.fulfill({status:200,contentType:'application/json',body:fs.readFileSync(process.env.QSM)}));
const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(String(e.message).slice(0,140)));
await p.goto('https://panorae.sercle.com/',{waitUntil:'domcontentloaded',timeout:120000});await p.waitForTimeout(25000);
const f=p.frames().find(x=>/earth-runtime/.test(x.url()));const fe=await f.frameElement();const fb=await fe.boundingBox();
const T=JSON.parse(process.env.PT||'[44.075917,145.122246]');const out=[];
const km=(a,b,c,d)=>{const D=Math.PI/180;return 6371*Math.acos(Math.min(1,Math.sin(a*D)*Math.sin(c*D)+Math.cos(a*D)*Math.cos(c*D)*Math.cos((b-d)*D)));};
const panelLL=async()=>f.evaluate(()=>{const q=document.querySelector('.earth-query');if(!q)return null;const t=[...q.querySelectorAll('dt,dd')].map(e=>e.textContent.trim());const la=t[t.indexOf('Lat')+1],lo=t[t.indexOf('Lon')+1];const n=s=>s&&(parseFloat(s)*(/[SW]/.test(s)?-1:1));return [n(la),n(lo)];});
for(const H of JSON.parse(process.env.HS||'[2500000,200000,20000]')){
 const g=await f.evaluate(([lat,lon,H])=>{const C=window.Cesium,v=window.__v;v.camera.setView({destination:C.Cartesian3.fromDegrees(lon,lat,H)});v.scene.render();
  const h=[...document.querySelectorAll('*')].find(e=>e.__earthQuery);const hr=h.getBoundingClientRect(),cr=v.scene.canvas.getBoundingClientRect();
  const w=(C.SceneTransforms.worldToWindowCoordinates||C.SceneTransforms.wgs84ToWindowCoordinates)(v.scene,C.Cartesian3.fromDegrees(lon,lat,0));
  const pk=(x,y)=>{const ray=v.camera.getPickRay(new C.Cartesian2(x,y));const q=v.scene.globe.pick(ray,v.scene)||v.camera.pickEllipsoid(new C.Cartesian2(x,y));if(!q)return null;const c=C.Cartographic.fromCartesian(q);return [C.Math.toDegrees(c.latitude),C.Math.toDegrees(c.longitude)];};
  const cx=cr.width/2,cy=cr.height/2;
  return {host:[hr.left,hr.top,hr.width,hr.height],canvas:[cr.left,cr.top,cr.width,cr.height],cssW:v.scene.canvas.clientWidth,bufW:v.scene.canvas.width,dpr:devicePixelRatio,resScale:v.resolutionScale,target:w&&[w.x,w.y],c0:pk(cx,cy),c1:pk(cx,cy+1),hostCentreInCanvas:[hr.left+hr.width/2-cr.left,hr.top+hr.height/2-cr.top]};},[T[0],T[1],H]);
 const kmpx=g.c0&&g.c1?km(g.c0[0],g.c0[1],g.c1[0],g.c1[1]):null;
 // (a) qaudit method
 await f.evaluate(()=>{const h=[...document.querySelectorAll('*')].find(e=>e.__earthQuery);const r=h.getBoundingClientRect();h.__earthQuery.query(r.left+r.width/2,r.top+r.height/2);});await p.waitForTimeout(6000);const a=await panelLL();
 await f.evaluate(()=>{const h=[...document.querySelectorAll('*')].find(e=>e.__earthQuery);h.__earthQuery.hide();});
 // (b) real mouse click at the target's own position (frame offset + canvas offset + window coordinate)
 const X=fb.x+g.canvas[0]+g.target[0],Y=fb.y+g.canvas[1]+g.target[1];await p.mouse.move(X,Y);await p.mouse.down();await p.mouse.up();await p.waitForTimeout(6000);const b2=await panelLL();
 await f.evaluate(()=>{const h=[...document.querySelectorAll('*')].find(e=>e.__earthQuery);h.__earthQuery.hide();});
 const r={H,kmPerPx:kmpx&&+kmpx.toFixed(3),geom:g,qauditPick:a,qauditKm:a&&+km(T[0],T[1],a[0],a[1]).toFixed(3),clickPick:b2,clickKm:b2&&+km(T[0],T[1],b2[0],b2[1]).toFixed(3),centrePickKm:g.c0&&+km(T[0],T[1],g.c0[0],g.c0[1]).toFixed(3)};out.push(r);console.log(JSON.stringify({H,kmPerPx:r.kmPerPx,qauditKm:r.qauditKm,clickKm:r.clickKm,centrePickKm:r.centrePickKm,host:g.host,canvas:g.canvas,target:g.target,hc:g.hostCentreInCanvas,dpr:g.dpr,buf:[g.cssW,g.bufW]}));}
// Boundary: real mouse clicks at the window position of points due north of the target, camera at 20 km.
const BD=JSON.parse(process.env.BD||'[]'),bout=[];
for(const dk of BD){const lat=T[0]+dk/111.195,lon=T[1];
 const g=await f.evaluate(([lat,lon])=>{const C=window.Cesium,v=window.__v;v.camera.setView({destination:C.Cartesian3.fromDegrees(lon,lat,20000)});v.scene.render();const cr=v.scene.canvas.getBoundingClientRect();const w=(C.SceneTransforms.worldToWindowCoordinates||C.SceneTransforms.wgs84ToWindowCoordinates)(v.scene,C.Cartesian3.fromDegrees(lon,lat,0));return {cr:[cr.left,cr.top],w:[w.x,w.y]};},[lat,lon]);
 await p.waitForTimeout(3000);await p.mouse.move(fb.x+g.cr[0]+g.w[0],fb.y+g.cr[1]+g.w[1]);await p.mouse.down();await p.mouse.up();await p.waitForTimeout(8000);
 const ll=await panelLL();const row=await f.evaluate(()=>{const q=document.querySelector('.earth-query');const t=q?[...q.querySelectorAll('dt,dd')].map(e=>e.textContent.trim()):[];const i=t.indexOf('Surveyed summit height');return i>=0?t[i+1].slice(0,60):null;});
 await f.evaluate(()=>{const h=[...document.querySelectorAll('*')].find(e=>e.__earthQuery);h.__earthQuery.hide();});
 const r={wantKm:dk,picked:ll,pickedKm:ll&&+km(T[0],T[1],ll[0],ll[1]).toFixed(3),pickErrKm:ll&&+km(lat,lon,ll[0],ll[1]).toFixed(3),surveyedRow:row};bout.push(r);console.log(JSON.stringify(r));}
fs.writeFileSync(process.argv[3],JSON.stringify({target:T,errors,out,boundary:bout},null,1));console.log('errors',errors.length);await b.close();
