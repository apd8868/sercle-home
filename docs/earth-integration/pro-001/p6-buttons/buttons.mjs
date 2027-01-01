// EARTH-PRO-001 P6.1: all-control sweep, every page, headless Chromium (simulation). CAND=<cand> node buttons.mjs <out> [page...]
// For each page: enumerate every interactive control in the shell and in the globe frame, record its state (visible,
// disabled, accessible name), then activate each visible enabled control once and record the actual effect
// (DOM change, dialog opened, download, navigation, page errors, failed requests). Toggles are activated twice
// (on, then off) so the next control starts from the page's default. External links are recorded, not followed.
import {open} from '../tools/cand-context.mjs';import fs from 'fs';
const OUT=process.argv[2]||'out';fs.mkdirSync(OUT,{recursive:true});
const PAGES=process.argv.slice(3).length?process.argv.slice(3):['global-events','living-earth','weather','oceans','geology','biosphere','climate-cryosphere','land-water','earth-history','future-earth','space-weather','research-lab'];
const {b,ctx,p,errors}=await open();const all=[];let reqFail=0;p.on('requestfailed',()=>reqFail++);
const frames=()=>[p.mainFrame(),p.frames().find(f=>f.url().includes('/earth-runtime/'))].filter(Boolean);
// enumerate controls in a frame; tag each with data-sweep-id so it can be found again
const ENUM=(fid)=>{const sel='button,input,select,textarea,a[href],[role=button],[role=tab],[role=switch],[role=slider],[tabindex]:not([tabindex="-1"])';
 const vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&!e.closest('[hidden]');};
 const name=e=>(e.getAttribute('aria-label')||e.labels?.[0]?.textContent||e.closest('label')?.textContent||e.textContent||e.title||e.value||e.placeholder||'').trim().replace(/\s+/g,' ').slice(0,90);
 const seen={};return [...document.querySelectorAll(sel)].map((e,i)=>{const base=fid+'|'+e.tagName+'|'+(e.type||'')+'|'+name(e);seen[base]=(seen[base]||0)+1;const id=base+'|'+seen[base];e.dataset.sweepId=id;
  return {id,tag:e.tagName.toLowerCase(),type:e.type||e.getAttribute('role')||'',name:name(e),visible:vis(e),disabled:!!e.disabled||e.getAttribute('aria-disabled')==='true',
   href:e.tagName==='A'?e.getAttribute('href'):null,checked:e.type==='checkbox'?e.checked:null,group:(e.closest('[id]')||{}).id||'',hasName:!!name(e)};});};
const snap=()=>p.evaluate(()=>{const url=location.href;const f=[...document.querySelectorAll('iframe')].find(x=>x.src.includes('earth-runtime'));const H=t=>{let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return h;};let d=0;try{d=H(f.contentDocument.body.innerText+'|'+f.contentDocument.body.innerHTML.length);}catch(_){}
 return {url,shell:H(document.body.innerText+'|'+document.body.innerHTML.length),earth:d,hash:location.hash,dialogs:document.querySelectorAll('dialog[open],[role=dialog]:not([hidden])').length+(f?f.contentDocument.querySelectorAll('dialog[open],[role=dialog]:not([hidden]),.prem-panel').length:0)};});
