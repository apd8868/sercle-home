// PANORAE-V23-FULL-INTEGRATION-001: bounded UI crawl of https://panorae.sercle.com (headless Chromium = simulated, not a
// real device). For every top tab / sub tab / science tab: click each visible control once, record page errors, console
// errors, dialogs opened and whether close/Escape returns, file choosers and downloads (cancelled, nothing uploaded).
// Optional: argv[3] = folder of earth-*.js to serve in place of production (candidate), env QIS = island-shapes.json.
// Usage: node crawl.mjs <out.json> [candidate-pages-folder]
import {chromium} from 'file:///C:/GitHub/earth-timeline-globe/node_modules/playwright/index.mjs';
import fs from 'fs';
const [,,OUT,CAND]=process.argv;const LANG=process.env.QLANG||'zh';const MAXC=+(process.env.MAXC||600);const T0=Date.now(),TMAX=+(process.env.TMAX||900)*1000;
const b=await chromium.launch({headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:1600,height:900},acceptDownloads:false});
await ctx.addInitScript(l=>{try{localStorage.setItem('panorae-ui-language',l);}catch(_){}},LANG);
if(CAND)await ctx.route(/\/earth-runtime\/assets\/js\/pages\/(earth-[a-z0-9-]+\.js)(\?.*)?$/,r=>{const m=r.request().url().match(/pages\/(earth-[a-z0-9-]+\.js)/);const f=CAND+'/'+m[1];return fs.existsSync(f)?r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(f)}):r.continue();});
if(process.env.QIS)await ctx.route(/island-shapes\.json(\?.*)?$/,r=>r.fulfill({status:200,contentType:'application/json',body:fs.readFileSync(process.env.QIS)}));
// never leave the site
await ctx.route(/^https?:\/\/(?!panorae\.sercle\.com)[^/]*sercle\.com\//,r=>r.request().resourceType()==='document'?r.abort():r.continue());
const p=await ctx.newPage();const errors=[],cerr=[],events=[];let step='load';
p.on('pageerror',e=>errors.push({step,msg:String(e.message||e).slice(0,300)}));
p.on('console',m=>{if(m.type()==='error')cerr.push({step,msg:m.text().slice(0,200)});});
p.on('filechooser',fc=>events.push({step,ev:'filechooser'}));p.on('download',d=>{events.push({step,ev:'download',name:d.suggestedFilename()});d.cancel().catch(()=>{});});
p.on('dialog',d=>{events.push({step,ev:'js-dialog',type:d.type(),msg:d.message().slice(0,120)});d.dismiss().catch(()=>{});});
p.on('popup',w=>{events.push({step,ev:'popup',url:w.url()});w.close().catch(()=>{});});
await p.goto('https://panorae.sercle.com/',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(8000);
const label=async h=>(await h.evaluate(e=>(e.getAttribute('aria-label')||e.textContent||e.id||e.name||e.className||'').trim().replace(/\s+/g,' ').slice(0,60)).catch(()=>'?'));
const visible=sel=>p.$$eval(sel,els=>els.filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&!e.closest('[hidden]')&&!e.disabled;}).map(e=>{if(!e.dataset.crawlId)e.dataset.crawlId=Math.random().toString(36).slice(2,9);return e.dataset.crawlId;}));
const frameOk=async()=>{const f=p.frames().find(f=>/earth-runtime/.test(f.url()));if(!f)return 'no-frame';try{return await f.evaluate(()=>{const c=document.querySelector('canvas');return c?(c.getContext('webgl2')||c.getContext('webgl')?'ok':'canvas-no-gl'):'no-canvas';});}catch(e){return 'eval-fail';}};
const dialogsOpen=()=>p.$$eval('dialog[open],[role=dialog]:not([hidden]),.modal:not([hidden])',d=>d.filter(x=>x.getBoundingClientRect().width>0).map(x=>(x.id||x.className||'dialog').slice(0,40)));
const log=[];let clicks=0;
async function clickAll(scope){const ids=await visible(scope+' button, '+scope+' [role=button], '+scope+' input[type=checkbox], '+scope+' input[type=radio], '+scope+' select, '+scope+' summary, '+scope+' a[href^="#"]');
 for(const id of ids){if(clicks>=MAXC||Date.now()-T0>TMAX)return;const h=await p.$('[data-crawl-id="'+id+'"]');if(!h)continue;const vis=await h.isVisible().catch(()=>false);if(!vis)continue;
  const lab=await label(h),tag=await h.evaluate(e=>e.tagName.toLowerCase()+(e.type?':'+e.type:''));step=scope+' :: '+lab;const e0=errors.length;
  if(/language/i.test(await h.evaluate(e=>e.id)))continue;
  try{if(tag==='select'){const n=await h.evaluate(e=>e.options.length);if(n>1){await h.selectOption({index:1});await p.waitForTimeout(700);await h.selectOption({index:0});}}else{await h.click({timeout:3000});}}catch(e){log.push({step,tag,res:'click-fail '+String(e.message).split('\n')[0].slice(0,80)});continue;}
  clicks++;await p.waitForTimeout(900);const dl=await dialogsOpen();let back=null;
  if(dl.length){const close=await p.$('dialog[open] [aria-label=Close], dialog[open] .close, dialog[open] button[id*=close], [role=dialog] [aria-label=Close]');if(close){await close.click().catch(()=>{});}else await p.keyboard.press('Escape');await p.waitForTimeout(600);back=(await dialogsOpen()).length===0?'closed':'STILL-OPEN';if(back!=='closed'){await p.keyboard.press('Escape');await p.waitForTimeout(400);}}
  log.push({step,tag,dialog:dl.join(',')||undefined,back:back||undefined,errs:errors.length-e0||undefined});}}
const fs0=await frameOk();
const tabs=await visible('#tabs a, #tabs button');const res={fetched:new Date().toISOString(),lang:LANG,candidate:!!CAND,frameAtLoad:fs0,tabs:[]};
for(const tid of tabs){const t=await p.$('[data-crawl-id="'+tid+'"]');if(!t)continue;const tl=await label(t);step='tab '+tl;await t.click().catch(()=>{});await p.waitForTimeout(3500);
 const sub=await visible('#subtabs a, #subtabs button, #science-tabs a, #science-tabs button');const entry={tab:tl,subs:[]};
 const subsToVisit=sub.length?sub:[null];
 for(const sid of subsToVisit){if(Date.now()-T0>TMAX)break;let sl='';if(sid){const s=await p.$('[data-crawl-id="'+sid+'"]');if(!s)continue;sl=await label(s);step='tab '+tl+' / '+sl;await s.click().catch(()=>{});await p.waitForTimeout(2500);}
  const c0=clicks,e0=errors.length;await clickAll('#left');await clickAll('#visual');await clickAll('#right');await clickAll('.timeline');await clickAll('#science-workspace');
  entry.subs.push({sub:sl,clicks:clicks-c0,errors:errors.length-e0,frame:await frameOk()});}
 res.tabs.push(entry);}
res.clicks=clicks;res.errors=errors;res.consoleErrors=cerr.slice(0,80);res.events=events;res.log=log;res.ms=Date.now()-T0;
const shot=OUT.replace(/\.json$/,'.jpg');await p.screenshot({path:shot,type:'jpeg',quality:70}).catch(()=>{});
fs.writeFileSync(OUT,JSON.stringify(res,null,1));console.log('clicks',clicks,'page errors',errors.length,'console errors',cerr.length,'events',events.length,'tabs',res.tabs.length,'ms',res.ms);await b.close();
