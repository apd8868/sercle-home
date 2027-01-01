// EARTH-PRO-001 P1.4 navigation flow test (headless simulation): globe <-> street map, place select, reset,
// fullscreen, event centre, tab changes, browser back/forward. CAND=<panorae-candidate> node nav.mjs <out>
import {open} from '../tools/cand-context.mjs';import fs from 'fs';
const OUT=process.argv[2]||'out';fs.mkdirSync(OUT,{recursive:true});
const {b,ctx,p,errors}=await open();
await ctx.addInitScript(()=>{let C;Object.defineProperty(window,'Cesium',{configurable:true,get(){return C},set(v){C=v;try{const R=v.Scene.prototype.render;v.Scene.prototype.render=function(...a){window.__probeScene=this;return R.apply(this,a)};}catch(e){}}});});
await p.goto('https://panorae.sercle.com/#global-events',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(12000);
const earth=()=>p.frames().find(f=>f.url().includes('/earth-runtime/'));
const state=async()=>{const top=await p.evaluate(()=>({hash:location.hash,badge:document.getElementById('type-badge')?.textContent,title:document.getElementById('view-title')?.textContent,fs:!!document.fullscreenElement,
  mapBtn:[...document.querySelectorAll('button')].filter(x=>/^(街道地图|三维地球|Street map)$/.test(x.textContent.trim())&&x.offsetParent).map(x=>x.textContent.trim())}));
 const f=earth();const e=f?await f.evaluate(()=>{const s=window.__probeScene;const map=document.querySelector('.maplibregl-canvas,canvas.maplibregl-canvas');const wrapMap=map?.closest('[hidden]')==null&&map?.offsetParent!==null;
  return {h:s?Math.round(s.camera.positionCartographic.height/1000):null,lat:s?+(s.camera.positionCartographic.latitude*57.2958).toFixed(2):null,lon:s?+(s.camera.positionCartographic.longitude*57.2958).toFixed(2):null,streetVisible:!!map&&wrapMap,globeVisible:!!document.querySelector('.cesium-widget canvas')?.offsetParent}}).catch(e=>({err:String(e)})):{};
 return {...top,...e};};
const steps=[];const rec=async(name,expect)=>{await p.waitForTimeout(2500);const s=await state();const ok=expect?expect(s):null;steps.push({name,ok,...s});console.log(ok===false?'FAIL':ok?'ok  ':'--  ',name,JSON.stringify(s));};
const clickText=async(re,scope='top')=>{const f=scope==='top'?p.mainFrame():earth();return f.evaluate(src=>{const r=new RegExp(src);const x=[...document.querySelectorAll('button,a,[role=button]')].find(x=>r.test(x.textContent.trim())&&x.offsetParent);if(x){x.click();return x.textContent.trim()}return null},re.source);};
await rec('start #global-events',s=>s.hash==='#global-events'&&s.globeVisible&&!s.streetVisible);
const h0=(await state()).h;
console.log('click',await clickText(/^街道地图$/));await rec('street map on',s=>s.badge==='街道地图'&&s.streetVisible);
console.log('click',await clickText(/^三维地球$/));await rec('back to globe',s=>s.badge!=='街道地图'&&s.globeVisible&&!s.streetVisible);
// place select inside the earth frame
const sel=await earth().evaluate(()=>{const s=[...document.querySelectorAll('select')].find(x=>/选择地点|Choose a place|Select place/.test(x.options[0]?.textContent||''));if(!s)return 'no place select: '+[...document.querySelectorAll('select')].map(x=>x.options[0]?.textContent).join('|');const o=[...s.options].find(o=>/东京|Tokyo/.test(o.textContent))||s.options[1];if(!o)return null;s.value=o.value;s.dispatchEvent(new Event('change',{bubbles:true}));return o.textContent;});
await p.waitForTimeout(3000);await rec('place selected: '+sel,s=>s.h!==null&&s.h<h0);
console.log('click',await clickText(/^探索街道$/,'earth'));await rec('explore street from place (3D street level)',s=>s.h!==null&&s.h<5);
const before=await state();
console.log('click',await clickText(/^街道地图$/));await rec('street map at Tokyo',s=>s.streetVisible);
{const box=await p.evaluate(()=>{const r=document.querySelector('#planet-frame,iframe')?.getBoundingClientRect();return r&&{x:r.x+r.width/2,y:r.y+r.height/2}});
 await p.mouse.move(box.x,box.y);await p.mouse.down();for(let k=1;k<=10;k++)await p.mouse.move(box.x-30*k,box.y);await p.mouse.up();await p.waitForTimeout(1500);}
console.log('click',await clickText(/^三维地球$/));await rec('globe follows the panned street map (east of Tokyo)',s=>s.globeVisible&&!s.streetVisible&&s.lon>before.lon+0.002&&Math.abs(s.lat-before.lat)<0.05&&s.h<20);
console.log('click',await clickText(/^重置视图$/));await p.waitForTimeout(2000);await rec('reset view',s=>Math.abs(s.h-h0)<h0*.15);
await p.evaluate(()=>document.getElementById('fullscreen')?.click());await rec('fullscreen on',s=>s.fs);
await p.evaluate(()=>document.getElementById('fullscreen')?.click());await rec('fullscreen off',s=>!s.fs);
console.log('click',await clickText(/^事件中心$/));await rec('event centre',s=>s.hash==='#event-center');
await p.goBack();await rec('Back -> globe',s=>s.hash==='#global-events'&&s.globeVisible);
await p.goForward();await rec('Forward -> event centre',s=>s.hash==='#event-center');
await p.goBack();await rec('Back again',s=>s.hash==='#global-events');
console.log('click',await clickText(/^地球系统$/));await rec('tab Earth systems',s=>s.hash&&s.hash!=='#global-events');
console.log('click',await clickText(/^街道地图$/));await rec('street on Earth systems',s=>s.streetVisible||s.badge==='街道地图');
await p.goBack();await rec('Back from street page -> global events globe',s=>s.hash==='#global-events'&&s.badge!=='街道地图'&&!s.streetVisible);
await p.goForward();await rec('Forward -> Earth systems (globe or street restored)',s=>s.hash!=='#global-events');
fs.writeFileSync(`${OUT}/nav.json`,JSON.stringify({when:new Date().toISOString(),kind:'headless simulation',cand:!!process.env.CAND,errors,steps},null,1));
console.log('fails',steps.filter(s=>s.ok===false).length,'errors',errors);await b.close();
