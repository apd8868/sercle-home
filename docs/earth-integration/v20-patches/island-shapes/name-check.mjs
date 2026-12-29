// Cross-check (2026-12-29 06:52): names of the Natural Earth island records vs Wikidata labels of their item.
import fs from 'node:fs';
const I=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).features.filter(f=>f[9]!=='lake'&&/^Q\d+$/.test(f[8]||''));
const ids=[...new Set(I.map(f=>f[8]))];const E={};
for(let i=0;i<ids.length;i+=50){const r=await fetch('https://www.wikidata.org/w/api.php?action=wbgetentities&props=labels|aliases|sitelinks&languages=en|zh|zh-hans|zh-cn|zh-hant|zh-tw|es|fr|ja|ko&sitefilter=enwiki|zhwiki|eswiki|frwiki|jawiki|kowiki&format=json&ids='+ids.slice(i,i+50).join('|'),{headers:{'User-Agent':'earth-data-check/1.0'}});Object.assign(E,(await r.json()).entities);}
const L=['en',['zh-hans','zh-cn','zh'],['zh-hant','zh-tw','zh'],'es','fr','ja','ko'],W=['enwiki','zhwiki','zhwiki','eswiki','frwiki','jawiki','kowiki'];
const norm=s=>(s||'').toLowerCase().replace(/[\s'’ʻ\-–.,()（）]/g,'').normalize('NFD').replace(/\p{M}/gu,'');
const out=[];let same=0,total=0;
for(const f of I){const e=E[f[8]];if(!e)continue;for(let k=0;k<7;k++){const ls=[].concat(L[k]);const labs=ls.flatMap(l=>[e.labels?.[l]?.value,...(e.aliases?.[l]||[]).map(a=>a.value)]).filter(Boolean);const t=e.sitelinks?.[W[k]]?.title?.replace(/\s*[（(][^)）]*[)）]$/,'');if(t)labs.push(t);
 total++;const n=f[7][k];if(!labs.length){out.push({en:f[0],q:f[8],lang:k,name:n,wd:null,why:'no Wikidata label'});continue;}
 if(labs.some(x=>norm(x)===norm(n)||norm(x).includes(norm(n))||norm(n).includes(norm(x))))same++;else out.push({en:f[0],q:f[8],lang:k,name:n,wd:labs.slice(0,3)});}}
fs.writeFileSync('name-check.json',JSON.stringify({read:new Date().toISOString(),source:'Wikidata labels, aliases and Wikipedia titles via wbgetentities',total,same,diff:out},null,1));
const LN=['en','zh-CN','zh-TW','es','fr','ja','ko'];console.log('names',total,'match',same,'differ',out.filter(o=>o.wd).length,'no label',out.filter(o=>!o.wd).length);
const by={};for(const o of out.filter(o=>o.wd))by[LN[o.lang]]=(by[LN[o.lang]]||0)+1;console.log(by);for(const o of out.filter(o=>o.wd).slice(0,40))console.log(LN[o.lang].padEnd(5),o.en.padEnd(22),'|',o.name,'| wd:',o.wd.join(' / '));
