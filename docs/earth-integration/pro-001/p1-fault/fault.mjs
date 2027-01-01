// EARTH-PRO-001 P1.11: block each data host in turn and read the status lines the data panel shows (headless simulation).
// CAND=<panorae-candidate> node fault.mjs <out>
import {open} from '../tools/cand-context.mjs';import fs from 'fs';
const OUT=process.argv[2]||'out';fs.mkdirSync(OUT,{recursive:true});
const CASES=[['oceans','gibs.earthdata.nasa.gov',['snow','sst']],['oceans','tide-stations.json',['tides']],['living-earth','places.json',['labels']]];
const res=[];
for(const [pg,host,layers] of CASES){
 const {b,ctx,p,errors}=await open();
 await ctx.route(u=>u.href.includes(host),r=>r.abort('failed'));
 await p.goto('https://panorae.sercle.com/#'+pg,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(10000);
 const f=p.frames().find(f=>f.url().includes('/earth-runtime/'));
 await f.evaluate(l=>{for(const k of l)window.EarthLayerControl.set(k,true)},layers);await p.waitForTimeout(15000);
 const lines=await f.evaluate(()=>[...document.querySelectorAll('.panel-note [class$="-status"]')].filter(x=>!x.hidden&&/unavailable/i.test(x.textContent)).map(x=>[x.className,x.textContent.trim()]));
 const ok=lines.length>0&&lines.every(([,t])=>/ — .+\(checked \d\d:\d\d UTC\)/.test(t)||!process.env.CAND);
 res.push({pg,host,layers,ok,lines});console.log(ok?'ok  ':'FAIL',host,JSON.stringify(lines));await b.close();
}
fs.writeFileSync(`${OUT}/fault.json`,JSON.stringify({when:new Date().toISOString(),kind:'headless simulation, host blocked by request routing',cand:!!process.env.CAND,res},null,1));
