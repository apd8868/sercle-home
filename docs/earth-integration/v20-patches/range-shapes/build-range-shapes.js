// Outlines for the 122 mountain-range labels in natural-features.json, for the location query (a click inside a range
// names it). Natural Earth 1:10m geography regions (public domain), FEATURECLA Range/mtn, matched by name (English or
// NAME, case and punctuation ignored); where several polygons share the name, those containing the label point, or all
// if none does. Outer rings, Douglas-Peucker in degrees (argv[2], default 0.02 ~ 2 km), 3 decimals.
// Record layout as lake-shapes.json: [name, label lon, label lat, 'a', [flat rings]].
const fs=require('fs');const TOL=+(process.argv[2]||0.02);
const NE=JSON.parse(fs.readFileSync(process.argv[3]||'C:/Users/apd88/AppData/Local/Temp/claude/s/278031650886/scratchpad/ne10-regions/r.geojson','utf8')).features.filter(f=>/^Range\/mtn$/.test(f.properties.FEATURECLA));
const L=JSON.parse(fs.readFileSync('C:/GitHub/worktrees/sercle-home-earth-web-002/assets/data/earth/natural-features.json','utf8')).labels.filter(x=>x[0]==='range');
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const inRing=(x,y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [xi,yi]=r[i],[xj,yj]=r[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;};
const polys=g=>g.type==='Polygon'?[g.coordinates]:g.coordinates;
function dp(pts,tol){if(pts.length<3)return pts;let md=0,mi=0;const a=pts[0],b=pts[pts.length-1];
 for(let i=1;i<pts.length-1;i++){const p=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy;let t=L?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);if(d>md){md=d;mi=i;}}
 if(md<=tol)return [a,b];return dp(pts.slice(0,mi+1),tol).slice(0,-1).concat(dp(pts.slice(mi),tol));}
// Pieces of one feature (same Wikidata item) that touch or overlap the piece containing the label are kept with it:
// Natural Earth splits some regions at +-180 degrees (Transantarctic, Queen Maud Mountains) or stores a small extra
// piece with the label (Canadian Shield). Same-item pieces far apart (Cordillera Occidental, Peru / Colombia) are not.
const bbx=f=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const p of polys(f.geometry))for(const [x,y] of p[0]){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y);}return [a,b,c,d];};
const touch=(f,g)=>{const A=bbx(f),B=bbx(g),e=0.1;const lat=A[2]<=B[3]+e&&B[2]<=A[3]+e;return lat&&((A[0]<=B[1]+e&&B[0]<=A[1]+e)||(A[1]>=180-e&&B[0]<=-180+e)||(B[1]>=180-e&&A[0]<=-180+e));};
const withPieces=(c,hits)=>{const out=[...c];for(const g of hits)if(!out.includes(g)&&c.some(f=>f.properties.WIKIDATAID&&f.properties.WIKIDATAID===g.properties.WIKIDATAID&&touch(f,g)))out.push(g);return out;};
// Left out (outline would name the wrong ground): Salt Range (polygon 72.6-75.3 E, 32.9-34.2 N, mostly east of the
// Jhelum; the range lies between the Indus and the Jhelum, about 71.5-73.7 E, 32.4-33 N: Khewra 32.65 N 73.01 E and
// Sakesar 32.53 N 71.94 E fall outside); Cordillera Blanca (Natural Earth attaches the label to its 'CORD. CENTRAL'
// polygons, -80..-71.5 E: the Cordillera Blanca is a part of the Cordillera Occidental near 9.5 S 77.5 W).
const EXCLUDE={'Salt Range':1,'Cordillera Blanca':1};
const r3=v=>Math.round(v*1000)/1000;let verts=0;const feats=[],multi=[],outside=[];
for(const l of L){if(EXCLUDE[l[4][0]])continue;const n=norm(l[4][0]);let hits=NE.filter(f=>norm(f.properties.NAME_EN)===n||norm(f.properties.NAME)===n);if(!hits.length)throw Error('no polygon '+l[4][0]);
 if(hits.length>1){const c=hits.filter(f=>polys(f.geometry).some(p=>inRing(l[1],l[2],p[0])));multi.push(l[4][0]+' x'+hits.length+(c.length?' -> '+c.length+' containing':' (none contains label: all)'));if(c.length)hits=withPieces(c,hits);}
 const rings=hits.flatMap(f=>polys(f.geometry).map(p=>p[0])).map(r=>{let q=dp(r,TOL);if(q.length<4)q=r;return q.map(([x,y])=>[r3(x),r3(y)]);});
 if(!rings.some(r=>inRing(l[1],l[2],r)))outside.push(l[4][0]);
 verts+=rings.reduce((s,r)=>s+r.length,0);feats.push([l[4][0],l[1],l[2],'a',rings.map(r=>r.flat())]);}
const doc={source:'Natural Earth 1:10m geography regions, class Range/mtn (public domain), naturalearthdata.com: outline of the polygon(s) with the name of each of the 122 mountain-range labels in natural-features.json (where several share the name, those containing the label and the touching pieces of the same Wikidata item, else all; Salt Range and Cordillera Blanca left out: their polygons do not cover the named range), simplified (Douglas-Peucker '+TOL+' degrees), coordinates rounded to 0.001 degree. Natural Earth range outlines are generalized cartographic areas, not surveyed boundaries. For the location query only; not drawn.',features:feats};
const s=JSON.stringify(doc);fs.writeFileSync('range-shapes.json',s);console.log('multi',JSON.stringify(multi));console.log('label outside its outline',outside.length,JSON.stringify(outside));console.log('ranges',feats.length,'vertices',verts,'bytes',s.length);
