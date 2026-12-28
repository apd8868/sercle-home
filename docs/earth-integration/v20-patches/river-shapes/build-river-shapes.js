// river-shapes.json: the drawn Natural Earth 1:50m river courses (public domain; natural-features.json 'rivers', from
// ne_50m_rivers_lake_centerlines featurecla River, scalerank <= 5) of the 38 labelled rivers, grouped by name with
// tools/river-names.json, with these corrections after model review earth-048 (2026-12-28):
//  - Natural Earth stores the Paraguay River (from 14.32 S 55.08 W to the Corrientes confluence) as a part of 'Paraná':
//    that part is left out, and the Paraná label (which sat on it) moves to the middle of its longest remaining part.
//  - 'Lancang' runs on to 17.82 N: vertices south of 21.14 N (below the China-Laos-Myanmar tripoint) are the Mekong.
//  - 'Verkhniy Yenisey' (upper Yenisey, Krasnoyarsk) joins the Yenisey; the Rosetta and Damietta branches join the Nile.
//  - 'Dihang' (the Great Bend / Siang reach between the Yarlung and Brahmaputra lines): north of 29.0 N named Yarlung
//    Tsangpo, south of it Brahmaputra (approximate split along the river, not a boundary statement).
// Not in Natural Earth (left as is): St. Lawrence below Cornwall, Amazon/Yangtze/Columbia estuaries, Danube delta.
// Coordinates are the drawn ones (vertex for vertex). Records [en, label lon, label lat, 'l', [flat polylines]].
const fs=require('fs');const W='C:/GitHub/worktrees/sercle-home-earth-web-002/assets/data/earth/';
const NE=JSON.parse(fs.readFileSync('C:/Users/apd88/AppData/Local/Temp/claude/s/278031650886/scratchpad/ne-dl/ne_50m_rivers_lake_centerlines.geojson','utf8')).features;
const RN=JSON.parse(fs.readFileSync('../tools/river-names.json','utf8'));const alias={};for(const [k,v] of Object.entries(RN))for(const a of v.match)alias[a]=k;
Object.assign(alias,{'Verkhniy Yenisey':'yenisey','Rosetta Branch':'nile','Damietta Branch':'nile','Dihang':'dihang'});
const natFile=W+'natural-features.json';let natText=fs.readFileSync(natFile,'utf8');const NAT=JSON.parse(natText);const DR=NAT.rivers.map(([,c])=>c);
const drawnOf=c=>DR.find(d=>d.length===c.length&&d.every((p,i)=>Math.abs(p[0]-c[i][0])<=0.0011&&Math.abs(p[1]-c[i][1])<=0.0011));
const by={};const add=(k,run)=>{if(run.length>=2)(by[k]=by[k]||[]).push(run);};let notDrawn=0;
for(const f of NE){const p=f.properties;if(p.featurecla!=='River'||(p.scalerank??9)>5)continue;const k=alias[p.name];if(!k)continue;const g=f.geometry;
 for(const c0 of g.type==='LineString'?[g.coordinates]:g.coordinates){
  if(k==='parana'&&Math.abs(c0[0][0]+55.075)<0.01&&Math.abs(c0[0][1]+14.319)<0.01)continue;// Paraguay River part
  const c=c0.map(([x,y])=>[Math.round(x*1000)/1000,Math.round(y*1000)/1000]).filter((q,i,a)=>!i||q[0]!==a[i-1][0]||q[1]!==a[i-1][1]);if(c.length<2)continue;
  const d=drawnOf(c);if(!d){notDrawn++;continue;}
  const split=(lat,north,south)=>{let run=[],cur=null;for(const q of d){const s=q[1]>=lat?north:south;if(cur&&s!==cur){run.push(q);add(cur,run);run=[q];}else run.push(q);cur=s;}add(cur,run);};
  if(k==='lancang')split(21.14,'lancang','mekong');else if(k==='dihang')split(29.0,'yarlung','brahmaputra');else add(k,d);}}
// Paraná label: middle (by length) of its longest part
const len=r=>r.slice(1).reduce((a,q,i)=>a+Math.hypot(q[0]-r[i][0],q[1]-r[i][1]),0);
const lp=by.parana.reduce((a,r)=>len(r)>len(a)?r:a);let half=len(lp)/2,m=lp[lp.length-1];for(let i=1,acc=0;i<lp.length;i++){const s=Math.hypot(lp[i][0]-lp[i-1][0],lp[i][1]-lp[i-1][1]);if(acc+s>=half){const t=(half-acc)/s;m=[lp[i-1][0]+t*(lp[i][0]-lp[i-1][0]),lp[i-1][1]+t*(lp[i][1]-lp[i-1][1])];break;}acc+=s;}
m=m.map(v=>Math.round(v*1000)/1000);const old=NAT.labels.find(l=>l[0]==='river'&&l[4][0]==='Paraná');
if(old[1]!==m[0]||old[2]!==m[1]){const a='["river",'+old[1]+','+old[2]+',',b='["river",'+m[0]+','+m[1]+',';if(natText.split(a).length!==2)throw Error('label text');natText=natText.replace(a,b);
 const k='ウイラ高原\' (was \'lowland\'), fr \'plateau de Huíla\'.';if(natText.split(k).length!==2)throw Error('note anchor');
 natText=natText.replace(k,k+" Paraná label moved from 20.19 S 58.14 W (on the Paraguay River, which Natural Earth stores as part of the Paraná) to "+Math.abs(m[1])+" S "+Math.abs(m[0])+" W (review earth-048).");
 JSON.parse(natText);fs.writeFileSync(natFile,natText);console.log('Paraná label moved to',m);}
const NAT2=JSON.parse(natText);const out=[];let v=0;const miss=[];
for(const l of NAT2.labels.filter(l=>l[0]==='river')){const k=Object.keys(RN).find(k=>RN[k].en===l[4][0]);if(!k||!by[k]){miss.push(l[4][0]);continue;}out.push([l[4][0],l[1],l[2],'l',by[k].map(r=>r.flat())]);v+=by[k].reduce((a,r)=>a+r.length,0);}
const doc={source:'Natural Earth 1:50m rivers and lake centrelines (public domain), naturalearthdata.com: the drawn courses (featurecla River, scalerank <= 5) of the 38 labelled rivers, grouped by name (tools/river-names.json), with Verkhniy Yenisey, the Nile Rosetta and Damietta branches and the Dihang reach added, the Paraguay River part of Natural Earth Paraná left out, and Lancang south of 21.14 N named Mekong (review earth-048). A click within 5 km of a course names the river.',features:out};
fs.writeFileSync('river-shapes.json',JSON.stringify(doc));console.log('rivers',out.length,'vertices',v,'bytes',JSON.stringify(doc).length,'missing',miss,'notDrawn',notDrawn);
