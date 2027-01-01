import {open} from '../tools/cand-context.mjs';const {b,p,errors}=await open();
await p.goto('https://panorae.sercle.com/#weather',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(18000);
const f=p.frames().find(f=>f.url().includes('/earth-runtime/'));
const r=await f.evaluate(()=>[...document.querySelectorAll('a[href]')].filter(a=>a.getBoundingClientRect().width>0).map(a=>({href:a.href,name:a.getAttribute('aria-label')||a.textContent.trim()})).filter(a=>/cesium/.test(a.href)));
console.log(JSON.stringify(r),'errors',errors.length);console.log(r.length&&r.every(a=>a.name)?'ok':'FAIL');await b.close();
