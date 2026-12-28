// Outlines for the 727 shipped undersea labels, for the location query (so a click anywhere along a long trench or
// ridge finds it, not only near its label point). Same FEATURE_ID and same (largest) geometry as the label.
// Douglas-Peucker in degrees (tolerance argv[2], default 0.05 deg ~ 5 km), coordinates to 2 decimals.
const fs=require('fs');const TOL=+(process.argv[2]||0.05);
const sel=JSON.parse(fs.readFileSync('selected-all.json','utf8'));
const NF=JSON.parse(fs.readFileSync('C:/GitHub/worktrees/sercle-home-earth-web-002/assets/data/earth/natural-features.json','utf8'));
const U=NF.labels.filter(l=>l[0]==='undersea');
const key=(n,x,y)=>n+'|'+x.toFixed(3)+'|'+y.toFixed(3);
const want=new Map();for(const s of sel)want.set(key(s.name,s.lon,s.lat),s);
const ids=new Map();for(const l of U){const s=want.get(key(l[4][0],l[1],l[2]));if(!s)throw Error('no match '+l[4][0]);ids.set(s.id,{label:l,sel:s});}
const R=6371,rad=Math.PI/180;const hav=(a,b)=>{const dl=(b[1]-a[1])*rad,dn=(b[0]-a[0])*rad,x=Math.sin(dl/2)**2+Math.cos(a[1]*rad)*Math.cos(b[1]*rad)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(x));};
const len=c=>{let s=0;for(let i=1;i<c.length;i++)s+=hav(c[i-1],c[i]);return s;};
const area=r=>{let a=0;for(let i=0,j=r.length-1;i<r.length;j=i++)a+=r[j][0]*r[i][1]-r[i][0]*r[j][1];return Math.abs(a/2);};
const diag=pts=>{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const [x,y] of pts){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}return hav([x0,y0],[x1,y1]);};
function dp(pts,tol){if(pts.length<3)return pts;let md=0,mi=0;const [a,b]=[pts[0],pts[pts.length-1]];
 for(let i=1;i<pts.length-1;i++){const p=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy;let t=L?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);if(d>md){md=d;mi=i;}}
 if(md<=tol)return [a,b];return dp(pts.slice(0,mi+1),tol).slice(0,-1).concat(dp(pts.slice(mi),tol));}
const out=new Map();
for(const k of ['polygons','lines','points']){const j=JSON.parse(fs.readFileSync('raw-'+k+'.geojson','utf8'));
 for(const f of j.features){const id=f.properties.FEATURE_ID,g=f.geometry;if(!ids.has(id)||!g)continue;let size,shape;
  if(/LineString/.test(g.type)){const parts=g.type==='LineString'?[g.coordinates]:g.coordinates;size=parts.reduce((s,p)=>s+len(p),0);shape={t:'l',p:parts};}
  else if(/Polygon/.test(g.type)){const rings=g.type==='Polygon'?[g.coordinates[0]]:g.coordinates.map(p=>p[0]);size=diag(rings.flat());shape={t:'a',p:rings};}
  else {const pts=g.type==='Point'?[g.coordinates]:g.coordinates;size=diag(pts);shape={t:'m',p:[pts]};}
  const prev=out.get(id);if(prev&&prev.size>=size)continue;out.set(id,{size,shape});}}
const r2=v=>Math.round(v*100)/100;let verts=0;const feats=[];
for(const [id,{label}] of ids){const o=out.get(id);if(!o)throw Error('no geometry '+id);
 const parts=o.shape.p.map(p=>o.shape.t==='m'?p:dp(p,TOL)).map(p=>p.map(([x,y])=>[r2(x),r2(y)]));verts+=parts.reduce((s,p)=>s+p.length,0);
 feats.push([label[4][0],label[1],label[2],o.shape.t,parts.map(p=>p.flat())]);}
const doc={source:'IHO-IOC GEBCO Gazetteer of Undersea Feature Names (www.gebco.net, NOAA NCEI service, snapshot 2026-12-26): outlines of the 727 undersea features in natural-features.json, same geometry as their label; simplified (Douglas-Peucker '+TOL+' degrees), coordinates rounded to 0.01 degree. t: l line, a area outline, m points. For the location query only; not drawn.',features:feats};
const s=JSON.stringify(doc);fs.writeFileSync('undersea-shapes.json',s);console.log('features',feats.length,'vertices',verts,'bytes',s.length);
