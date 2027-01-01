// EARTH-PRO-001 P2.0: rivers vs lakes (land-water) and tide gauges vs sea-level anomaly (oceans) switch independently (headless simulation).
// CAND=<panorae-candidate> node p2split.mjs <out>
import {open} from '../tools/cand-context.mjs';import fs from 'fs';
const OUT=process.argv[2]||'out';fs.mkdirSync(OUT,{recursive:true});
const {b,p,errors}=await open();const steps=[];
const earth=()=>p.frames().find(f=>f.url().includes('/earth-runtime/'));
const set=(src,on)=>p.evaluate(([src,on])=>{const r=new RegExp(src);const i=[...document.querySelectorAll('input[data-variable]')].find(i=>r.test(i.closest('label')?.textContent||''));if(!i)return null;if(i.checked!==on)i.click();return i.closest('label').textContent.trim()},[src,on]);
const rt=keys=>earth().evaluate(k=>Object.fromEntries(k.map(x=>[x,{on:window.EarthLayerControl.isOn(x),drawn:['rivers','lakes'].includes(x)&&window.EarthHydro?window.EarthHydro.shown(x):null}])),keys);
async function pair(page,A,B,ka,kb){
 await p.goto('https://panorae.sercle.com/#'+page,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(12000);
 for(const [a,bb] of [[false,false],[true,false],[true,true],[false,true],[false,false]]){
  const la=await set(A,a),lb=await set(B,bb);await p.waitForTimeout(9000);const s=await rt([ka,kb]);
  const ok=la!==null&&lb!==null&&s[ka].on===a&&s[kb].on===bb&&(s[ka].drawn===null||s[ka].drawn===a)&&(s[kb].drawn===null||s[kb].drawn===bb);
  steps.push({page,want:[a,bb],labels:[la,lb],s,ok});console.log(ok?'ok  ':'FAIL',page,a,bb,JSON.stringify([la,lb]),JSON.stringify(s));
 }
}
await pair('land-water','河流|River','湖泊|Lake','rivers','lakes');
await set('河流|River',true);await set('湖泊|Lake',true);
await earth().evaluate(()=>window.EarthView.location(45.5,-84,1.6e6));await p.waitForTimeout(12000);
await p.screenshot({path:`${OUT}/great-lakes-rivers-lakes.jpg`,quality:80});
await pair('oceans','^潮汐|^Tides','海平面异常|Sea level anomaly','tides','sla');
fs.writeFileSync(`${OUT}/p2split.json`,JSON.stringify({when:new Date().toISOString(),kind:'headless simulation',cand:!!process.env.CAND,errors,steps},null,1));
console.log('fails',steps.filter(s=>!s.ok).length,'errors',errors.length);await b.close();
