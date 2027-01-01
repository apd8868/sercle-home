// EARTH-PRO-001 P4.5: radiosonde soundings (IGRA2) on Weather, headless simulation with live NCEI data. CAND=<cand> node raob.mjs <out>
import {open} from '../tools/cand-context.mjs';import fs from 'fs';
const OUT=process.argv[2]||'out';fs.mkdirSync(OUT,{recursive:true});
const {b,p,errors}=await open();const res=[];
const earth=()=>p.frames().find(f=>f.url().includes('/earth-runtime/'));
const tick=re=>p.evaluate(src=>{const r=new RegExp(src);const i=[...document.querySelectorAll('input[data-variable]')].find(i=>r.test(i.closest('label')?.textContent||''));if(!i)return null;i.click();return i.closest('label').textContent.trim()},re);
const st=c=>earth().evaluate(c=>{const l=document.querySelector('.panel-note .'+c);return l&&!l.hidden?l.textContent:null},c);
const ok=(name,cond,info)=>{res.push({name,ok:!!cond,info});console.log(cond?'ok  ':'FAIL',name,'|',JSON.stringify(info).slice(0,450));};
await p.goto('https://panorae.sercle.com/#weather',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(20000);
const l=await tick('^探空廓线|^Radiosonde soundings');await p.waitForTimeout(5000);const s=await st('raob-status');
ok('own key on Weather, kind label says archive delay (not live); status names IGRA2 stations, public domain and delay',!!l&&/存档|archive/.test(l)&&!/实时/.test(l)&&/812 IGRA2 stations/.test(s||'')&&/public domain/.test(s||'')&&/delay/.test(s||''),{l,s});
// parser unit check on two hand-written IGRA2 lines (format from the IGRA2 data-format description)
const u=await earth().evaluate(()=>{const txt='#USM00072520 2026 12 28 12 1106    3 ncdc-nws           405167  -802167\n21     0  97526B  359    20B  970     4   350    21 \n10   115  85000  1500B  -12B  800    30   270   150 \n10   115  50000  5600B -250B  300   100   250   300 \n';
 const S=window.EarthRaob._parse(txt);return {time:S.time.toISOString(),n:S.lev.length,l0:S.lev[0],l1:S.lev[1],fz:window.EarthRaob._freezing(S.lev)};});
ok('parser: time, pressure hPa, height, T, Td=T-DPD, RH, wind; 0 °C level linear between 359 m (+2.0) and 1500 m (−1.2) = 1,072 m',u.time==='2026-12-28T12:00:00.000Z'&&u.n===3&&u.l0.p===975.26&&u.l0.t===2&&u.l0.td===1.6&&u.l0.rh===97&&u.l1.ws===15&&u.l1.wd===270&&u.fz===1072,u);
const q=await earth().evaluate(async()=>{const t0=performance.now();const r=await window.EarthRaob.at(40.6,-80.1);r.ms=Math.round(performance.now()-t0);const L=window.EarthRaob.last();
 return {r,panel:window.EarthRaob.panel(),sfc:L.lev.find(l=>l.type[1]==='1'),maxLev:L.lev.length,age_h:Math.round((Date.now()-L.time)/36e5),hasChart:!!document.querySelector('.raob-panel svg path'),rows:document.querySelectorAll('.raob-table tr').length};});
ok('Pittsburgh click: nearest station PIT loaded from NCEI, latest launch within 7 days, surface ~970 hPa, panel with chart and standard-level table',q.r&&q.r.id==='USM00072520'&&q.age_h<24*7&&q.sfc&&q.sfc.p>930&&q.sfc.p<1000&&q.panel&&q.hasChart&&q.rows>=8,q);
await p.waitForTimeout(1500);await p.screenshot({path:`${OUT}/raob-pittsburgh.jpg`,quality:74,clip:{x:255,y:205,width:1045,height:650}});
const far=await earth().evaluate(()=>window.EarthRaob.at(-45,-130));
ok('mid-Pacific click: states no station within 300 km, names the nearest',far&&far.none&&far.km>300,far);
const qr=await earth().evaluate(()=>{const C=window.Cesium;return !!document.querySelector('[data-layer="raob"]');});
await tick('^探空廓线|^Radiosonde soundings');await p.waitForTimeout(1500);
ok('off removes dots, panel and status',!(await earth().evaluate(()=>window.EarthRaob.shown()||window.EarthRaob.panel()))&&!(await st('raob-status')),null);
ok('no page errors (CSP allows www.ncei.noaa.gov)',errors.length===0,errors.slice(0,5));
fs.writeFileSync(`${OUT}/raob.json`,JSON.stringify({when:new Date().toISOString(),kind:'headless simulation, live NCEI data',res,errors},null,1));console.log('pass',res.filter(r=>r.ok).length,'/',res.length);await b.close();
