// Wikidata P625 (coordinate) and P2046 (area, with unit) for every island record + lake-island pick (2026-12-29 earth-067).
import fs from 'node:fs';
const B=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).features,L=JSON.parse(fs.readFileSync('../lake-islands/picked.json','utf8')).acc.map(o=>o.pick.q);
const ids=[...new Set(B.map(f=>f[8]).filter(q=>/^Q\d+$/.test(q||'')).concat(L))];const E={};
for(let i=0;i<ids.length;i+=50){const r=await fetch('https://www.wikidata.org/w/api.php?action=wbgetentities&props=claims&format=json&ids='+ids.slice(i,i+50).join('|'),{headers:{'User-Agent':'earth-data-check/1.0'}});Object.assign(E,(await r.json()).entities);}
const U={Q712226:['km2',1],Q35852:['ha',0.01],Q232291:['mi2',2.589988],Q25343:['m2',1e-6],Q81292:['acre',0.00404686]};
const out={};for(const q of ids){const c=E[q]&&E[q].claims||{};const p=(c.P625||[]).map(x=>x.mainsnak.datavalue&&x.mainsnak.datavalue.value).filter(Boolean)[0];
 const a=(c.P2046||[]).filter(x=>x.rank!=='deprecated').map(x=>x.mainsnak.datavalue&&x.mainsnak.datavalue.value).filter(Boolean).map(v=>{const u=v.unit.split('/').pop();return {amount:+v.amount,unit:u,unit_name:U[u]?U[u][0]:'unknown',km2:U[u]?+v.amount*U[u][1]:null};});
 const pick=a.find(x=>x.km2!==null);out[q]={lon:p?p.longitude:null,lat:p?p.latitude:null,area_km2:pick?pick.km2:null,area_values:a};}
fs.writeFileSync('wd-facts.json',JSON.stringify({read:new Date().toISOString(),source:'Wikidata wbgetentities P625, P2046 (non-deprecated; units km2, ha, mi2, m2, acre converted; first convertible value used)',items:out},null,1));
const unk=Object.entries(out).filter(([q,o])=>o.area_values.some(v=>v.unit_name==='unknown'));console.log('items',ids.length,'no coord',Object.values(out).filter(o=>o.lon===null).length,'unknown units',unk.map(([q,o])=>q+':'+o.area_values.map(v=>v.unit).join('/')).join(' '));
