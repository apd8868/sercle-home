// Outlines for the 7 canyon and valley labels (class canyon) in natural-features.json: Natural Earth 1:10m geography regions
// of class Valley or Gorge (public domain), matched by name.
// Where several share the name, those containing the label and touching pieces of the same Wikidata item.
// containing the label. Outer rings, Douglas-Peucker in degrees (argv[2], default 0.02), 3 decimals.
// Record: [name, label lon, label lat, 'a', [flat rings], [] (no holes), region type].
const fs=require('fs');const TOL=+(process.argv[2]||0.005);
const NE=JSON.parse(fs.readFileSync(process.argv[3]||'C:/Users/apd88/AppData/Local/Temp/claude/s/278031650886/scratchpad/ne10-regions/r.geojson','utf8')).features.filter(f=>f.properties.FEATURECLA!=='Range/mtn');
const L=JSON.parse(fs.readFileSync('C:/GitHub/worktrees/sercle-home-earth-web-002/assets/data/earth/natural-features.json','utf8')).labels.filter(x=>x[0]==='canyon');
const TYPE={'Valley':'Valley','Gorge':'Gorge'};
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
// Labels whose corrected English name differs from the Natural Earth polygon names.
const ALIAS={'Stanovoy Highlands':'STANOVOY UPLAND'};
const r3=v=>Math.round(v*1000)/1000;let verts=0,full=0;const feats=[],multi=[],types={};
// Left out after review earth-052: the Yarlung Tsangpo Grand Canyon polygon reaches 27.77 N, about 170 km south of the
// Great Bend into Arunachal Pradesh (Along); the label keeps its 40 km label-point radius.
const EXCLUDE={'Yarlung Tsangpo Grand Canyon':'polygon reaches 27.77 N, about 170 km south of the canyon'};
for(const l of L){if(EXCLUDE[l[4][0]])continue;const n=norm(l[4][0]);const al=norm(ALIAS[l[4][0]]||'');let hits=NE.filter(f=>norm(f.properties.NAME_EN)===n||norm(f.properties.NAME)===n||(al&&norm(f.properties.NAME)===al));if(!hits.length)throw Error('no polygon '+l[4][0]);
 const c=hits.filter(f=>polys(f.geometry).some(p=>inRing(l[1],l[2],p[0])));if(!c.length)throw Error('label outside '+l[4][0]);const keep=withPieces(c,hits);if(hits.length>1)multi.push(l[4][0]+' x'+hits.length+' -> '+keep.length);hits=keep;
 const ty=[...new Set(hits.map(f=>TYPE[f.properties.FEATURECLA]))];if(ty.length!==1||!ty[0])throw Error('type '+l[4][0]+' '+hits.map(f=>f.properties.FEATURECLA));
 const raw=hits.flatMap(f=>polys(f.geometry).map(p=>p[0]));let rings=raw.map(r=>{let q=dp(r,TOL);if(q.length<4)q=r;return q.map(([x,y])=>[r3(x),r3(y)]);});
 if(!rings.some(r=>inRing(l[1],l[2],r))){full++;rings=raw.map(r=>r.map(([x,y])=>[r3(x),r3(y)]));}
 types[ty[0]]=(types[ty[0]]||0)+1;verts+=rings.reduce((s,r)=>s+r.length,0);feats.push([l[4][0],l[1],l[2],'a',rings.map(r=>r.flat()),[],ty[0]]);}
const doc={source:'Natural Earth 1:10m geography regions (public domain), naturalearthdata.com: outlines (Douglas-Peucker 0.005 deg) of the Valley and Gorge polygons named as 6 of the 7 canyon and valley labels (Yarlung Tsangpo Grand Canyon left out: its polygon reaches 170 km south of the canyon) in natural-features.json, with the region class (seventh field). A click inside or within 5 km of an outline names the feature (tier 0.99, below near peaks, lakes and rivers).',features:feats};
const s=JSON.stringify(doc);fs.writeFileSync('canyon-shapes.json',s);console.log('multi',JSON.stringify(multi));console.log('types',JSON.stringify(types));console.log('regions',feats.length,'vertices',verts,'bytes',s.length,'kept full',full);
