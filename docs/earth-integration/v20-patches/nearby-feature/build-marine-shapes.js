// Outlines for the sea and ocean labels in natural-features.json, for the location query (a click on open water names
// the sea, gulf, bay or strait; oceans last). Natural Earth 1:50m marine polygons (public domain). A label takes the
// polygon that contains its point, unless that polygon is an ocean (for a sea label) or is claimed by another label
// with exactly its name; such labels get no outline. Douglas-Peucker in degrees (argv[2], default 0.05), 3 decimals.
// Record layout as undersea-shapes.json: [name, label lon, label lat, 'a', [flat rings], [flat holes]?].
const fs=require('fs');const TOL=+(process.argv[2]||0.05);
const M=JSON.parse(fs.readFileSync(process.argv[3]||'C:/Users/apd88/AppData/Local/Temp/claude/s/278031650886/scratchpad/ne-dl/ne_50m_geography_marine_polys.geojson','utf8')).features;
const L=JSON.parse(fs.readFileSync('C:/GitHub/worktrees/sercle-home-earth-web-002/assets/data/earth/natural-features.json','utf8')).labels.filter(x=>x[0]==='sea'||x[0]==='ocean');
const inRing=(x,y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [xi,yi]=r[i],[xj,yj]=r[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;};
const polys=g=>g.type==='Polygon'?[g.coordinates]:g.coordinates;
function dp(pts,tol){if(pts.length<3)return pts;let md=0,mi=0;const a=pts[0],b=pts[pts.length-1];
 for(let i=1;i<pts.length-1;i++){const p=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy;let t=L?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);if(d>md){md=d;mi=i;}}
 if(md<=tol)return [a,b];return dp(pts.slice(0,mi+1),tol).slice(0,-1).concat(dp(pts.slice(mi),tol));}
const r3=v=>Math.round(v*1000)/1000;const simp=r=>{let q=dp(r,TOL);if(q.length<4)q=r;return q.map(([x,y])=>[r3(x),r3(y)]);};
const names=new Set(L.map(l=>l[4][0]));const feats=[],skipped=[];let verts=0,full=0,nh=0;
for(const l of L){const hits=M.filter(f=>polys(f.geometry).some(p=>inRing(l[1],l[2],p[0])));
 // An ocean label takes every ocean polygon whose name contains it (North and South Pacific for 'Pacific Ocean').
 const own=l[0]==='ocean'?M.filter(f=>f.properties.featurecla==='ocean'&&f.properties.name.toUpperCase().includes(l[4][0].toUpperCase())):hits.filter(f=>f.properties.featurecla!=='ocean'&&!(f.properties.name!==l[4][0]&&names.has(f.properties.name)));
 if(l[0]==='ocean'?!own.length||!own.some(f=>hits.includes(f)):own.length!==1){skipped.push(l[4][0]+' ('+(hits.map(f=>f.properties.featurecla+':'+f.properties.name).join(' | ')||'no polygon')+')');continue;}
 const P=own.flatMap(f=>polys(f.geometry));let rings=P.map(p=>simp(p[0]));
 if(!rings.some(r=>inRing(l[1],l[2],r))){full++;rings=P.map(p=>p[0].map(([x,y])=>[r3(x),r3(y)]));}
 const holes=P.flatMap(p=>p.slice(1)).map(simp);nh+=holes.length;verts+=rings.reduce((s,r)=>s+r.length,0)+holes.reduce((s,r)=>s+r.length,0);
 const rec=[l[4][0],l[1],l[2],'a',rings.map(r=>r.flat())];if(holes.length)rec.push(holes.map(r=>r.flat()));rec.poly=own.map(f=>f.properties.featurecla+':'+f.properties.name).join('+');feats.push(rec);}
const doc={source:'Natural Earth 1:50m marine polygons (public domain), naturalearthdata.com: for each sea and ocean label in natural-features.json, the polygon that contains its point (not an ocean polygon for a sea label, nor a polygon named for another label); an ocean label takes every ocean polygon whose name contains it, with holes, simplified (Douglas-Peucker '+TOL+' degrees), coordinates rounded to 0.001 degree. For the location query only; not drawn.',features:feats};
const s=JSON.stringify(doc);fs.writeFileSync('marine-shapes.json',s);
fs.writeFileSync('build-log.json',JSON.stringify({skipped,pairs:feats.map(f=>f[0]+' <- '+f.poly)},null,1));
console.log('outlines',feats.length,'(sea',feats.filter(f=>L.find(l=>l[4][0]===f[0])[0]==='sea').length+') holes',nh,'vertices',verts,'bytes',s.length,'full detail',full);console.log('no outline:',skipped.join('; '));
