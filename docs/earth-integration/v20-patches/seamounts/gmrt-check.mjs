// NGU Undersjøiske fjell (Dolan et al. 2025) summit depths vs GMRT PointServer at 30 random peaks (seeded).
import fs from 'fs';
const P=JSON.parse(fs.readFileSync('C:/Users/apd88/AppData/Local/Temp/claude/s/278031650886/scratchpad/ngu/tops.json','utf8'));let s=11;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
const pick=[];const idx=new Set();while(pick.length<30){const i=Math.floor(rnd()*P.length);if(!idx.has(i)){idx.add(i);pick.push(P[i]);}}
const out=[];for(const p of pick){let g=null;for(let k=0;k<3&&g===null;k++){try{const r=await fetch('https://www.gmrt.org/services/PointServer?latitude='+p.lat+'&longitude='+p.lon+'&format=json',{headers:{'User-Agent':'earth-data-check/1.0'}});const j=await r.json();g=+j.elevation;}catch(e){await new Promise(r=>setTimeout(r,2000));}}
 out.push({id:p.Topp_ID,lat:p.lat,lon:p.lon,ngu:p.ToppDybde,gmrt:g,diff:g==null?null:Math.round(g-p.ToppDybde),quality:p.DataKvKl_t});}
const d=out.filter(o=>o.diff!=null).map(o=>o.diff).sort((a,b)=>a-b);const med=d[Math.floor(d.length/2)];
const byQ={};for(const o of out){(byQ[o.quality]=byQ[o.quality]||[]).push(o.diff);}
fs.writeFileSync('gmrt-check.json',JSON.stringify({fetched:new Date().toISOString(),median:med,min:d[0],max:d[d.length-1],byQuality:byQ,rows:out},null,1));
console.log('n',d.length,'median',med,'range',d[0],d[d.length-1]);for(const [q,v] of Object.entries(byQ))console.log(q,JSON.stringify(v));
