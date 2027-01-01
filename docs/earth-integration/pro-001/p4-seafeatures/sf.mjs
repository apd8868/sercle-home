// EARTH-PRO-001 P4.2: named seafloor features (GEBCO gazetteer) on Oceans, headless simulation. CAND=<cand> node sf.mjs <out>
import {open} from '../tools/cand-context.mjs';import fs from 'fs';
const OUT=process.argv[2]||'out';fs.mkdirSync(OUT,{recursive:true});
const {b,p,errors}=await open();const res=[];
const earth=()=>p.frames().find(f=>f.url().includes('/earth-runtime/'));
const tick=re=>p.evaluate(src=>{const r=new RegExp(src);const i=[...document.querySelectorAll('input[data-variable]')].find(i=>r.test(i.closest('label')?.textContent||''));if(!i)return null;i.click();return i.closest('label').textContent.trim()},re);
const st=c=>earth().evaluate(c=>{const l=document.querySelector('.panel-note .'+c);return l&&!l.hidden?l.textContent:null},c);
const ok=(name,cond,info)=>{res.push({name,ok:!!cond,info});console.log(cond?'ok  ':'FAIL',name,'|',JSON.stringify(info).slice(0,420));};
const shot=n=>p.screenshot({path:`${OUT}/${n}.jpg`,quality:72,clip:{x:255,y:205,width:1045,height:650}});
const view=(lat,lon,h)=>earth().evaluate(([a,b,c])=>window.EarthView.location(a,b,c),[lat,lon,h]);
// overlap + limb check on the labels actually shown
const audit=()=>earth().evaluate(()=>{const C=window.Cesium,v=window.EarthView.viewer||null;return window.EarthSeaFeatures.audit?.()||null;});
await p.goto('https://panorae.sercle.com/#oceans',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(20000);
const l=await tick('^海底地名|^Undersea feature names');await p.waitForTimeout(8000);let s=await st('seafeatures-status');
ok('own key; status with 5,477 features and GEBCO citation',!!l&&/5,477 named features/.test(s||'')&&/IHO-IOC GEBCO Gazetteer of Undersea Feature Names, www\.gebco\.net/.test(s||''),{l,s:(s||'').slice(0,300)});
await view(15,150,1.15e7);await p.waitForTimeout(5000);let a=await audit();
ok('global view over the Pacific: major features labelled (Mariana Trench), no overlap, none behind the limb',a&&a.shown.some(t=>/^Mariana Trench$/.test(t))&&a.overlaps===0&&a.behind===0&&a.shown.length>=10,{n:a&&a.shown.length,overlaps:a&&a.overlaps,behind:a&&a.behind,sample:a&&a.shown.slice(0,12)});
await shot('seafeatures-pacific');
await view(-30,-14,2.5e6);await p.waitForTimeout(5000);a=await audit();
ok('regional view South Atlantic: more, smaller features appear (seamounts/hills), still no overlap or limb leak',a&&a.shown.length>=8&&a.overlaps===0&&a.behind===0,{n:a&&a.shown.length,overlaps:a&&a.overlaps,sample:a&&a.shown.slice(0,12)});
await shot('seafeatures-atlantic');
const q=await earth().evaluate(async()=>({mar:await window.EarthSeaFeatures.at(11.35,142.2),hawaii:await window.EarthSeaFeatures.at(19.5,-155.5)}));
ok('click query: Mariana Trench near Challenger Deep; an answer (or none) near Hawaii',q.mar&&(q.mar.within.concat(q.mar.near?[q.mar.near]:[])).some(x=>/Mariana/.test(x.name)),q);
await tick('^海底地名|^Undersea feature names');await p.waitForTimeout(1500);
ok('off removes primitives and status',!(await earth().evaluate(()=>window.EarthSeaFeatures.shown()))&&!(await st('seafeatures-status')),null);
ok('no page errors',errors.length===0,errors.slice(0,5));
fs.writeFileSync(`${OUT}/sf.json`,JSON.stringify({when:new Date().toISOString(),kind:'headless simulation',res,errors},null,1));console.log('pass',res.filter(r=>r.ok).length,'/',res.length);await b.close();
