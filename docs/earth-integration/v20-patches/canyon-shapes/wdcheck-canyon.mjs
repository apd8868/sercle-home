import fs from 'fs';
const j=JSON.parse(fs.readFileSync('C:/Users/apd88/AppData/Local/Temp/claude/s/278031650886/scratchpad/ne10-regions/r.geojson','utf8')).features.filter(f=>f.properties.FEATURECLA!=='Range/mtn');const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const inRing=(x,y,r)=>{let c=false;for(let i=0,k=r.length-1;i<r.length;k=i++){const [xi,yi]=r[i],[xj,yj]=r[k];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;};const polys=g=>g.type==='Polygon'?[g.coordinates]:g.coordinates;
const km=(a,b,c,d)=>{const R=Math.PI/180;return 6371*Math.acos(Math.min(1,Math.sin(a*R)*Math.sin(c*R)+Math.cos(a*R)*Math.cos(c*R)*Math.cos((b-d)*R)));};
const L=JSON.parse(fs.readFileSync('C:/GitHub/worktrees/sercle-home-earth-web-002/assets/data/earth/natural-features.json','utf8')).labels.filter(l=>l[0]==='canyon');
const rows=L.map(l=>{const n=norm(l[4][0]);const hits=j.filter(f=>norm(f.properties.NAME_EN)===n||norm(f.properties.NAME)===n);const c=hits.filter(f=>polys(f.geometry).some(p=>inRing(l[1],l[2],p[0])));const f=c[0]||hits[0];return {l,f,wd:f.properties.WIKIDATAID};});
const ids=[...new Set(rows.map(r=>r.wd).filter(Boolean))];const W={};
for(let i=0;i<ids.length;i+=50){const u='https://www.wikidata.org/w/api.php?action=wbgetentities&ids='+ids.slice(i,i+50).join('|')+'&props=labels|descriptions|claims&languages=en&format=json';const r=await (await fetch(u,{headers:{'User-Agent':'earth-data-check/1.0'}})).json();Object.assign(W,r.entities);await new Promise(r=>setTimeout(r,500));}
const out=[];let nocoord=0;for(const {l,f,wd} of rows){const e=W[wd];const c=e?.claims?.P625?.[0]?.mainsnak?.datavalue?.value;if(!c){nocoord++;out.push({name:l[4][0],wd,status:'no coord'});continue;}
 const inside=polys(f.geometry).some(p=>inRing(c.longitude,c.latitude,p[0]));let d=Infinity;for(const p of polys(f.geometry))for(const [x,y] of p[0])d=Math.min(d,km(c.latitude,c.longitude,y,x));
 const st=inside?'inside':d<150?'near '+d.toFixed(0)+' km':'FAR '+d.toFixed(0)+' km';out.push({name:l[4][0],wd,en:e.labels?.en?.value,desc:e.descriptions?.en?.value,coord:[c.latitude,c.longitude],status:st});}
fs.writeFileSync('wdcheck-canyon.json',JSON.stringify({when:new Date().toISOString(),out},null,1));
console.log('checked',out.length,'no coord',nocoord,'inside',out.filter(o=>o.status==='inside').length,'near',out.filter(o=>/^near/.test(o.status)).length);for(const o of out.filter(o=>/^FAR/.test(o.status)))console.log(o.name,'|',o.wd,o.en,'|',o.desc,'|',o.coord.map(v=>v.toFixed(2)).join(','),'|',o.status);
