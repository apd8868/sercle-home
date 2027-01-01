// EARTH-PRO-001 P6.3: accessibility checks per page, headless Chromium (simulation). CAND=<cand> node a11y.mjs <out>
// - every visible control has an accessible name (aria-label / label / text / title)
// - <html lang> matches the UI language in both documents; language switch updates it
// - keyboard: Tab order reaches the main nav, the layer toolbar and the globe frame; each focused element shows a
//   visible focus indicator (outline or box-shadow); no keyboard trap over 80 Tab presses
// - text contrast (WCAG 2.x relative luminance) of visible text in panels against its effective background; report
//   the share below 4.5:1 (normal) / 3:1 (large) and the worst examples
// - images: <img> without alt
import {open} from '../tools/cand-context.mjs';import fs from 'fs';
const OUT=process.argv[2]||'out';fs.mkdirSync(OUT,{recursive:true});
const PAGES=['global-events','weather','oceans','research-lab','future-earth','space-weather'];
const {b,p,errors}=await open();const out=[];
const CHECK=()=>{const vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&!e.closest('[hidden]');};
 const name=e=>(e.getAttribute('aria-label')||(e.getAttribute('aria-labelledby')&&document.getElementById(e.getAttribute('aria-labelledby'))?.textContent)||e.labels?.[0]?.textContent||e.closest('label')?.textContent||e.textContent||e.title||e.alt||e.placeholder||'').trim();
 const ctl=[...document.querySelectorAll('button,input,select,textarea,a[href],[role=button],[role=tab],[role=slider]')].filter(vis);
 const unnamed=ctl.filter(e=>!name(e)).map(e=>e.outerHTML.slice(0,120));
 const imgs=[...document.querySelectorAll('img')].filter(vis).filter(i=>!i.hasAttribute('alt')).map(i=>i.src.slice(-60));
 const lum=c=>{const m=c.match(/[\d.]+/g);if(!m)return null;const [r,g,b]=m.slice(0,3).map(v=>{v/=255;return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4;});return {L:0.2126*r+0.7152*g+0.0722*b,a:m[3]==null?1:+m[3]};};
 const bgOf=e=>{for(let x=e;x;x=x.parentElement){const c=getComputedStyle(x).backgroundColor,l=lum(c);if(l&&l.a>0.5)return l.L;}return 0.02;};   // page background is near-black space
 let n=0,low=0;const worst=[];
 for(const e of document.querySelectorAll('p,span,small,strong,label,button,dt,dd,li,h1,h2,h3,td,th,a')){if(!vis(e)||![...e.childNodes].some(t=>t.nodeType===3&&t.textContent.trim()))continue;
  const s=getComputedStyle(e),f=lum(s.color);if(!f)continue;const B=bgOf(e),hi=Math.max(f.L,B),lo=Math.min(f.L,B),cr=(hi+0.05)/(lo+0.05),big=parseFloat(s.fontSize)>=24||(parseFloat(s.fontSize)>=18.66&&+s.fontWeight>=700);
  n++;if(cr<(big?3:4.5)){low++;if(worst.length<6)worst.push({t:e.textContent.trim().slice(0,30),cr:+cr.toFixed(2),color:s.color,size:s.fontSize});}}
 return {controls:ctl.length,unnamed,imgsNoAlt:imgs,lang:document.documentElement.lang,text:n,lowContrast:low,worst};};
for(const pg of PAGES){
 await p.goto('https://panorae.sercle.com/#'+pg,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(16000);
 const ef=p.frames().find(f=>f.url().includes('/earth-runtime/'));
 const shell=await p.evaluate(CHECK),earth=ef?await ef.evaluate(CHECK):null;
 // keyboard walk
 await p.evaluate(()=>document.activeElement?.blur());const stops=[];
 for(let i=0;i<80;i++){await p.keyboard.press('Tab');const s=await p.evaluate(()=>{let a=document.activeElement,fr='shell';if(a&&a.tagName==='IFRAME'){try{a=a.contentDocument.activeElement;fr='globe';}catch(_){}}
  if(!a||a===document.body)return null;const st=getComputedStyle(a);const ring=(st.outlineStyle!=='none'&&parseFloat(st.outlineWidth)>0)||st.boxShadow!=='none';
  return {fr,tag:a.tagName,id:a.id||'',name:(a.getAttribute('aria-label')||a.textContent||a.value||'').trim().slice(0,30),ring,group:(a.closest('#tabs,#left,#right,#modes,#workbench-bar,#time-modes')||{}).id||''};});stops.push(s);}
 const uniq=new Set(stops.filter(Boolean).map(s=>s.fr+s.tag+s.id+s.name));
 const kb={stops:stops.filter(Boolean).length,distinct:uniq.size,reachesNav:stops.some(s=>s&&s.group==='tabs'),reachesLeft:stops.some(s=>s&&s.group==='left'),reachesGlobe:stops.some(s=>s&&s.fr==='globe'),noRing:stops.filter(s=>s&&!s.ring).map(s=>s.tag+' '+s.name).slice(0,8),noRingCount:stops.filter(s=>s&&!s.ring).length,trap:uniq.size<5};
 const r={page:pg,shell,earth,keyboard:kb};out.push(r);
 console.log(pg,'| controls',shell.controls,'+',earth?.controls,'unnamed',shell.unnamed.length+(earth?.unnamed.length||0),'| lang',shell.lang,earth?.lang,'| low contrast',shell.lowContrast+'/'+shell.text,(earth?earth.lowContrast+'/'+earth.text:''),'| tab distinct',kb.distinct,'nav',kb.reachesNav,'left',kb.reachesLeft,'globe',kb.reachesGlobe,'noRing',kb.noRingCount);}
// language switch updates lang
const sel=await p.$('#language');let langSwitch=null;if(sel){const v=await sel.evaluate(e=>[...e.options].map(o=>o.value));await sel.selectOption(v.find(x=>x!=='zh')||v[0]);await p.waitForTimeout(3000);
 langSwitch={options:v,after:await p.evaluate(()=>document.documentElement.lang),earthAfter:await p.frames().find(f=>f.url().includes('/earth-runtime/'))?.evaluate(()=>document.documentElement.lang)};}
console.log('language switch',JSON.stringify(langSwitch));
fs.writeFileSync(`${OUT}/a11y.json`,JSON.stringify({when:new Date().toISOString(),kind:'headless simulation (automated checks; not a screen-reader test)',pages:out,langSwitch,errors},null,1));await b.close();
