// Same launch flags as the soak (real GPU via ANGLE D3D11, headless): does the Cesium globe start? CAND=<dir> node gpu.mjs
import {chromium} from 'file:///C:/GitHub/earth-timeline-globe/node_modules/playwright/index.mjs';import fs from 'fs';import path from 'path';
const CAND=process.env.CAND,T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.wasm':'application/wasm','.webp':'image/webp'};
const b=await chromium.launch({headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--enable-precise-memory-info']});
const ctx=await b.newContext({viewport:{width:1600,height:900}});
await ctx.route(/^https:\/\/panorae\.sercle\.com\/.*/,q=>{const u=new URL(q.request().url());let p=decodeURIComponent(u.pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(CAND,p);if(fs.existsSync(f)&&fs.statSync(f).isFile())return q.fulfill({status:200,contentType:T[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)});return q.continue();});
const p=await ctx.newPage();const errs=[],cons=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));p.on('console',m=>{if(/error|warn/i.test(m.type())||/webgl|context|cesium/i.test(m.text()))cons.push(m.type()+': '+m.text().slice(0,200));});
await p.addInitScript(()=>{window.__lost=0;document.addEventListener('webglcontextlost',()=>window.__lost++,true);});
await p.goto('https://panorae.sercle.com/#weather',{waitUntil:'domcontentloaded',timeout:90000});
for(const s of [8,20,40]){await p.waitForTimeout(s===8?8000:s===20?12000:20000);const f=p.frames().find(f=>f.url().includes('/earth-runtime/'));
 console.log(s+'s',JSON.stringify(await f.evaluate(()=>{let r=null;try{const c=document.createElement('canvas').getContext('webgl2');const e=c.getExtension('WEBGL_debug_renderer_info');r=c.getParameter(e.UNMASKED_RENDERER_WEBGL);}catch(_){}
  return {native:!!window.EarthView?.native,cesiumCanvas:!!document.querySelector('.cesium-widget canvas'),lost:window.__lost,renderer:r,engine:document.querySelector('#earth-engine-status')?.textContent?.slice(0,160)||''};})));}
console.log('pageerrors',JSON.stringify(errs));console.log('console',JSON.stringify(cons.slice(0,12)));await b.close();
