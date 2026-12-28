// Wikidata coordinate (P625) of each coast item vs its island-shapes.json outline: inside, or km to the outline.
import fs from 'fs';
const F=JSON.parse(fs.readFileSync('C:/GitHub/worktrees/sercle-home-earth-web-002/assets/data/earth/island-shapes.json','utf8')).features;
const inR=(x,y,r)=>{let c=false;const n=r.length/2;for(let i=0,k=n-1;i<n;k=i++){const xi=r[2*i],yi=r[2*i+1],xj=r[2*k],yj=r[2*k+1];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;};
const gc=(a,b,c,d)=>{const R=Math.PI/180,x=Math.sin((c-a)*R/2)**2+Math.cos(a*R)*Math.cos(c*R)*Math.sin((d-b)*R/2)**2;return 12742*Math.asin(Math.sqrt(x));};
const ids=F.map(f=>f[8]).filter(Boolean);const W={};
for(let i=0;i<ids.length;i+=50){const u='https://www.wikidata.org/w/api.php?action=wbgetentities&ids='+ids.slice(i,i+50).join('|')+'&props=claims|descriptions&languages=en&format=json';const r=await (await fetch(u,{headers:{'User-Agent':'earth-data-check/1.0'}})).json();Object.assign(W,r.entities);}
const out=F.map(f=>{const e=f[8]&&W[f[8]];const c=e&&e.claims&&e.claims.P625&&e.claims.P625[0].mainsnak.datavalue;if(!c)return {name:f[0],wd:f[8]||null,status:f[8]?'no coord':'no item'};
 const {latitude:la,longitude:lo}=c.value;if(f[4].some(r=>inR(lo,la,r)))return {name:f[0],wd:f[8],lat:la,lon:lo,status:'inside',desc:e.descriptions?.en?.value};
 let b=1e9;for(const r of f[4])for(let i=0;i+3<r.length;i+=2)for(let k=0;k<=10;k++)b=Math.min(b,gc(la,lo,r[i+1]+(r[i+3]-r[i+1])*k/10,r[i]+(r[i+2]-r[i])*k/10));
 return {name:f[0],wd:f[8],lat:la,lon:lo,status:(b<=10?'within 10 km ':b<=150?'near ':'FAR ')+b.toFixed(0)+' km',desc:e.descriptions?.en?.value};});
fs.writeFileSync('wdcheck-island.json',JSON.stringify({read:new Date().toISOString(),out},null,1));
const c={};for(const o of out){const k=o.status.split(' ')[0];c[k]=(c[k]||0)+1;}console.log(JSON.stringify(c));for(const o of out)if(!/inside|within/.test(o.status))console.log(o.name,o.wd,o.status,o.desc||'');
