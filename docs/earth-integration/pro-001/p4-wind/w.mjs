// EARTH-PRO-001 P4.1: wind display fidelity (headless simulation + numerical checks). CAND=<cand> node w.mjs <out>
import {open} from '../tools/cand-context.mjs';import fs from 'fs';
const OUT=process.argv[2]||'out';fs.mkdirSync(OUT,{recursive:true});const res=[];
const ok=(name,cond,info)=>{res.push({name,ok:!!cond,info});console.log(cond?'ok  ':'FAIL',name,'|',JSON.stringify(info).slice(0,400));};
// 1. seeding density per unit area (the formula used in earth-windflow.js), Monte Carlo, view 0-80 deg N
const src=fs.readFileSync(process.env.CAND+'/earth-runtime/assets/js/pages/earth-windflow.js','utf8');
const areaSeed=/Math\.asin\(s0\+\(s1-s0\)\*rnd\(\)\)/.test(src);
let seed=7;const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
const dens=f=>{const bins=new Array(8).fill(0);for(let i=0;i<400000;i++){const lat=f();bins[Math.min(7,Math.floor(lat/10))]++;}
 return bins.map((n,k)=>n/(Math.sin((k+1)*10*Math.PI/180)-Math.sin(k*10*Math.PI/180)));};   // per unit area
const s0=0,s1=Math.sin(80*Math.PI/180),A=dens(()=>Math.asin(s0+(s1-s0)*rnd())*180/Math.PI),U=dens(()=>80*rnd());
const ratio=a=>+(a[7]/a[0]).toFixed(3);
ok('particle seeds: equal density per km2 at all latitudes (70-80N vs 0-10N ~1.0; old uniform-latitude ~3.8)',areaSeed&&Math.abs(ratio(A)-1)<0.03&&ratio(U)>3,{areaSeed,newRatio:ratio(A),oldRatio:ratio(U)});
// 2. in the page: barbs (WMO) and arrow lengths
const {b,p,errors}=await open();const earth=()=>p.frames().find(f=>f.url().includes('/earth-runtime/'));
await p.goto('https://panorae.sercle.com/#weather',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(20000);
const m=await earth().evaluate(()=>{const M=window.EarthWindSymbolMath;const kt=k=>k*1852/3600;
 return {b50:M.parts(kt(50)),b65:M.parts(kt(65)),b15:M.parts(kt(15)),b2:M.parts(kt(2)),
  l10:[5,10,20,25,29].map(s=>+M.arrowLength(s,30).toFixed(2)),lup:[20,40,60,70].map(s=>+M.arrowLength(s,75).toFixed(2))};});
ok('WMO barbs: 50 kt pennant, 65 kt pennant+full+half, 15 kt full+half, 2 kt calm',JSON.stringify(m.b50)==='{"flags":1,"full":0,"half":0}'&&JSON.stringify(m.b65)==='{"flags":1,"full":1,"half":1}'&&JSON.stringify(m.b15)==='{"flags":0,"full":1,"half":1}'&&JSON.stringify(m.b2)==='{"flags":0,"full":0,"half":0}',m);
const inc=a=>a.every((v,i)=>!i||v>a[i-1]);
ok('learn arrows: length strictly increases with speed at 10 m (to 30 m/s) and aloft (to 75 m/s); 25 vs 29 m/s now differ',inc(m.l10)&&inc(m.lup)&&m.l10[4]-m.l10[3]>1,m);
const flow=await earth().evaluate(()=>!!document.querySelector('[data-layer="wind"]')&&window.EarthLayerControl.isOn('wind'));
ok('wind layer still on by default on Weather',flow,flow);
await p.screenshot({path:`${OUT}/wind-weather.jpg`,quality:72,clip:{x:255,y:205,width:1045,height:650}});
ok('no page errors',errors.length===0,errors.slice(0,5));
fs.writeFileSync(`${OUT}/w.json`,JSON.stringify({when:new Date().toISOString(),kind:'headless simulation + numerical',res,errors},null,1));console.log('pass',res.filter(r=>r.ok).length,'/',res.length);await b.close();
