import {open} from './cand-context.mjs';
const {b,p,errors}=await open();
await p.goto('https://panorae.sercle.com/#future-earth',{waitUntil:'domcontentloaded'});await p.waitForTimeout(5000);
await p.evaluate(()=>[...document.querySelectorAll('#modes button')].find(x=>/科研|Research/.test(x.textContent))?.click());await p.waitForTimeout(1500);
const out=[];
for(const sc of ['SSP1-1.9','SSP2-4.5','SSP5-8.5']){
 const ok=await p.evaluate(sc=>{for(const s of document.querySelectorAll('#left-body select')){if([...s.options].some(o=>o.value===sc)){s.value=sc;s.dispatchEvent(new Event('change',{bubbles:true}));return true}}return false},sc);
 await p.waitForTimeout(600);const t=await p.evaluate(()=>{const h=[...document.querySelectorAll('#right-body section, #right-body div')].find(x=>/情景参考|Scenario reference/.test(x.textContent));return h?h.textContent.slice(0,400):null});
 out.push({sc,ok,text:t});console.log(sc,ok,t);}
console.log('errors',errors);await b.close();
