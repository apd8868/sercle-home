// river-shapes.json: the Natural Earth 1:50m river centrelines (public domain) of the 38 labelled rivers, grouped by
// river with the same name table (tools/river-names.json) and filter (featurecla River, scalerank <= 5) as build-natural-features.py.
// Records [en name, label lon, label lat, 'l', [flat polylines lon,lat,...]]; 3 decimals as the drawn courses.
const fs=require('fs');const W='C:/GitHub/worktrees/sercle-home-earth-web-002/assets/data/earth/';
const NE=JSON.parse(fs.readFileSync('C:/Users/apd88/AppData/Local/Temp/claude/s/278031650886/scratchpad/ne-dl/ne_50m_rivers_lake_centerlines.geojson','utf8')).features;
const RN=JSON.parse(fs.readFileSync('../tools/river-names.json','utf8'));const alias={};for(const [k,v] of Object.entries(RN))for(const a of v.match)alias[a]=k;
const NAT=JSON.parse(fs.readFileSync(W+'natural-features.json','utf8'));const L=NAT.labels.filter(l=>l[0]==='river');
const by={};for(const f of NE){const p=f.properties;if(p.featurecla!=='River'||(p.scalerank??9)>5)continue;const k=alias[p.name];if(!k)continue;const g=f.geometry;
 for(const c of g.type==='LineString'?[g.coordinates]:g.coordinates){const q=[];for(const [x,y] of c){const a=Math.round(x*1000)/1000,b=Math.round(y*1000)/1000;if(q.length&&q[q.length-2]===a&&q[q.length-1]===b)continue;q.push(a,b);}if(q.length>=4)(by[k]=by[k]||[]).push(q);}}
const out=[];let v=0;const miss=[];for(const l of L){const k=Object.keys(RN).find(k=>RN[k].en===l[4][0]);if(!k||!by[k]){miss.push(l[4][0]);continue;}out.push([l[4][0],l[1],l[2],'l',by[k]]);v+=by[k].reduce((a,q)=>a+q.length/2,0);}
const doc={source:'Natural Earth 1:50m rivers and lake centrelines (public domain), naturalearthdata.com: the centrelines (featurecla River, scalerank <= 5) of the 38 labelled rivers, grouped by name as for the drawn courses (tools/river-names.json). A click within 5 km of a course names the river.',features:out};
fs.writeFileSync('river-shapes.json',JSON.stringify(doc));console.log('rivers',out.length,'vertices',v,'bytes',JSON.stringify(doc).length,'missing',miss);
