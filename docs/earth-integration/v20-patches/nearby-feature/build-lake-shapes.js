// Outlines for the 199 lake labels in natural-features.json, for the location query (a click anywhere on a lake names
// it). Each label lies inside exactly one Natural Earth 1:50m lake polygon (public domain); its outer ring(s) are kept,
// Douglas-Peucker in degrees (argv[2], default 0.01 ~ 1 km), coordinates to 3 decimals. Same record layout as
// undersea-shapes.json: [name, label lon, label lat, 'a', [flat rings]].
const fs=require('fs');const TOL=+(process.argv[2]||0.01);
const NE=JSON.parse(fs.readFileSync(process.argv[3]||'C:/Users/apd88/AppData/Local/Temp/claude/s/278031650886/scratchpad/ne-dl/ne_50m_lakes.geojson','utf8')).features;
const L=JSON.parse(fs.readFileSync('C:/GitHub/worktrees/sercle-home-earth-web-002/assets/data/earth/natural-features.json','utf8')).labels.filter(x=>x[0]==='lake');
const inRing=(x,y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [xi,yi]=r[i],[xj,yj]=r[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;};
const polys=g=>g.type==='Polygon'?[g.coordinates]:g.coordinates;
function dp(pts,tol){if(pts.length<3)return pts;let md=0,mi=0;const a=pts[0],b=pts[pts.length-1];
 for(let i=1;i<pts.length-1;i++){const p=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy;let t=L?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);if(d>md){md=d;mi=i;}}
 if(md<=tol)return [a,b];return dp(pts.slice(0,mi+1),tol).slice(0,-1).concat(dp(pts.slice(mi),tol));}
const multi=[];let nh=0;const ringA=r=>{let a=0;for(let i=0,j=r.length-1;i<r.length;j=i++)a+=r[j][0]*r[i][1]-r[i][0]*r[j][1];return Math.abs(a/2);};const area=f=>polys(f.geometry).reduce((s,p)=>s+ringA(p[0]),0);
const r3=v=>Math.round(v*1000)/1000;let verts=0,lost=0;const feats=[];
for(const l of L){let hits=NE.filter(f=>polys(f.geometry).some(p=>inRing(l[1],l[2],p[0])));if(!hits.length)throw Error('label '+l[4][0]+' in no polygon');
 // Overlapping polygons (duplicate lake/reservoir outlines): all are kept.
 if(hits.length>1)multi.push(l[4][0]+': '+hits.map(f=>f.properties.name).join(' / '));
 const raw=hits.flatMap(f=>polys(f.geometry).map(p=>p[0]));let rings=raw.map(r=>{let q=dp(r,TOL);if(q.length<4)q=r;return q.map(([x,y])=>[r3(x),r3(y)]);});
 // Where simplification moved the label outside, that lake keeps its full outline.
 if(!rings.some(r=>inRing(l[1],l[2],r))){lost++;rings=raw.map(r=>r.map(([x,y])=>[r3(x),r3(y)]));if(!rings.some(r=>inRing(l[1],l[2],r)))throw Error('label outside even at full detail: '+l[4][0]);}// Islands (polygon holes) as a sixth field: a click on an island is not on the lake, and the island shore counts.
 const holes=hits.flatMap(f=>polys(f.geometry).flatMap(p=>p.slice(1))).map(r=>{let q=dp(r,TOL);if(q.length<4)q=r;return q.map(([x,y])=>[r3(x),r3(y)]);});nh+=holes.length;
 verts+=rings.reduce((s,r)=>s+r.length,0)+holes.reduce((s,r)=>s+r.length,0);feats.push(holes.length?[l[4][0],l[1],l[2],'a',rings.map(r=>r.flat()),holes.map(r=>r.flat())]:[l[4][0],l[1],l[2],'a',rings.map(r=>r.flat())]);}
const doc={source:'Natural Earth 1:50m lakes (public domain), naturalearthdata.com: outer outline of the lake polygon that contains each of the 199 lake labels in natural-features.json (where two overlap, both), full detail where simplification would put the label outside, with its islands (holes, sixth field), simplified (Douglas-Peucker '+TOL+' degrees), coordinates rounded to 0.001 degree. For the location query only; not drawn.',features:feats};
const s=JSON.stringify(doc);fs.writeFileSync('lake-shapes.json',s);console.log('overlaps',JSON.stringify(multi));console.log('lakes',feats.length,'islands',nh,'vertices',verts,'bytes',s.length,'kept at full detail',lost);
