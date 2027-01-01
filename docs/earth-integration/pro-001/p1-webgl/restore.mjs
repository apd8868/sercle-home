// EARTH-PRO-001 P1.7: force WebGL context loss (WEBGL_lose_context) twice and check the globe comes back (headless simulation).
// CAND=<panorae-candidate> node restore.mjs <out>
import {open} from '../tools/cand-context.mjs';import fs from 'fs';
const OUT=process.argv[2]||'out';fs.mkdirSync(OUT,{recursive:true});
const {b,p,errors}=await open();
await p.goto('https://panorae.sercle.com/#living-earth',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(14000);
const earth=()=>p.frames().find(f=>f.url().includes('/earth-runtime/'));
const state=async()=>{const f=earth();if(!f)return {frame:false};try{return await f.evaluate(()=>({frame:true,basic:window.frameElement?.dataset.basic==='true',native:!!window.EarthView?.native,c:window.EarthView?.center?.()||null}))}catch(e){return {frame:false,err:e.message}}};
const steps=[];const rec=async(name,exp)=>{const s=await state();const ok=exp(s);steps.push({name,ok,s,t:new Date().toISOString()});console.log(ok?'ok  ':'FAIL',name,JSON.stringify(s));};
await earth().evaluate(()=>window.EarthView.location(35.68,139.76,2e6));await p.waitForTimeout(4000);
await rec('start: full 3D',s=>s.native&&!s.basic);
for(const [n,wait] of [[1,20000],[2,60000]]){
 const lost=await earth().evaluate(()=>{const c=document.querySelector('.cesium-widget canvas');if(!c)return false;const gl=c.getContext('webgl2')||c.getContext('webgl');gl.getExtension('WEBGL_lose_context').loseContext();return true;});
 if(!lost){await rec(`loss ${n}: no 3D canvas (still basic globe)`,()=>false);continue;}
 await p.waitForTimeout(5000);await rec(`loss ${n}: basic globe shown`,s=>s.frame&&s.basic);
 await p.waitForTimeout(wait+15000);await rec(`loss ${n}: full 3D back near Tokyo`,s=>s.native&&!s.basic&&s.c&&Math.abs(s.c.lat-35.68)<3&&Math.abs(s.c.lon-139.76)<3);
}
const mem=await p.evaluate(()=>performance.memory?{used:performance.memory.usedJSHeapSize}:null);
fs.writeFileSync(`${OUT}/restore.json`,JSON.stringify({when:new Date().toISOString(),kind:'headless simulation (software GL), WEBGL_lose_context',cand:!!process.env.CAND,steps,mem,errors},null,1));
console.log('fails',steps.filter(s=>!s.ok).length,'errors',errors.length);await b.close();
