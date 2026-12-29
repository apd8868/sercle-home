import fs from 'node:fs';
const W=JSON.parse(fs.readFileSync('wd-lakeislands.json','utf8'));const acc=[],rej=[];
for(const o of W.out){const uniq=[...new Map(o.hits.map(h=>[h.q,h])).values()];const [a,b]=uniq;
 if(!a){rej.push([o.lake,o.hole,'no island item']);continue;}
 if(a.sl<5){rej.push([o.lake,o.hole,a.en+' sitelinks '+a.sl+' < 5']);continue;}
 if(b&&b.sl*3>a.sl){rej.push([o.lake,o.hole,a.en+' '+a.q+' not dominant ('+a.sl+' vs '+(b.en||'(no en label)')+' '+b.q+' '+b.sl+')']);continue;}
 if(/Township|County|Municipality|Peninsula|polder/i.test(a.en||'')){rej.push([o.lake,o.hole,a.en+' not an island name']);continue;}
 acc.push({...o,pick:a});}
const ids=acc.map(o=>o.pick.q).join('|');
const r=await fetch('https://www.wikidata.org/w/api.php?action=wbgetentities&props=labels&languages=en|zh-hans|zh-hant|zh-cn|zh-tw|zh|es|fr|ja|ko&format=json&ids='+ids,{headers:{'User-Agent':'earth-data-check/1.0'}});const E=(await r.json()).entities;
for(const o of acc){const l=E[o.pick.q].labels;o.labels=Object.fromEntries(Object.entries(l).map(([k,v])=>[k,v.value]));}
fs.writeFileSync('picked.json',JSON.stringify({read:new Date().toISOString(),acc,rej},null,1));
for(const o of acc)console.log(o.lake,o.hole,o.pick.q,['en','zh-hans','zh-hant','zh','es','fr','ja','ko'].map(k=>o.labels[k]||'-').join(' / '));
console.log('rejected',rej.length);rej.forEach(x=>console.log('  ',x.join(' | ')));
