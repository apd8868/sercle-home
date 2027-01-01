// EARTH-PRO-001 P2.2 space weather: each SWPC-backed item gives a value with its time (and a map layer where it has one). Headless simulation.
// CAND=<panorae-candidate> node sw.mjs <out>
import {open} from '../tools/cand-context.mjs';import fs from 'fs';
const OUT=process.argv[2]||'out';fs.mkdirSync(OUT,{recursive:true});
const {b,p,errors}=await open();
await p.goto('https://panorae.sercle.com/#space-weather',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(14000);
const earth=()=>p.frames().find(f=>f.url().includes('/earth-runtime/'));
const items=await p.evaluate(()=>[...document.querySelectorAll('input[data-variable]')].map(i=>i.closest('label').textContent.trim()));
console.log('items',JSON.stringify(items));
const CASES=[['太阳X射线|Solar X-rays','xray'],['太阳耀斑|Solar flares','flares'],['太阳黑子|Sunspots','sunspots'],['^太阳风|^Solar wind','solarwind'],['Kp','kp'],['辐射带|Radiation belts','electrons'],['极光椭圆|Auroral oval','aurora'],['极光可见线|view line','viewline'],['电离层|Ionosphere','tec'],['磁层顶|Magnetopause','magnetopause']];
const res=[];
for(const [re,k] of CASES){
 const label=await p.evaluate(src=>{const r=new RegExp(src);const i=[...document.querySelectorAll('input[data-variable]')].find(i=>r.test(i.closest('label')?.textContent||''));if(!i)return null;if(!i.checked)i.click();return i.closest('label').textContent.trim()},re);
 await p.waitForTimeout(k==='tec'||k==='magnetopause'||k==='aurora'?20000:8000);
 const st=earth()?await earth().evaluate(k=>{const l=document.querySelector('.panel-note .sw-'+k+'-status');return {on:window.EarthLayerControl.isOn(k),shown:window.EarthSpace?.shown(k),status:l&&!l.hidden?l.textContent:null}},k):{frame:false};
 const ok=!!label&&st.on&&st.shown&&!!st.status&&!/unavailable/.test(st.status)&&/\d\d:\d\d UTC|\d{4}-\d\d/.test(st.status);
 res.push({k,label,ok,...st});console.log(ok?'ok  ':'FAIL',k,JSON.stringify(label),'|',st.status);
}
if(earth()){await earth().evaluate(()=>window.EarthView.location(70,-100,1.2e7));await p.waitForTimeout(12000);await p.screenshot({path:`${OUT}/aurora-viewline-tec.jpg`,quality:75,clip:{x:255,y:205,width:1045,height:650}});
 await earth().evaluate(()=>window.EarthView.location(0,0,2.5e8));await p.waitForTimeout(10000);await p.screenshot({path:`${OUT}/magnetopause.jpg`,quality:75,clip:{x:255,y:205,width:1045,height:650}});}
fs.writeFileSync(`${OUT}/sw.json`,JSON.stringify({when:new Date().toISOString(),kind:'headless simulation',cand:!!process.env.CAND,errors,items,res},null,1));
console.log('pass',res.filter(r=>r.ok).length,'/',res.length,'errors',errors.length,JSON.stringify(errors).slice(0,300));await b.close();
