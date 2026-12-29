// Cross-check (2026-12-29 07:22): the 199 lake labels/outlines vs Wikidata. QIDs from Natural Earth 1:50m lakes
// (wikidataid; argv 2 = ne_50m_lakes.geojson), matched by the outline containing our label point (else nearest).
import fs from 'node:fs';
const NE=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).features,LS=JSON.parse(fs.readFileSync(process.argv[3],'utf8')).features,NF=JSON.parse(fs.readFileSync(process.argv[4],'utf8')).labels.filter(l=>l[0]==='lake');
const inr=(x,y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [xi,yi]=r[i],[xj,yj]=r[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;};
const polys=f=>f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
const R=6371.0088,rad=Math.PI/180;const ar=fl=>{let s=0;for(let i=0,j=fl.length-2;i<fl.length;j=i,i+=2)s+=(fl[i]-fl[j])*rad*(2+Math.sin(fl[j+1]*rad)+Math.sin(fl[i+1]*rad));return Math.abs(s*R*R/2);};
const out=[];
for(const l of NF){const [_,lon,lat]=l;let m=NE.filter(f=>polys(f).some(p=>inr(lon,lat,p[0])&&!p.slice(1).some(h=>inr(lon,lat,h))));
 if(!m.length){const d=f=>{let b=1e9;for(const p of polys(f))for(const [x,y] of p[0])b=Math.min(b,Math.hypot(x-lon,(y-lat)));return b;};m=[...NE].sort((a,b)=>d(a)-d(b)).slice(0,1).filter(f=>d(f)<0.5);}
 const f=m[0],sh=LS.find(s=>s[0]===l[4][0]&&Math.abs(s[1]-lon)<1e-6&&Math.abs(s[2]-lat)<1e-6);
 const a=sh?sh[4].reduce((s,r)=>s+ar(r),0)-(sh[5]||[]).reduce((s,h)=>s+ar(h),0):null;
 out.push({en:l[4][0],names:l[4],lon,lat,q:f?f.properties.wikidataid:null,ne:f?f.properties.name:null,shape_km2:a&&+a.toFixed(1)});}
const ids=[...new Set(out.map(o=>o.q).filter(Boolean))];const E={};
for(let i=0;i<ids.length;i+=50){const r=await fetch('https://www.wikidata.org/w/api.php?action=wbgetentities&props=labels|aliases|sitelinks|claims&languages=en|zh|zh-hans|zh-cn|zh-hant|zh-tw|es|fr|ja|ko&sitefilter=enwiki|zhwiki|eswiki|frwiki|jawiki|kowiki&format=json&ids='+ids.slice(i,i+50).join('|'),{headers:{'User-Agent':'earth-data-check/1.0'}});Object.assign(E,(await r.json()).entities);}
const U={Q712226:1,Q35852:0.01,Q232291:2.589988,Q25343:1e-6};
for(const o of out){const e=o.q&&E[o.q];if(!e)continue;const L=['en',['zh-hans','zh-cn','zh'],['zh-hant','zh-tw','zh'],'es','fr','ja','ko'],W=['enwiki','zhwiki','zhwiki','eswiki','frwiki','jawiki','kowiki'];
 o.wd=L.map((ls,k)=>{const v=[].concat(ls).flatMap(x=>[e.labels?.[x]?.value,...(e.aliases?.[x]||[]).map(a=>a.value)]).filter(Boolean);const t=e.sitelinks?.[W[k]]?.title;if(t)v.push(t.replace(/\s*[（(][^)）]*[)）]$/,''));return [...new Set(v)];});
 const ap=(e.claims?.P2046||[]).filter(x=>x.rank!=='deprecated').map(x=>x.mainsnak.datavalue?.value).filter(Boolean).map(v=>({amount:+v.amount,unit:v.unit.split('/').pop()}));o.wd_area=ap;const c=ap.find(v=>U[v.unit]);o.wd_km2=c?c.amount*U[c.unit]:null;o.ratio=o.wd_km2&&o.shape_km2?+(o.shape_km2/o.wd_km2).toFixed(2):null;}
fs.writeFileSync('lake-check.json',JSON.stringify({read:new Date().toISOString(),source:'Natural Earth 1:50m lakes wikidataid + Wikidata wbgetentities (labels, aliases, Wikipedia titles, P2046 with units)',out},null,1));
console.log('lakes',out.length,'with QID',out.filter(o=>o.q).length,'with area',out.filter(o=>o.ratio).length,'outside 0.5-2x',out.filter(o=>o.ratio&&(o.ratio<0.5||o.ratio>2)).length);
for(const o of out.filter(o=>o.ratio&&(o.ratio<0.5||o.ratio>2)))console.log(' ',o.en,o.q,o.shape_km2,'vs',o.wd_km2,o.ratio);
