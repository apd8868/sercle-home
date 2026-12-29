// Cross-check (2026-12-29 07:52): the 38 river labels vs Wikidata (item found by enwiki title "<en> River", "<en>", "<en> river").
import fs from 'node:fs';
const RL=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).labels.filter(l=>l[0]==='river');
const g=async u=>{const r=await fetch(u,{headers:{'User-Agent':'earth-data-check/1.0'}});const t=await r.text();try{return JSON.parse(t);}catch(e){throw new Error('Wikidata: '+t.slice(0,80));}};
const L=['en',['zh-hans','zh-cn','zh'],['zh-hant','zh-tw','zh'],'es','fr','ja','ko'],W=['enwiki','zhwiki','zhwiki','eswiki','frwiki','jawiki','kowiki'];
const RIV=['Q4022','Q55659167','Q573344','Q1437299','Q47521','Q159675'];const hit={};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
for(const pat of [e=>e+' River',e=>e,e=>e+' river',e=>e+' (river)']){const todo=RL.filter(l=>!hit[l[4][0]]);if(!todo.length)break;
 const tt=todo.map(l=>pat(l[4][0]));const j=await g('https://www.wikidata.org/w/api.php?action=wbgetentities&sites=enwiki&props=claims|labels|aliases|sitelinks&languages=en|zh|zh-hans|zh-cn|zh-hant|zh-tw|es|fr|ja|ko&sitefilter=enwiki|zhwiki|eswiki|frwiki|jawiki|kowiki&format=json&titles='+encodeURIComponent(tt.join('|')));
 const ents=Object.values(j.entities||{}).filter(x=>x.id);const norm=(j.normalized||[]).reduce((m,x)=>(m[x.to]=x.from,m),{});
 for(const e of ents){const t=e.sitelinks?.enwiki?.title;const p31=(e.claims?.P31||[]).map(c=>c.mainsnak.datavalue?.value?.id);if(!t||!p31.some(q=>RIV.includes(q)))continue;
  const l=todo.find(l=>pat(l[4][0])===t||pat(l[4][0])===norm[t]);if(l)hit[l[4][0]]=e;}
 await sleep(1500);}
const out=RL.map(l=>{const h=hit[l[4][0]];const wd=h?L.map((ls,k)=>{const v=[].concat(ls).flatMap(x=>[h.labels?.[x]?.value,...(h.aliases?.[x]||[]).map(a=>a.value)]).filter(Boolean);const t=h.sitelinks?.[W[k]]?.title;if(t)v.push(t.replace(/\s*[（(][^)）]*[)）]$/,''));return [...new Set(v)];}):null;return {en:l[4][0],names:l[4],q:h?h.id:null,wd};});
fs.writeFileSync('river-check.json',JSON.stringify({read:new Date().toISOString(),source:'Wikidata via enwiki title lookup (P31 river or similar), labels, aliases, Wikipedia titles',out},null,1));
console.log('rivers',out.length,'with QID',out.filter(o=>o.q).length,'no QID:',out.filter(o=>!o.q).map(o=>o.en).join(', '));
