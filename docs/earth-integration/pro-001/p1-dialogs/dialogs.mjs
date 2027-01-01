// EARTH-PRO-001 P1.6 dialog close / focus-return test (headless simulation, keyboard only).
// CAND=<panorae-candidate> node dialogs.mjs <out>
import {open} from '../tools/cand-context.mjs';import fs from 'fs';
const OUT=process.argv[2]||'out';fs.mkdirSync(OUT,{recursive:true});
const {b,p,errors}=await open({gpu:false});const res=[];
const PAGES=['global-events','oceans','future-earth','research-lab'];
for(const pg of PAGES)for(const mode of [0,1,2]){
 await p.goto('https://panorae.sercle.com/#'+pg,{waitUntil:'domcontentloaded'});await p.waitForTimeout(4000);
 await p.evaluate(i=>document.querySelectorAll('#modes button')[i]?.click(),mode);await p.waitForTimeout(600);
 const n=await p.evaluate(()=>{window.__trig=[...document.querySelectorAll('#workbench-bar button,#left-body button,#right-body button,#science-toolbar button')].filter(x=>x.offsetParent);return window.__trig.length});
 for(let i=0;i<n;i++){
  const t=await p.evaluate(i=>{const x=window.__trig[i];if(!x||!x.isConnected)return null;const box=x.closest('[id]')?.id;const txt=x.textContent.trim();x.focus();return {box,txt}},i);if(!t)continue;
  await p.keyboard.press('Enter');await p.waitForTimeout(350);
  const opened=await p.evaluate(()=>document.getElementById('dialog').open);
  if(!opened){await p.evaluate(()=>{});continue;}
  const title=await p.evaluate(()=>document.getElementById('dialog-title').textContent);
  await p.keyboard.press('Escape');await p.waitForTimeout(350);
  const after=await p.evaluate(()=>{const a=document.activeElement;return {open:document.getElementById('dialog').open,tag:a?.tagName,txt:(a?.textContent||'').trim(),box:a?.closest?.('[id]')?.id||''}});
  const ok=!after.open&&after.txt===t.txt&&after.box===t.box;res.push({pg,mode,trigger:t.txt,box:t.box,title,ok,after});
  console.log(ok?'ok  ':'FAIL',pg,mode,t.box,JSON.stringify(t.txt),'->',title,'| focus:',after.tag,JSON.stringify(after.txt.slice(0,30)),after.box);
  await p.evaluate(()=>{window.__trig=[...document.querySelectorAll('#workbench-bar button,#left-body button,#right-body button,#science-toolbar button')].filter(x=>x.offsetParent)});
 }
}
// nested: open A, then B from inside A; Escape returns to A, Escape again closes and returns focus to the opener
await p.goto('https://panorae.sercle.com/#global-events',{waitUntil:'domcontentloaded'});await p.waitForTimeout(4000);
const nested=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const op=[...document.querySelectorAll('#workbench-bar button,#right-body button')].find(x=>x.offsetParent);op.focus();
 const a=document.createElement('div');const inner=document.createElement('button');inner.textContent='open B';inner.onclick=()=>modal('Dialog B',document.createTextNode('B body'));a.append(inner);modal('Dialog A',a);await w(100);inner.focus();inner.click();await w(100);
 return {opener:op.textContent.trim(),title1:document.getElementById('dialog-title').textContent}});
await p.keyboard.press('Escape');await p.waitForTimeout(300);
const n2=await p.evaluate(()=>({open:document.getElementById('dialog').open,title:document.getElementById('dialog-title').textContent,focus:document.activeElement?.textContent}));
await p.keyboard.press('Escape');await p.waitForTimeout(300);
const n3=await p.evaluate(()=>({open:document.getElementById('dialog').open,focus:(document.activeElement?.textContent||'').trim()}));
const nestedOk=nested.title1==='Dialog B'&&n2.open&&n2.title==='Dialog A'&&!n3.open&&n3.focus===nested.opener;
console.log('nested',nestedOk?'ok':'FAIL',JSON.stringify({nested,n2,n3}));
const pass=res.filter(r=>r.ok).length;
fs.writeFileSync(`${OUT}/dialogs.json`,JSON.stringify({when:new Date().toISOString(),kind:'headless simulation (software GL), keyboard Enter/Escape',cand:!!process.env.CAND,dialogs:res.length,pass,nested:{ok:nestedOk,nested,n2,n3},errors,res},null,1));
console.log('dialogs',res.length,'pass',pass,'errors',errors);await b.close();
