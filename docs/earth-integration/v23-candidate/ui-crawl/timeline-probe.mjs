// Targeted probe (local headless simulation): Through Time / Explore -> "Learn about this topic" -> re-query timeline
// buttons and click play, minus, plus. Distinguishes stale crawler handles from a real overlay or disabled control.
import {chromium} from 'file:///C:/GitHub/earth-timeline-globe/node_modules/playwright/index.mjs';
import fs from 'fs';
const LANG=process.env.QLANG||'zh';const b=await chromium.launch({headless:true});const ctx=await b.newContext({viewport:{width:1600,height:900}});
await ctx.addInitScript(l=>{try{localStorage.setItem('panorae-ui-language',l);}catch(_){}},LANG);
const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(String(e.message||e).slice(0,200)));
await p.goto('https://panorae.sercle.com/#earth-history',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(6000);
const out={lang:LANG,steps:[]};const log=(k,v)=>out.steps.push([k,v]);
const explore=(await p.$$('#modes button'))[0];await explore.click();await p.waitForTimeout(1500);log('mode',await p.evaluate(()=>document.body.dataset.mode));
const ctl=async tag=>{const r=await p.evaluate(()=>[...document.querySelectorAll('.timeline button')].map(b=>{const r=b.getBoundingClientRect();const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {t:b.textContent.trim(),vis:r.width>0&&r.height>0,disabled:b.disabled,coveredBy:top&&!b.contains(top)&&top!==b?(top.id||top.className||top.tagName).toString().slice(0,40):null};}));log(tag,r);return r;};
await ctl('timeline before');
// stale handles as the crawler held them
const stale=await p.$$('.timeline button');
const learn=await p.$('#right button:has-text("'+(LANG==='zh'?'学习这个主题':'Learn about this topic')+'")');log('learn button found',!!learn);
if(learn){await learn.click();await p.waitForTimeout(1500);}log('mode after',await p.evaluate(()=>document.body.dataset.mode));
log('stale handles still attached',await Promise.all(stale.map(h=>h.evaluate(e=>e.isConnected).catch(()=>'gone'))));
await ctl('timeline after (fresh)');
for(const t of ['▶','−','+']){const h=await p.$('.timeline button:text-is("'+t+'")');let res='not found';if(h){try{await h.click({timeout:3000});res='ok';}catch(e){res='fail '+String(e.message).split('\n')[0].slice(0,100);}}log('fresh click '+t,res);await p.waitForTimeout(500);}
out.errors=errors;fs.writeFileSync('runs/timeline-probe-'+LANG+'.json',JSON.stringify(out,null,1));console.log(JSON.stringify(out,null,0).slice(0,2500));await b.close();
