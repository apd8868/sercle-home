// EARTH-PRO-001 P2.3a: plate boundaries, plate velocity, earthquake depth on the Geology page (headless simulation).
// CAND=<panorae-candidate> node geo.mjs <out>
import {open} from '../tools/cand-context.mjs';import fs from 'fs';
const OUT=process.argv[2]||'out';fs.mkdirSync(OUT,{recursive:true});
const {b,p,errors}=await open();
await p.goto('https://panorae.sercle.com/#geology',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(14000);
const earth=()=>p.frames().find(f=>f.url().includes('/earth-runtime/'));
const tick=(src,on)=>p.evaluate(([src,on])=>{const r=new RegExp(src);const i=[...document.querySelectorAll('input[data-variable]')].find(i=>r.test(i.closest('label')?.textContent||''));if(!i)return null;if(i.checked!==on)i.click();return i.closest('label').textContent.trim()},[src,on]);
const res=[];
const ALL=[['板块边界|Plate boundaries','plates',[10,150,1.2e7]],['板块相对速度|Plate velocity','platevel',[-20,-100,1.2e7]],['震源深度|Earthquake depth','quakedepth',[0,150,1.5e7]],['活动断层|Active faults','faults',[37,-119,1.6e6]],['海啸报道|Tsunami reports','tsunami',[10,160,1.6e7]],['地球内部剖面|Interior cross-section','prem',[0,0,2e7]],['重力场|Gravity field','gravity',[15,-70,1.4e7]]];
for(const [re,k,view] of ALL.filter(c=>!process.env.ONLY||c[1]===process.env.ONLY)){
 const label=await tick(re,true);await earth().evaluate(v=>window.EarthView.location(...v),view);await p.waitForTimeout(12000);
 const st=await earth().evaluate(async k=>{const l=document.querySelector('.panel-note .'+k+'-status');let near=null;if(k==='gravity')near=await window.EarthGravity.at(11.35,142.2);else if(k==='prem')near=await window.EarthPrem.at(3000);else if(k==='tsunami')near=await window.EarthTsunami.nearest(38.3,142.4,200);else if(k==='faults')near=await window.EarthTectonics.nearestFault(35.67,-117.45,30);else if(k!=='quakedepth')near=await window.EarthTectonics.nearest(35.5,142.5,300);
  return {on:window.EarthLayerControl.isOn(k),shown:k==='quakedepth'?null:k==='tsunami'?window.EarthTsunami.shown():k==='prem'?window.EarthPrem.shown():k==='gravity'?window.EarthGravity.shown():window.EarthTectonics.shown(k),status:l&&!l.hidden?l.textContent:null,near};},k);
 await p.screenshot({path:`${OUT}/${k}.jpg`,quality:72,clip:{x:255,y:205,width:1045,height:650}});
 const ok=!!label&&st.on&&st.shown!==false&&!!st.status&&!/unavailable/.test(st.status)&&(k==='quakedepth'||!!st.near);
 res.push({k,label,ok,...st});console.log(ok?'ok  ':'FAIL',k,JSON.stringify(label),'|',st.status,'|',JSON.stringify(st.near));
 await tick(re,false);await p.waitForTimeout(1500);
}
fs.writeFileSync(`${OUT}/geo.json`,JSON.stringify({when:new Date().toISOString(),kind:'headless simulation',cand:!!process.env.CAND,errors,res},null,1));
console.log('pass',res.filter(r=>r.ok).length,'/',res.length,'errors',errors.length,JSON.stringify(errors).slice(0,200));await b.close();
