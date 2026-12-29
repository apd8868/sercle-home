// Cross-check (2026-12-29 04:22): area of every Natural Earth island record (rings of field 4) vs Wikidata P2046.
import fs from 'node:fs';
const I=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).features.filter(f=>f[9]!=='lake'&&/^Q\d+$/.test(f[8]||''));
const R=6371.0088,rad=Math.PI/180;const ar=fl=>{let s=0;for(let i=0,j=fl.length-2;i<fl.length;j=i,i+=2)s+=(fl[i]-fl[j])*rad*(2+Math.sin(fl[j+1]*rad)+Math.sin(fl[i+1]*rad));return Math.abs(s*R*R/2);};
const E={};for(let i=0;i<I.length;i+=50){const ids=[...new Set(I.slice(i,i+50).map(f=>f[8]))].join('|');const r=await fetch('https://www.wikidata.org/w/api.php?action=wbgetentities&props=claims&format=json&ids='+ids,{headers:{'User-Agent':'earth-data-check/1.0'}});Object.assign(E,(await r.json()).entities);}
const out=[];for(const f of I){const e=E[f[8]];const v=((e&&e.claims&&e.claims.P2046)||[]).map(x=>x.mainsnak.datavalue&&x.mainsnak.datavalue.value).filter(Boolean).map(x=>({a:+x.amount,u:x.unit.split('/').pop()}));
 const k=v.find(x=>x.u==='Q712226'),h=v.find(x=>x.u==='Q35852'),m=v.find(x=>x.u==='Q232291');const wd=k?k.a:h?h.a/100:m?m.a*2.58999:null;
 const a=f[4].reduce((s,r)=>s+ar(r),0);out.push({en:f[0],q:f[8],ring_km2:+a.toFixed(1),wikidata_km2:wd,ratio:wd?+(a/wd).toFixed(2):null});}
fs.writeFileSync('area-check-all.json',JSON.stringify({read:new Date().toISOString(),source:'Wikidata P2046 via wbgetentities; rings = Natural Earth 1:10m Island regions in island-shapes.json, spherical area',out},null,1));
const w=out.filter(o=>o.ratio!==null);const bad=w.filter(o=>o.ratio<0.5||o.ratio>2);
console.log('records',I.length,'with area',w.length,'median ratio',w.map(o=>o.ratio).sort((a,b)=>a-b)[w.length>>1],'outside 0.5-2x',bad.length);console.table(bad.sort((a,b)=>b.ratio-a.ratio).slice(0,25));
