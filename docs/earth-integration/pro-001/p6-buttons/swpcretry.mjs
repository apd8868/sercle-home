// SWPC fetch retry: the first N requests to the Kp feed are dropped (connection reset); the status must still show
// the observed value (N=2) or 'unavailable' (N=3). Headless simulation. CAND=<cand> node swpcretry.mjs
import {open} from '../tools/cand-context.mjs';const res=[];
for(const N of [2,3]){const {b,ctx,p,errors}=await open();let hits=0;
 await ctx.route(/services\.swpc\.noaa\.gov\/products\/noaa-planetary-k-index\.json/,r=>{hits++;return hits<=N?r.abort('connectionreset'):r.continue();});
 await p.goto('https://panorae.sercle.com/#space-weather',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(16000);
 const f=p.frames().find(f=>f.url().includes('/earth-runtime/'));
 const on=await p.evaluate(()=>{const i=[...document.querySelectorAll('input[data-variable]')].find(i=>/Kp/.test(i.closest('label')?.textContent||''));if(!i)return null;if(!i.checked)i.click();return i.closest('label').textContent.trim().slice(0,40)+(i.checked?' [on]':'');});
 await p.waitForTimeout(16000);
 const st=await p.evaluate(()=>(document.querySelector('#planet-info .feed')?.textContent||'').split('\n').find(t=>/Kp/.test(t))||'');
 const ok=N===2?/Kp \d\.\d\d/.test(st):/unavailable|不可用|暂不可用/i.test(st)&&!/Kp \d\.\d\d \(/.test(st);
 res.push(ok);console.log(ok?'ok  ':'FAIL','drops',N,'requests',hits,'|',on,'|',st.slice(0,160),'| errors',errors.length);await b.close();}
console.log('pass',res.filter(Boolean).length,'/',res.length);
