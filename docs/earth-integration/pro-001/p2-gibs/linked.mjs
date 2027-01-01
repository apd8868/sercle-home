import {open} from '../tools/cand-context.mjs';
const {b,p,errors}=await open();const out={};
for(const pg of ['global-events','living-earth','weather','oceans','geology','land-water','climate-cryosphere','research-lab','biosphere']){await p.goto('https://panorae.sercle.com/#'+pg,{waitUntil:'domcontentloaded'});await p.waitForTimeout(7000);
out[pg]=await p.evaluate(()=>[...document.querySelectorAll('label.layer.linked')].map(l=>l.querySelector('span')?.textContent.trim()));}
console.log(JSON.stringify(out));console.log(errors);await b.close();