const fresh=async(pg,wait=14000)=>{await p.goto('https://panorae.sercle.com/#'+pg,{waitUntil:'domcontentloaded',timeout:90000});await p.evaluate(()=>{try{localStorage.removeItem('sercle-earth-plan-v3');}catch(_){}});await p.reload({waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(wait);};   // the shell saves the workbench (layers, tab, mode) in localStorage: clear it in this test profile so each start is the default
const enumAll=async()=>{const out=[];for(const [fi,f] of frames().entries())out.push(...(await f.evaluate(ENUM,fi?'E':'S').catch(()=>[])));return out;};
const isLang=c=>/语言|Language/.test(c.name);
// activate one control and record its effect; for a checkbox that turns something on, also activate every control
// that appeared because of it (dynamic/conditional controls: tool buttons, export, save, nested dialogs) before
// turning it back off
async function activate(pg,c,parent,depth){const rec={page:pg,...c,parent:parent||null,effect:null,errors:0};
 if(!c.visible||c.disabled){rec.effect=c.disabled?'disabled (not activated)':'not visible on this page state';all.push(rec);return rec;}
 if(c.href&&/^https?:/.test(c.href)&&!/panorae\.sercle\.com/.test(c.href)){rec.effect='external link (recorded, not followed): '+c.href;all.push(rec);return rec;}
 const before=await enumAll();
 const f=frames()[c.id[0]==='E'?1:0];if(!f){rec.effect='frame gone';all.push(rec);return rec;}
 const e0=errors.length,r0=reqFail,s0=await snap();let dl=null;const dlw=p.waitForEvent('download',{timeout:2500}).then(d=>dl=d.suggestedFilename()).catch(()=>null);
 try{const h=await f.$(`[data-sweep-id="${c.id}"]`);if(!h){rec.effect='not present after re-render (conditional control)';all.push(rec);return rec;}
  if(c.tag==='select'){const v=await h.evaluate(e=>{const o=[...e.options].find(o=>!o.selected&&!o.disabled);if(!o)return null;const old=e.value;e.value=o.value;e.dispatchEvent(new Event('change',{bubbles:true}));return [old,o.value];});await p.waitForTimeout(900);rec.effect=v?'select '+v[0]+' -> '+v[1]:'select with one option';
   if(v)await h.evaluate((e,o)=>{e.value=o;e.dispatchEvent(new Event('change',{bubbles:true}));},v[0]);}
  else if(c.type==='range'){const v=await h.evaluate(e=>{const o=e.value,n=String(Math.min(+e.max||100,(+o)+(+e.step||1)*3));e.value=n;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return [o,n];});await p.waitForTimeout(900);rec.effect='slider '+v[0]+' -> '+v[1];
   await h.evaluate((e,o)=>{e.value=o;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));},v[0]);}
  else if(c.type==='date'){const o=await h.inputValue();await h.fill('2026-12-01');await p.waitForTimeout(900);rec.effect='date set to 2026-12-01';await h.fill(o).catch(()=>{});}
  else if(['text','search','number','textarea'].includes(c.type)||c.tag==='textarea'){await h.fill('1');await h.press('Enter').catch(()=>{});await p.waitForTimeout(900);rec.effect='typed "1" + Enter';await h.fill('').catch(()=>{});}
  else{await h.click({timeout:4000,force:true});await p.waitForTimeout(c.type==='checkbox'?3000:1200);}
  const s1=await snap();await dlw;const nav=p.url()!==s0.url||s1.hash!==s0.hash;
  rec.effect=rec.effect||[dl?'download '+dl:null,nav?'navigated to '+p.url().replace('https://panorae.sercle.com',''):null,s1.dialogs>s0.dialogs?'opened panel/dialog':s1.dialogs<s0.dialogs?'closed panel/dialog':null,
   s1.shell!==s0.shell||s1.earth!==s0.earth?'DOM changed':null].filter(Boolean).join(', ')||'no visible DOM change';
  // dynamic children: controls that appeared because of this one (one level deep; toggles inside are only recorded)
  if(!nav&&depth===0&&(c.type==='checkbox'||s1.dialogs>s0.dialogs)){const known=new Set(before.map(x=>x.id));const kids=(await enumAll()).filter(x=>!known.has(x.id)&&x.visible);rec.children=kids.length;
   for(const k of kids){if(k.type==='checkbox'||isLang(k)){all.push({page:pg,...k,parent:c.name,effect:'dynamic toggle (recorded, not activated)',errors:0});continue;}
    // a sibling may have closed the dialog: reopen the parent before the next child
    if(c.type!=='checkbox'){await enumAll();const fk=frames()[k.id[0]==='E'?1:0],hk=fk&&await fk.$(`[data-sweep-id="${k.id}"]`);if(!hk||!await hk.isVisible().catch(()=>false)){const hp=await f.$(`[data-sweep-id="${c.id}"]`);if(hp){await hp.click({timeout:4000,force:true}).catch(()=>{});await p.waitForTimeout(1200);}await enumAll();k.note='parent reopened';}}
    await activate(pg,k,c.name,1);}
   }
  // restore: toggles back off; navigation back to the page; Escape closes dialogs; collapsed side panels reopened
  if(c.type==='checkbox'){await enumAll();const h2=await f.$(`[data-sweep-id="${c.id}"]`);if(h2&&await h2.isVisible().catch(()=>false)&&await h2.isChecked().catch(()=>false)!==c.checked){await h2.click({timeout:3000,force:true}).catch(()=>{});await p.waitForTimeout(1200);}}
  if(nav){await fresh(pg,12000);}
  else if(s1.dialogs>s0.dialogs&&depth===0){await p.keyboard.press('Escape');await p.waitForTimeout(400);}
  await p.evaluate(()=>{for(const id of ['show-left','show-right']){const b=document.getElementById(id);if(b&&b.offsetParent&&getComputedStyle(b).visibility!=='hidden')b.click();}});await p.waitForTimeout(300);
 }catch(err){rec.effect='ERROR '+String(err.message).split('\n')[0].slice(0,140);}
 rec.errors=errors.length-e0;rec.reqFail=reqFail-r0;all.push(rec);return rec;}
for(const pg of PAGES){
 await fresh(pg,16000);
 const list=await enumAll();list.sort((a,b)=>(isLang(a)?1:0)-(isLang(b)?1:0));
 const retry=[];
 const base=list.filter(x=>x.visible).length;
 for(const c of list){await enumAll();const r=await activate(pg,c,null,0);if(/^not present after re-render/.test(r.effect))retry.push(c);
  // a control that switched the page into another view (same URL): reload so the next control starts from the default
  const now=(await enumAll()).filter(x=>x.visible).length;if(now<base*0.8){r.effect+=' · switched view ('+now+' of '+base+' controls visible), page reloaded';await fresh(pg);}}
 // conditional controls that vanished after earlier actions changed the page state: retry each on a fresh page
 for(const c of retry){await fresh(pg);await enumAll();
  const i=all.findIndex(r=>r.page===pg&&r.id===c.id&&/^not present/.test(r.effect));if(i>=0)all.splice(i,1);const r=await activate(pg,c,null,0);r.retried='fresh page';}
 const mine=all.filter(r=>r.page===pg);console.log(pg,'controls',mine.length,'activated',mine.filter(r=>r.effect&&!/^(not visible|disabled|external|dynamic toggle|not present)/.test(r.effect)).length,'dynamic',mine.filter(r=>r.parent).length,'errors',mine.reduce((a,r)=>a+(r.errors||0),0),'exceptions',mine.filter(r=>/^ERROR/.test(r.effect||'')).length,'noName',mine.filter(r=>r.visible&&!r.hasName).length);
 fs.writeFileSync(`${OUT}/buttons.json`,JSON.stringify({when:new Date().toISOString(),kind:'headless simulation',controls:all,errors},null,1));}
console.log('total',all.length,'page errors',errors.length,'ERROR effects',all.filter(r=>/^ERROR/.test(r.effect||'')).length);
await b.close();
