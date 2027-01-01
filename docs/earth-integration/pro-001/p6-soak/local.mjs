import {chromium} from 'file:///C:/GitHub/earth-timeline-globe/node_modules/playwright/index.mjs';
const b=await chromium.launch({headless:true});const p=await (await b.newContext({viewport:{width:1600,height:900}})).newPage();const errs=[],cons=[];
p.on('pageerror',e=>errs.push(e.message.slice(0,200)+' @ '+(e.stack||'').split('\n').slice(0,3).join(' | ').slice(0,300)));p.on('response',r=>{if(r.status()>=400)cons.push(r.status()+' '+r.url());});p.on('console',m=>{if(m.type()==='error')cons.push(m.text().slice(0,220));});
await p.goto('http://127.0.0.1:4329/#weather',{waitUntil:'domcontentloaded',timeout:60000});await p.waitForTimeout(20000);
const f=p.frames().find(f=>f.url().includes('/earth-runtime/'));
console.log('frame',f?.url());console.log(JSON.stringify(await f?.evaluate(()=>({native:!!window.EarthView?.native,keys:Object.keys(window.EarthView||{}),cesium:typeof window.Cesium,cesiumCanvas:!!document.querySelector('.cesium-widget canvas'),engine:document.querySelector('#earth-engine-status')?.textContent||''}))));
console.log('pageerrors',JSON.stringify(errs));for(const c of new Set(cons))if(/^40/.test(c))console.log(c);await b.close();
