// EARTH-PRO-001 P6.2: cross-engine x emulated-device checks (headless, isolated, simulation; NOT real devices).
// Engines: Chromium, Firefox (Gecko), WebKit (the Safari engine; not Safari itself). Devices: Playwright descriptors.
// CAND=<cand> node devices.mjs <out>
import pw from 'file:///C:/GitHub/earth-timeline-globe/node_modules/playwright/index.js';
import fs from 'fs';import path from 'path';
const OUT=process.argv[2]||'out';fs.mkdirSync(OUT,{recursive:true});const CAND=process.env.CAND;
const TYPES={'.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.html':'text/html','.json':'application/json'};
const D=pw.devices;
const MATRIX=[['chromium','Desktop 1600x900',{viewport:{width:1600,height:900}}],['firefox','Desktop 1600x900',{viewport:{width:1600,height:900}}],['webkit','Desktop 1600x900',{viewport:{width:1600,height:900}}],
 ['webkit','iPhone 15',D['iPhone 15']],['webkit','iPad Pro 11',D['iPad Pro 11']],['chromium','Pixel 7',D['Pixel 7']],['chromium','Galaxy Tab S4',D['Galaxy Tab S4']],['firefox','Desktop 1280x720',{viewport:{width:1280,height:720}}]];
const res=[];
for(const [eng,label,dev] of MATRIX){const r={engine:eng,device:label,checks:{},errors:[],kind:'headless emulation'};const t0=Date.now();
 let b;try{b=await pw[eng].launch({headless:true});const opts={...dev};if(eng==='firefox')delete opts.isMobile;   // Firefox has no mobile emulation mode
  const ctx=await b.newContext(opts);await ctx.addInitScript(()=>{try{localStorage.setItem('panorae-ui-language','zh');}catch(_){}});
  await ctx.route(/^https:\/\/panorae\.sercle\.com\/.*/,q=>{const u=new URL(q.request().url());let p=decodeURIComponent(u.pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(CAND,p);
   if(fs.existsSync(f)&&fs.statSync(f).isFile())return q.fulfill({status:200,contentType:TYPES[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)});return q.continue();});
  const p=await ctx.newPage();p.on('pageerror',e=>r.errors.push(String(e.message).slice(0,160)));
  await p.goto('https://panorae.sercle.com/#weather',{waitUntil:'domcontentloaded',timeout:120000});await p.waitForTimeout(25000);
  const ef=()=>p.frames().find(f=>f.url().includes('/earth-runtime/'));
  r.checks.globe=await ef()?.evaluate(()=>{const c=document.querySelector('canvas');if(!c)return 'no canvas';const gl=c.getContext('webgl2')||c.getContext('webgl');return {w:c.width,h:c.height,cssW:c.clientWidth,cssH:c.clientHeight,dpr:devicePixelRatio,webgl:!!gl,viewer:!!window.EarthView}}).catch(e=>'ERR '+e.message);
  r.checks.frame=await p.evaluate(()=>{const f=[...document.querySelectorAll('iframe')].find(x=>x.src.includes('earth-runtime'));if(!f)return null;const b=f.getBoundingClientRect();return {x:Math.round(b.x),w:Math.round(b.width),h:Math.round(b.height),fits:b.x>=-1&&b.right<=innerWidth+1};});
  r.checks.layout=await p.evaluate(()=>({vw:innerWidth,vh:innerHeight,overflowX:document.documentElement.scrollWidth>innerWidth+1,leftVisible:!!document.querySelector('#left')&&getComputedStyle(document.querySelector('#left')).display!=='none',toggles:document.querySelectorAll('input[data-variable]').length,smallTargets:[...document.querySelectorAll('button,input[type=checkbox]')].filter(e=>{const x=e.getBoundingClientRect();return x.width>0&&(x.width<24||x.height<24)&&!e.closest('label');}).length}));
  // a toggle by tap (touch devices) or click
  const tog=await p.$('input[data-variable]');if(tog){const lab=await tog.evaluateHandle(e=>e.closest('label')||e);const dv=await tog.getAttribute('data-variable');const before=await tog.isChecked();
   if(dev.hasTouch)await lab.asElement().tap({timeout:5000,force:true}).catch(e=>r.errors.push('tap '+e.message.slice(0,80)));else await lab.asElement().click({timeout:5000,force:true});await p.waitForTimeout(2500);
   // the layer list re-renders after a toggle: read the state from the control with the same data-variable
   const after=await p.evaluate(v=>document.querySelector(`input[data-variable="${v}"]`)?.checked,dv);
   r.checks.toggle={input:dev.hasTouch?'tap':'click',variable:dv,before,after,changed:after!==before};}
  // keyboard: Tab reaches a control inside the toolbar and the focus is visible
  await p.keyboard.press('Tab');await p.keyboard.press('Tab');await p.keyboard.press('Tab');
  r.checks.keyboard=await p.evaluate(()=>{const a=document.activeElement;if(!a||a===document.body)return {focused:false};const s=getComputedStyle(a);return {focused:true,tag:a.tagName,name:(a.getAttribute('aria-label')||a.textContent||'').trim().slice(0,40),outline:s.outlineStyle!=='none'||s.boxShadow!=='none'};});
  // orientation: swap width/height
  if(dev.viewport){await p.setViewportSize({width:dev.viewport.height,height:dev.viewport.width});await p.waitForTimeout(3000);
   r.checks.rotated=await p.evaluate(()=>({vw:innerWidth,vh:innerHeight,overflowX:document.documentElement.scrollWidth>innerWidth+1}));
   r.checks.rotatedGlobe=await ef()?.evaluate(()=>{const c=document.querySelector('canvas');return c?{w:c.width,h:c.height}:null;}).catch(()=>null);}
  // fullscreen control present and responds (headless engines may refuse the request; recorded as such)
  r.checks.fullscreen=await p.evaluate(async()=>{const b=document.querySelector('#fullscreen');if(!b)return 'no control';b.click();await new Promise(z=>setTimeout(z,800));const on=!!document.fullscreenElement;if(on)await document.exitFullscreen().catch(()=>{});return on?'entered and exited':'request not granted by the headless engine (control present)';});
  // geolocation: permission not granted in this harness -> the app must not break
  r.checks.geolocation=await p.evaluate(()=>'geolocation' in navigator?'API present; permission not granted in the harness (real GPS untestable here)':'no API');
  await p.screenshot({path:`${OUT}/${eng}-${label.replace(/\W+/g,'_')}.jpg`,quality:70});
  await b.close();}
 catch(e){r.errors.push('FATAL '+String(e.message).slice(0,200));try{await b?.close();}catch(_){}}
 r.seconds=Math.round((Date.now()-t0)/1000);
 const c=r.checks;r.ok=!!(c.globe&&c.globe.webgl&&c.globe.viewer&&c.layout&&!c.layout.overflowX&&(!c.frame||c.frame.fits)&&c.toggle&&c.toggle.changed&&!(c.rotated&&c.rotated.overflowX)&&r.errors.length===0);
 res.push(r);console.log(r.ok?'ok  ':'FAIL',eng,label,JSON.stringify(c).slice(0,420),r.errors.slice(0,3));
 fs.writeFileSync(`${OUT}/devices.json`,JSON.stringify({when:new Date().toISOString(),kind:'headless emulation, not real devices; WebKit engine is not Safari',res},null,1));}
console.log('pass',res.filter(r=>r.ok).length,'/',res.length);
