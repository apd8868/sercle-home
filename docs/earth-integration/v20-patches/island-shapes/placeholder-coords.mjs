// Placeholder rings (ring 70-90 km2 and >2x Wikidata P2046): Wikidata P625 coordinate vs the ring.
import fs from 'node:fs';
const A=JSON.parse(fs.readFileSync('area-check-all.json','utf8'));const I=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).features;
const P=A.out.filter(o=>o.ratio>2&&o.ring_km2>=70&&o.ring_km2<=90);
const r=await fetch('https://www.wikidata.org/w/api.php?action=wbgetentities&props=claims&format=json&ids='+P.map(o=>o.q).join('|'),{headers:{'User-Agent':'earth-data-check/1.0'}});const E=(await r.json()).entities;
const inr=(x,y,fl)=>{let c=false;for(let i=0,j=fl.length-2;i<fl.length;j=i,i+=2){const xi=fl[i],yi=fl[i+1],xj=fl[j],yj=fl[j+1];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;};
const km=(a,b,c,d)=>{const R=Math.PI/180;return 6371*Math.acos(Math.min(1,Math.sin(b*R)*Math.sin(d*R)+Math.cos(b*R)*Math.cos(d*R)*Math.cos((a-c)*R)));};
const out=[];for(const o of P){const f=I.find(x=>x[8]===o.q&&x[0]===o.en);const c=(E[o.q].claims.P625||[])[0];const v=c&&c.mainsnak.datavalue.value;
 out.push({en:o.en,q:o.q,wd_km2:o.wikidata_km2,lon:v&&v.longitude,lat:v&&v.latitude,inRing:v?f[4].some(r=>inr(v.longitude,v.latitude,r)):null,kmToLabel:v?+km(v.longitude,v.latitude,f[1],f[2]).toFixed(1):null,verts:f[4][0].length/2});}
fs.writeFileSync('placeholder-coords.json',JSON.stringify({read:new Date().toISOString(),source:'Wikidata P625 + P2046 via wbgetentities',out},null,1));console.table(out);
