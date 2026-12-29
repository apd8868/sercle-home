// Cross-check (2026-12-29): ring area of the 5 lake islands (1:50m lake holes) vs Wikidata P2046 area.
import fs from 'node:fs';
const I=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).features.filter(f=>f[9]==='lake');
const R=6371.0088,rad=Math.PI/180;
const area=fl=>{let s=0;for(let i=0,j=fl.length-2;i<fl.length;j=i,i+=2)s+=(fl[i]-fl[j])*rad*(2+Math.sin(fl[j+1]*rad)+Math.sin(fl[i+1]*rad));return Math.abs(s*R*R/2);};
const ids=I.map(f=>f[8]).join('|');
const r=await fetch('https://www.wikidata.org/w/api.php?action=wbgetentities&props=claims&format=json&ids='+ids,{headers:{'User-Agent':'earth-data-check/1.0'}});const E=(await r.json()).entities;
const out=[];for(const f of I){const c=(E[f[8]].claims.P2046||[]).map(x=>x.mainsnak.datavalue&&x.mainsnak.datavalue.value).filter(Boolean);
 const v=c.map(x=>({amount:+x.amount,unit:x.unit.split('/').pop()}));const km2=v.find(x=>x.unit==='Q712226');const ha=v.find(x=>x.unit==='Q35852');
 const wd=km2?km2.amount:ha?ha.amount/100:null;const a=area(f[4][0]);out.push({en:f[0],q:f[8],vertices:f[4][0].length/2,ring_km2:+a.toFixed(1),wikidata_km2:wd,ratio:wd?+(a/wd).toFixed(2):null,units:v.map(x=>x.unit)});}
const res={read:new Date().toISOString(),source:'Wikidata P2046 (area) via wbgetentities; ring = island hole of Natural Earth 1:50m lake-shapes.json, spherical area',out};
fs.writeFileSync('area-check.json',JSON.stringify(res,null,1));console.table(out.map(({units,...x})=>x));
