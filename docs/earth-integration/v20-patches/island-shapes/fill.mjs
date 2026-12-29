import fs from 'node:fs';
const P=JSON.parse(fs.readFileSync('picked.json','utf8'));const ids=P.acc.map(o=>o.pick.q).join('|');
const r=await fetch('https://www.wikidata.org/w/api.php?action=wbgetentities&props=sitelinks&sitefilter=zhwiki|eswiki|frwiki|jawiki|kowiki|enwiki&format=json&ids='+ids,{headers:{'User-Agent':'earth-data-check/1.0'}});const E=(await r.json()).entities;
const clean=s=>s&&s.replace(/\s*[（(][^)）]*[)）]\s*$/,'').trim();
for(const o of P.acc){const s=E[o.pick.q].sitelinks||{};const t=k=>s[k]&&clean(s[k].title);const l=o.labels;
 o.src={};const pick=(lab,site)=>{if(lab){return [clean(lab),'label']}const v=t(site);return v?[v,'title']:[null,null];};
 const zhs=l['zh-hans']||l['zh-cn']||l.zh||null,zht=l['zh-hant']||l['zh-tw']||l.zh||null;
 const f={en:pick(l.en,'enwiki'),zhs:pick(zhs,'zhwiki'),zht:pick(zht,'zhwiki'),es:pick(l.es,'eswiki'),fr:pick(l.fr,'frwiki'),ja:pick(l.ja,'jawiki'),ko:pick(l.ko,'kowiki')};
 o.names=Object.fromEntries(Object.entries(f).map(([k,v])=>[k,v[0]]));o.src=Object.fromEntries(Object.entries(f).map(([k,v])=>[k,v[1]]));}
fs.writeFileSync('picked.json',JSON.stringify(P,null,1));
for(const o of P.acc){const n=o.names;const ok=Object.values(n).every(Boolean)&&!/아일랜드|아일랜즈/.test(n.ko||'');console.log(ok?'OK  ':'DROP',o.pick.q,Object.entries(n).map(([k,v])=>(v||'-')+(o.src[k]==='title'?'*':'')).join(' / '))}
