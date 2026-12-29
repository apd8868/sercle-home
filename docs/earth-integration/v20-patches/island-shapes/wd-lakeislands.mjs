// Lake islands (2026-12-29): name the island holes (sixth field) of lake-shapes.json from Wikidata.
// For each hole over 5 km2, query island items (P31/P279* Q23442) with a coordinate in the hole's box, then keep the
// items whose coordinate lies inside the hole. Labels en, zh-hans, zh-hant, zh, es, fr, ja, ko and sitelink count.
import fs from 'node:fs';
const L=JSON.parse(fs.readFileSync('C:/GitHub/worktrees/sercle-home-earth-web-002/assets/data/earth/lake-shapes.json','utf8')).features;
const A=r=>{let s=0;for(let i=0;i+3<r.length;i+=2)s+=(r[i]*r[i+3]-r[i+2]*r[i+1])*Math.cos(r[i+1]*Math.PI/180);return Math.abs(s/2)*12364};
const inr=(x,y,r)=>{let c=false;for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){const xi=r[i],yi=r[i+1],xj=r[j],yj=r[j+1];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;};
const out=[];const sleep=ms=>new Promise(r=>setTimeout(r,ms));
for(const f of L)for(const [hi,h] of (f[5]||[]).entries()){const a=A(h);if(a<5)continue;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<h.length;i+=2){x0=Math.min(x0,h[i]);x1=Math.max(x1,h[i]);y0=Math.min(y0,h[i+1]);y1=Math.max(y1,h[i+1]);}
 const q=`SELECT ?i ?c ?sl (SAMPLE(?en) AS ?en) WHERE { SERVICE wikibase:box { ?i wdt:P625 ?c. bd:serviceParam wikibase:cornerWest "Point(${x0} ${y0})"^^geo:wktLiteral. bd:serviceParam wikibase:cornerEast "Point(${x1} ${y1})"^^geo:wktLiteral. } ?i wdt:P31/wdt:P279* wd:Q23442. ?i wikibase:sitelinks ?sl. OPTIONAL{?i rdfs:label ?en FILTER(lang(?en)='en')} } GROUP BY ?i ?c ?sl`;
 let rows=[];for(let t=0;t<3;t++){try{const r=await fetch('https://query.wikidata.org/sparql?format=json&query='+encodeURIComponent(q),{headers:{'User-Agent':'earth-data-check/1.0','Accept':'application/sparql-results+json'}});if(r.ok){rows=(await r.json()).results.bindings;break;}console.error('http',r.status);}catch(e){console.error(e.message)}await sleep(3000);}
 const hits=rows.map(b=>{const m=b.c.value.match(/Point\(([-\d.]+) ([-\d.]+)\)/);return {q:b.i.value.split('/').pop(),lon:+m[1],lat:+m[2],sl:+b.sl.value,en:b.en&&b.en.value};}).filter(o=>inr(o.lon,o.lat,h)).sort((p,q)=>q.sl-p.sl);
 out.push({lake:f[0],hole:hi,km2:Math.round(a),hits:hits.slice(0,5)});console.log(f[0],hi,Math.round(a),hits.slice(0,3).map(o=>o.en+' '+o.q+' sl'+o.sl).join(' | '));await sleep(1200);}
fs.writeFileSync('wd-lakeislands.json',JSON.stringify({read:new Date().toISOString(),out},null,1));
