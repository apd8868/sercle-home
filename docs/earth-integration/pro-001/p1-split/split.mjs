// EARTH-PRO-001 P1.10 independent controls: Sea surface temperature vs Sea ice on the Oceans page (headless simulation).
// CAND=<panorae-candidate> node split.mjs <out>
import {open} from '../tools/cand-context.mjs';import fs from 'fs';
const OUT=process.argv[2]||'out';fs.mkdirSync(OUT,{recursive:true});
const {b,ctx,p,errors}=await open();
await ctx.addInitScript(()=>{let C;Object.defineProperty(window,'Cesium',{configurable:true,get(){return C},set(v){C=v;try{const R=v.Scene.prototype.render;v.Scene.prototype.render=function(...a){window.__probeScene=this;return R.apply(this,a)};}catch(e){}}});});
await p.goto('https://panorae.sercle.com/#oceans',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(14000);
const earth=()=>p.frames().find(f=>f.url().includes('/earth-runtime/'));
const layers=()=>earth().evaluate(()=>{const L=window.__probeScene.imageryLayers,out={sst:0,ice:0};for(let i=0;i<L.length;i++){const u=L.get(i).imageryProvider?.url||L.get(i).imageryProvider?._resource?.url||'';if(/Sea_Surface_Temperature\//.test(u))out.sst++;if(/Sea_Ice_Concentration/.test(u))out.ice++;}return out});
const box=re=>p.evaluate(src=>{const r=new RegExp(src);const i=[...document.querySelectorAll('input[data-variable]')].find(i=>r.test(i.closest('label')?.textContent||''));return i?{id:i.dataset.variable,checked:i.checked,label:i.closest('label').textContent.trim()}:null},re.source);
const set=(re,on)=>p.evaluate(([src,on])=>{const r=new RegExp(src);const i=[...document.querySelectorAll('input[data-variable]')].find(i=>r.test(i.closest('label')?.textContent||''));if(i&&i.checked!==on)i.click();},[re.source,on]);
const T=/海表温度|Sea surface temperature/,I=/^海冰|Sea ice/;const steps=[];
const rec=async(name,exp)=>{await p.waitForTimeout(6000);const l=await layers(),t=await box(T),i=await box(I);const ok=l.sst===exp[0]&&l.ice===exp[1]&&!!t?.checked===!!exp[0]&&!!i?.checked===!!exp[1];steps.push({name,ok,l,t,i});console.log(ok?'ok  ':'FAIL',name,JSON.stringify({l,t:t&&[t.label,t.checked],i:i&&[i.label,i.checked]}));};
await set(T,false);await set(I,false);await rec('both off',[0,0]);
await set(T,true);await rec('SST only',[1,0]);
await set(I,true);await rec('SST + sea ice',[1,1]);
await set(T,false);await rec('sea ice only',[0,1]);
await set(I,false);await rec('both off again',[0,0]);
fs.writeFileSync(`${OUT}/split.json`,JSON.stringify({when:new Date().toISOString(),kind:'headless simulation',cand:!!process.env.CAND,errors,steps},null,1));
console.log('fails',steps.filter(s=>!s.ok).length,'errors',errors);await b.close();
