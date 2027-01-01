// EARTH-PRO-001 P2.5: one layer per case on its Panorae page (headless simulation).
// CAND=<panorae-candidate> node p25.mjs <out> [key,...]   Cases: [page, row pattern, layer key, view, shown(), probe()]
import {open} from '../tools/cand-context.mjs';import fs from 'fs';
const OUT=process.argv[2]||'out';const only=(process.argv[3]||'').split(',').filter(Boolean);fs.mkdirSync(OUT,{recursive:true});
const CASES=[
 ['climate-cryosphere','^永久冻土|^Permafrost','permafrost',[65,110,1.2e7],()=>window.EarthPermafrost.shown(),async()=>({yakutsk:await window.EarthPermafrost.at(62.03,129.73),oslo:await window.EarthPermafrost.at(59.91,10.75),fairbanks:await window.EarthPermafrost.at(64.84,-147.72)})],
 ['oceans','^海水 pH|^Ocean pH','glodapph',[0,-150,2e7],()=>window.EarthWoa.shown('glodapph'),async()=>({pacific:await window.EarthWoa.at('glodapph',0.5,-150.5),npac:await window.EarthWoa.at('glodapph',45.5,-160.5)})],
 ['biosphere','^珊瑚礁|^Reefs','reefs',[-18,147,3e6],()=>window.EarthReefs.shown(),async()=>({gbr:await window.EarthReefs.nearest(-18.3,147.7),denver:await window.EarthReefs.nearest(39.7,-105)})],
 ['climate-cryosphere','^降水异常|^Precipitation anomaly','precipanom',[15,60,2e7],()=>window.EarthGpcp.shown(),async()=>({mumbai:await window.EarthGpcp.at(19,73),sahara:await window.EarthGpcp.at(23,12),panel:!!document.querySelector('.gpcp-panel')})],
 ['living-earth','^板块边界|^Plate boundaries','plates',[10,140,1.6e7],()=>window.EarthLayerControl.isOn('plates'),async()=>window.EarthTectonics?.nearest?await window.EarthTectonics.nearest(11.3,142.2):'no nearest()'],
 ['biosphere','^物种观测|^Species observations','gbif',[37.8,-122.4,4e5],()=>window.EarthGbif.shown(),async()=>({view:window.EarthGbif.last(),sf:await window.EarthGbif.at(37.77,-122.45)})],
 ['oceans','^深海温度|^Temperature at depth','woatemp',[0,-150,2e7],()=>window.EarthWoa.shown('woatemp'),async()=>({pacific:await window.EarthWoa.at('woatemp',0.5,-150.5),redsea1000:(await window.EarthWoa.at('woatemp',21.5,38.5)),land:(await window.EarthWoa.at('woatemp',40,-100)).value})],
 ['oceans','^溶解氧|^Dissolved oxygen','woaoxygen',[10,-100,2e7],()=>window.EarthWoa.shown('woaoxygen'),async()=>({omz:(await window.EarthWoa.at('woaoxygen',10.5,-100.5)).profile,panel:!!document.querySelector('.woa-panel')})],
 ['climate-cryosphere','^冰川与冰盖|^Glaciers and ice','glaciers',[66,-30,5e6],()=>window.EarthGlaciers.shown(),async()=>({vatna:await window.EarthGlaciers.at(64.4,-16.8),ross:await window.EarthGlaciers.at(-81,-175),paris:await window.EarthGlaciers.at(48.85,2.35)})],
 ['climate-cryosphere','^大气二氧化碳|^Atmospheric CO','co2',[20,-150,2e7],()=>window.EarthCO2.shown(),()=>window.EarthCO2.latest()],
];
const {b,p,errors}=await open();const res=[];let page='';
const earth=()=>p.frames().find(f=>f.url().includes('/earth-runtime/'));
for(const [pg,re,k,view,shown,probe] of CASES.filter(c=>!only.length||only.includes(c[2]))){
 if(pg!==page){await p.goto('https://panorae.sercle.com/#'+pg,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(14000);page=pg;}
 const label=await p.evaluate(([src])=>{const r=new RegExp(src);const i=[...document.querySelectorAll('input[data-variable]')].find(i=>r.test(i.closest('label')?.textContent||''));if(!i)return null;if(!i.checked)i.click();return i.closest('label').textContent.trim()},[re]);
 await earth().evaluate(v=>window.EarthView.location(...v),view);await p.waitForTimeout(16000);
 // a layer that reports it is still loading gets up to 45 s more (the wait is recorded), then is judged as it stands
 let waited=0;while(waited<45000&&await earth().evaluate(k=>{const l=document.querySelector('.panel-note .'+k+'-status');return !!l&&/loading/i.test(l.textContent);},k)){await p.waitForTimeout(1000);waited+=1000;}
 if(waited)console.log('   (',k,'still loading after the fixed wait; +'+waited/1000+' s)');
 const base=await earth().evaluate(k=>{const l=document.querySelector('.panel-note .'+k+'-status');return {on:window.EarthLayerControl.isOn(k),status:l&&!l.hidden?l.textContent:null};},k);
 const shownV=await earth().evaluate(shown).catch(e=>'ERR '+e.message);let near=null;try{near=await earth().evaluate(probe);}catch(e){near='ERR '+e.message;}
 const st={...base,shown:shownV,near};
 await p.screenshot({path:`${OUT}/${k}.jpg`,quality:72,clip:{x:255,y:205,width:1045,height:650}});
 const ok=!!label&&st.on&&st.shown&&!!st.status&&!/unavailable/.test(st.status);
 res.push({page:pg,k,label,ok,...st});console.log(ok?'ok  ':'FAIL',k,JSON.stringify(label),'|',st.status,'|',JSON.stringify(st.near).slice(0,260));
 await p.evaluate(([src])=>{const r=new RegExp(src);const i=[...document.querySelectorAll('input[data-variable]')].find(i=>r.test(i.closest('label')?.textContent||''));if(i?.checked)i.click();},[re]);await p.waitForTimeout(1500);
}
fs.writeFileSync(`${OUT}/p25.json`,JSON.stringify({when:new Date().toISOString(),kind:'headless simulation',cand:!!process.env.CAND,errors,res},null,1));
console.log('pass',res.filter(r=>r.ok).length,'/',res.length,'errors',errors.length,JSON.stringify(errors).slice(0,200));await b.close();
