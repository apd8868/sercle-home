// EARTH-PRO-001 P2.1: each GIBS-backed Panorae item draws, reports its date and returns a colour-band value (headless simulation).
// CAND=<panorae-candidate> node gibs.mjs <out>
import {open} from '../tools/cand-context.mjs';import fs from 'fs';
const OUT=process.argv[2]||'out';fs.mkdirSync(OUT,{recursive:true});
const {b,p,errors}=await open();
const CASES=[["biosphere","森林覆盖|Forest cover","forest",[-4.5,-65,6000000]],["biosphere","湿地|Wetlands","wetlands",[-18,-57,3000000]]];
const res=[];let lastPage='';
const earth=()=>p.frames().find(f=>f.url().includes('/earth-runtime/'));
for(const [pg,re,k,[lat,lon,h]] of CASES){
 if(pg!==lastPage){await p.goto('https://panorae.sercle.com/#'+pg,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(12000);lastPage=pg;}
 const label=await p.evaluate(src=>{const r=new RegExp(src);const i=[...document.querySelectorAll('input[data-variable]')].find(i=>r.test(i.closest('label')?.textContent||''));if(!i)return null;if(!i.checked)i.click();return i.closest('label').textContent.trim()},re);
 if(!label){res.push({pg,k,ok:false,why:'item not found'});console.log('FAIL',pg,k,'item not found');continue;}
 await earth().evaluate(([a,o,hh])=>window.EarthView.location(a,o,hh),[lat,lon,h]);await p.waitForTimeout(14000);
 const st=await earth().evaluate(async([k,lat,lon])=>{
  const E=window.EarthElevationCore;
  const pixel=async(t,la,lo,z)=>{const tile=E.tileXY(la,lo,z);const r=await fetch(t.replace('{z}',z).replace('{x}',tile.x).replace('{y}',tile.y));if(!r.ok)throw Error('tile '+r.status);const bm=await createImageBitmap(await r.blob());const c=new OffscreenCanvas(bm.width,bm.height);const x=c.getContext('2d');x.drawImage(bm,0,0);const n=2**z,px=((lo+180)/360*n-tile.x)*bm.width,s=Math.sin(la*Math.PI/180),py=((0.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n-tile.y)*bm.height;return [...x.getImageData(Math.min(bm.width-1,Math.floor(px)),Math.min(bm.height-1,Math.floor(py)),1,1).data];};
  const line=document.querySelector('.panel-note .gibs-'+k+'-status');
  let pt=null;try{pt=(await window.EarthGibs.point(lat,lon,pixel)).find(x=>x.key===k)||null}catch(e){pt={err:e.message}}
  return {on:window.EarthLayerControl.isOn(k),shown:window.EarthGibs.shown(k),date:window.EarthGibs.date[k]??null,status:line&&!line.hidden?line.textContent:null,pt};
 },[k,lat,lon]);
 const ok=st.on&&st.shown&&!!st.status&&!/unavailable/.test(st.status)&&st.pt&&!st.pt.failed&&!st.pt.err;
 await p.screenshot({path:`${OUT}/${pg}-${k}.jpg`,quality:70,clip:{x:255,y:205,width:1045,height:650}});
 res.push({pg,k,label,ok,...st});console.log(ok?'ok  ':'FAIL',pg,k,JSON.stringify(label),st.date,JSON.stringify(st.pt).slice(0,160));
 await p.evaluate(src=>{const r=new RegExp(src);const i=[...document.querySelectorAll('input[data-variable]')].find(i=>r.test(i.closest('label')?.textContent||''));if(i?.checked)i.click()},re);await p.waitForTimeout(1500);
}
fs.writeFileSync(`${OUT}/gibs.json`,JSON.stringify({when:new Date().toISOString(),kind:'headless simulation (software GL)',cand:!!process.env.CAND,errors,res},null,1));
console.log('pass',res.filter(r=>r.ok).length,'/',res.length,'errors',errors.length);await b.close();
