// EARTH-PRO-001 P6.1 follow-up: point-query panel renders rows for layers on (render() used layer() out of scope). CAND=<cand> node query.mjs <out>
import {open} from '../tools/cand-context.mjs';import fs from 'fs';
const OUT=process.argv[2]||'out';fs.mkdirSync(OUT,{recursive:true});const {b,p,errors}=await open();const res=[];
const earth=()=>p.frames().find(f=>f.url().includes('/earth-runtime/'));
const ok=(n,c,i)=>{res.push({n,ok:!!c,i});console.log(c?'ok  ':'FAIL',n,'|',JSON.stringify(i).slice(0,400));};
const tick=re=>p.evaluate(src=>{const r=new RegExp(src);const i=[...document.querySelectorAll('input[data-variable]')].find(i=>r.test(i.closest('label')?.textContent||''));if(!i)return null;i.click();return i.closest('label').textContent.trim()},re);
for(const [pg,re,row,lat,lon] of [['weather','^探空廓线|^Radiosonde soundings','Radiosonde',40.5,-80.2],['oceans','^海底地名|^Undersea feature names','Undersea feature',11.35,142.2],['geology','^板块边界|^Plate boundaries','',35.7,139.7]]){
 await p.goto('https://panorae.sercle.com/#'+pg,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(18000);const e0=errors.length;
 const l=await tick(re);await p.waitForTimeout(4000);
 await earth().evaluate(([a,o])=>window.EarthView.location(a,o,3e6),[lat,lon]);await p.waitForTimeout(5000);
 const box=await p.evaluate(()=>{const f=[...document.querySelectorAll('iframe')].find(x=>x.src.includes('earth-runtime'));const r=f.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
 await p.mouse.click(box.x,box.y);await p.waitForTimeout(14000);
 const panel=await earth().evaluate(()=>{const q=[...document.querySelectorAll('dl')].map(d=>d.innerText).join(' | ');return q;});
 ok(pg+': point query panel opens with rows'+(row?' incl. "'+row+'"':'')+' and no page error',!!l&&panel.length>50&&(!row||panel.includes(row))&&errors.length===e0,{l,tail:panel.slice(-260),errs:errors.slice(e0)});}
fs.writeFileSync(`${OUT}/query.json`,JSON.stringify({when:new Date().toISOString(),kind:'headless simulation',res,errors},null,1));console.log('pass',res.filter(r=>r.ok).length,'/',res.length);await b.close();
