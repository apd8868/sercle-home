// EARTH-PRO-001 P1.5 research-mode switching stress test (headless simulation).
// CAND=<panorae-candidate> LANGS=zh,en,ja node modes.mjs <out>
import {open} from '../tools/cand-context.mjs';import fs from 'fs';
const OUT=process.argv[2]||'out';fs.mkdirSync(OUT,{recursive:true});
const LANGS=(process.env.LANGS||'zh,en,ja').split(','),PAGES=['global-events','oceans','future-earth','space-weather','research-lab','living-earth'];
// pages that embed the interactive globe (earth-bridge pages); the others are reference pages without a frame
const GLOBE=new Set(['global-events','living-earth','weather','oceans','geology','land-water','climate-cryosphere','research-lab']);
const MODES=['explore','learn','research'],res=[];let fails=0,checks=0;
for(const lang of LANGS){
 const {b,p,errors}=await open({lang,gpu:false});
 await p.goto('https://panorae.sercle.com/#global-events',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(6000);
 const st=()=>p.evaluate(()=>{const act=[...document.querySelectorAll('#modes button')].findIndex(b=>b.classList.contains('active'));const tabs=[...document.querySelectorAll('#science-tabs > *')].filter(b=>!b.hidden).length;
  const fr=document.getElementById('planet-frame');return {frame:!!fr,frameReady:!!fr?.contentWindow?.EarthView,hash:location.hash,mode:document.body.dataset.mode,act,tabs,right:(document.getElementById('right-body')?.innerText||'').length,left:(document.getElementById('left-body')?.innerText||'').length}});
 const click=i=>p.evaluate(i=>document.querySelectorAll('#modes button')[i]?.click(),i);
 let seed=7;const rnd=n=>(seed=(seed*1103515245+12345)%2147483648)%n;
 for(let round=0;round<+(process.env.ROUNDS||60);round++){
  const pg=PAGES[rnd(PAGES.length)],m=rnd(3),fast=rnd(3)===0,viaTab=rnd(6)===0;
  const extra=rnd(4);
  if(extra===1){await p.evaluate(()=>{const v=[...document.querySelectorAll('#science-tabs > *')].filter(b=>!b.hidden);v[v.length-1]?.click()});await p.waitForTimeout(300);}
  if(extra===2){await p.evaluate(()=>[...document.querySelectorAll('button,a')].find(x=>/事件中心|Event center|イベントセンター/.test(x.textContent.trim())&&x.offsetParent)?.click());await p.waitForTimeout(300);}
  if(extra===3){const enter=await p.evaluate(()=>{const x=[...document.querySelectorAll('#right-body button,#right-body a')].find(x=>/进入科研模式|Enter research mode|研究モード/.test(x.textContent));if(x){x.click();return true}return false});await p.waitForTimeout(500);
   if(enter){const s=await st();const ok=s.mode==='research'&&s.act===2;checks++;if(!ok){fails++;console.log('FAIL enter-research button',lang,round,JSON.stringify(s));}res.push({lang,round,action:'enter-research',ok,...s});}}
  if(viaTab){await p.evaluate(()=>[...document.querySelectorAll('#tabs a')].find(a=>a.href.endsWith('#research-lab'))?.click());}
  else{await p.evaluate(h=>{if(location.hash!=='#'+h)location.hash=h},pg);if(!fast)await p.waitForTimeout(700);await click(m);if(fast){await click((m+1)%3);await click(m);}}
  await p.waitForTimeout(500);const s=await st();const want=viaTab?'research':MODES[m];
  const expTabs={explore:[1,2],learn:[1,3],research:[3,8]}[want];
  const ok=s.mode===want&&s.act===MODES.indexOf(want)&&s.tabs>=expTabs[0]&&s.tabs<=expTabs[1]&&s.right>20&&s.left>20&&(!GLOBE.has(viaTab?'research-lab':pg)||(s.frame&&s.frameReady));checks++;if(!ok)fails++;
  res.push({lang,round,page:viaTab?'tab:research-lab':pg,fast,want,ok,...s});if(!ok)console.log('FAIL',lang,round,viaTab?'tab':pg,fast?'fast':'',want,JSON.stringify(s));
 }
 console.log(lang,'errors',errors.length,errors.slice(0,3));res.push({lang,errors});await b.close();
}
fs.writeFileSync(`${OUT}/modes.json`,JSON.stringify({when:new Date().toISOString(),kind:'headless simulation (software GL)',cand:!!process.env.CAND,checks,fails,res},null,1));
console.log('checks',checks,'fails',fails);
