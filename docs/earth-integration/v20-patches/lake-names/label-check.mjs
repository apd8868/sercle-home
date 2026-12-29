// Cross-check (2026-12-29 08:22; peaks/seas 09:22): range / land / canyon / peak / sea labels vs Wikidata. QIDs from Natural Earth 1:10m geography
// regions, elevation points or marine polygons (WIKIDATAID; argv 2; peaks within 1 deg, others 40 deg), matched by English name (NAME_EN or NAME, our "Lake"/case-free) and nearest feature.
import fs from 'node:fs';
const NE=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).features,NF=JSON.parse(fs.readFileSync(process.argv[3],'utf8')).labels,CL=process.argv[4].split(',');
const n=s=>(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
const ctr=f=>{if(f.geometry?.type==='Point')return f.geometry.coordinates;const b=f.bbox||[0,0,0,0];return [(b[0]+b[2])/2,(b[1]+b[3])/2];};
for(const f of NE){const q={};for(const k in f.properties)q[k.toUpperCase()]=f.properties[k];f.properties=q;}
const out=[];for(const l of NF.filter(l=>CL.includes(l[0]))){const en=l[4][0];const m=NE.filter(f=>[f.properties.NAME_EN,f.properties.NAME,f.properties.LABEL].some(x=>n(x)===n(en)));
 m.sort((a,b)=>{const [ax,ay]=ctr(a),[bx,by]=ctr(b);return Math.hypot(ax-l[1],ay-l[2])-Math.hypot(bx-l[1],by-l[2]);});const f=m[0]&&Math.hypot(ctr(m[0])[0]-l[1],ctr(m[0])[1]-l[2])<(l[0]==='peak'?1:40)?m[0]:null;
 out.push({cls:l[0],en,names:l[4],lon:l[1],lat:l[2],q:f&&/^Q\d+$/.test(f.properties.WIKIDATAID||'')?f.properties.WIKIDATAID:null});}
const g=async u=>{for(let t=0;t<3;t++){const r=await fetch(u,{headers:{'User-Agent':'earth-data-check/1.0'}});const s=await r.text();try{return JSON.parse(s);}catch(e){await new Promise(r=>setTimeout(r,20000));}}throw new Error('Wikidata refused');};
const ids=[...new Set(out.map(o=>o.q).filter(Boolean))];const E={};
for(let i=0;i<ids.length;i+=50){Object.assign(E,(await g('https://www.wikidata.org/w/api.php?action=wbgetentities&props=labels|aliases|sitelinks&languages=en|zh|zh-hans|zh-cn|zh-hant|zh-tw|es|fr|ja|ko&sitefilter=enwiki|zhwiki|eswiki|frwiki|jawiki|kowiki&format=json&ids='+ids.slice(i,i+50).join('|'))).entities);await new Promise(r=>setTimeout(r,1500));}
const L=['en',['zh-hans','zh-cn','zh'],['zh-hant','zh-tw','zh'],'es','fr','ja','ko'],W=['enwiki','zhwiki','zhwiki','eswiki','frwiki','jawiki','kowiki'];
for(const o of out){const e=o.q&&E[o.q];if(!e)continue;o.wd=L.map((ls,k)=>{const v=[].concat(ls).flatMap(x=>[e.labels?.[x]?.value,...(e.aliases?.[x]||[]).map(a=>a.value)]).filter(Boolean);const t=e.sitelinks?.[W[k]]?.title;if(t)v.push(t.replace(/\s*[（(][^)）]*[)）]$/,''));return [...new Set(v)];});}
fs.writeFileSync(process.argv[5],JSON.stringify({read:new Date().toISOString(),source:'Natural Earth 1:10m geography regions WIKIDATAID + Wikidata wbgetentities labels, aliases, Wikipedia titles',classes:CL,out},null,1));
console.log('labels',out.length,'with QID',out.filter(o=>o.q).length,'no QID',out.filter(o=>!o.q).map(o=>o.en).slice(0,30).join(', '));
