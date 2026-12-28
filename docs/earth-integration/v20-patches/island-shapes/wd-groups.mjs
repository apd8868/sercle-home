// Wikidata labels (en, zh-hans, zh-hant, es, fr, ja, ko), P31 types and P625 for the Natural Earth island-group items.
import fs from 'fs';
const F=JSON.parse(fs.readFileSync('group-shapes.json','utf8')).features;const ids=[...new Set(F.map(f=>f[8]).filter(Boolean))];const W={};
for(let i=0;i<ids.length;i+=50){const u='https://www.wikidata.org/w/api.php?action=wbgetentities&ids='+ids.slice(i,i+50).join('|')+'&props=labels|claims&languages=en|zh-hans|zh-cn|zh-hant|zh-tw|zh|es|fr|ja|ko&format=json';const r=await (await fetch(u,{headers:{'User-Agent':'earth-data-check/1.0'}})).json();Object.assign(W,r.entities);}
const out={};for(const id of ids){const e=W[id];if(!e||e.missing!==undefined){out[id]=null;continue;}const L=k=>e.labels?.[k]?.value;
 const c=e.claims?.P625?.[0]?.mainsnak?.datavalue?.value;out[id]={labels:{en:L('en'),zhCN:L('zh-hans')||L('zh-cn'),zhTW:L('zh-hant')||L('zh-tw'),zh:L('zh'),es:L('es'),fr:L('fr'),ja:L('ja'),ko:L('ko')},p31:(e.claims?.P31||[]).map(x=>x.mainsnak?.datavalue?.value?.id).filter(Boolean),coord:c?[c.latitude,c.longitude]:null};}
fs.writeFileSync('wd-groups.json',JSON.stringify({read:new Date().toISOString(),items:out},null,1));console.log('items',ids.length,'got',Object.values(out).filter(Boolean).length);
