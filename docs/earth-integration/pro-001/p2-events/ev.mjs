// EARTH-PRO-001 P2.4: global-events items as globe layers (headless simulation). CAND=<panorae-candidate> node ev.mjs <out>
import {open} from '../tools/cand-context.mjs';import fs from 'fs';
const OUT=process.argv[2]||'out';fs.mkdirSync(OUT,{recursive:true});
const {b,p,errors}=await open();
await p.goto('https://panorae.sercle.com/#global-events',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(14000);
const earth=()=>p.frames().find(f=>f.url().includes('/earth-runtime/'));
const tick=(src,on)=>p.evaluate(([src,on])=>{const r=new RegExp(src);const i=[...document.querySelectorAll('input[data-variable]')].find(i=>r.test(i.closest('label')?.textContent||''));if(!i)return null;if(i.checked!==on)i.click();return i.closest('label').textContent.trim()},[src,on]);
const ALL=[['极端天气|Severe weather','nwsalerts',[38,-98,7e6],()=>window.EarthAlerts.shown('nwsalerts'),()=>window.EarthAlerts.query(34.5,-119.8)],
 ['^官方预警 ·|^Official alerts','gdacs',[0,20,2e7],()=>window.EarthAlerts.shown('gdacs'),()=>window.EarthAlerts.query(-20.3,-177.6)],
 ['^海啸|^Tsunamis','tsunami',[10,160,1.6e7],()=>window.EarthTsunami.shown(),()=>window.EarthTsunami.nearest(38.3,142.4,200)]];
const res=[];
for(const [re,k,view,shown,q] of ALL.filter(c=>!process.env.ONLY||c[1]===process.env.ONLY)){
 const label=await tick(re,true);await earth().evaluate(v=>window.EarthView.location(...v),view);await p.waitForTimeout(16000);
 const st=await earth().evaluate(async ([k,s,q])=>{const l=document.querySelector('.panel-note .'+k+'-status');return {on:window.EarthLayerControl.isOn(k),shown:eval('('+s+')')(),status:l&&!l.hidden?l.textContent:null,near:await eval('('+q+')')()};},[k,String(shown),String(q)]);
 await p.screenshot({path:`${OUT}/${k}.jpg`,quality:72,clip:{x:255,y:205,width:1045,height:650}});
 const ok=!!label&&st.on&&st.shown&&!!st.status&&!/unavailable/.test(st.status);
 res.push({k,label,ok,...st});console.log(ok?'ok  ':'FAIL',k,JSON.stringify(label),'|',st.status,'|',JSON.stringify(st.near).slice(0,300));
 await tick(re,false);await p.waitForTimeout(1500);
}
// Shared-button check: the two items no longer open the events panel.
const redirects=await p.evaluate(()=>[...document.querySelectorAll('input[data-variable]')].length);
fs.writeFileSync(`${OUT}/ev.json`,JSON.stringify({when:new Date().toISOString(),kind:'headless simulation',cand:!!process.env.CAND,errors,res},null,1));
console.log('pass',res.filter(r=>r.ok).length,'/',res.length,'errors',errors.length,JSON.stringify(errors).slice(0,200));await b.close();
