// EARTH-PRO-001 P2 feature ledger extraction: reads the live Panorae catalog after the bridge has run (read-only).
import {chromium} from 'file:///C:/GitHub/earth-timeline-globe/node_modules/playwright/index.mjs';
import fs from 'fs';
const b=await chromium.launch({headless:true});const p=await b.newPage();
await p.goto(process.argv[2]||'https://panorae.sercle.com/',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(6000);
const rows=await p.evaluate(()=>{const out=[];const key=i=>i.engine||null;
 for(const pg of catalog)for(const s of pg.sections)for(const i of s.items)out.push({page:pg.id,pageName:pg.name,section:s.title,id:i.id,label:i.label,engine:i.engine||null,connected:!!window.mapConnected?.(i),sources:pg.source});
 return out;});
fs.writeFileSync('catalog-rows.json',JSON.stringify(rows,null,1));
const by={};for(const r of rows){by[r.page]??={n:0,c:0,name:r.pageName[1]};by[r.page].n++;if(r.connected)by[r.page].c++;}
console.log('total',rows.length,'connected',rows.filter(r=>r.connected).length);for(const [k,v] of Object.entries(by))console.log(k,v.name,v.n,v.c,v.n-v.c);
await b.close();
