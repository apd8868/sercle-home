// Simplified range-shapes.json and land-shapes.json vs the full-detail Natural Earth 1:10m polygons: 40 random points per
// outline in its bounding box (+0.3 deg), inside/outside agreement. Full rings pre-filtered by bounding box.
const fs=require('fs');const NE=JSON.parse(fs.readFileSync('C:/Users/apd88/AppData/Local/Temp/claude/s/278031650886/scratchpad/ne10-regions/r.geojson','utf8')).features;const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const polys=g=>g.type==='Polygon'?[g.coordinates]:g.coordinates;const bb=r=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const [x,y] of r){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y);}return [a,b,c,d];};
const inRing=(x,y,r)=>{let c=false;for(let i=0,k=r.length-1;i<r.length;k=i++){const [xi,yi]=r[i],[xj,yj]=r[k];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;};
const inAny=(x,y,R)=>R.some(o=>x>=o.b[0]&&x<=o.b[1]&&y>=o.b[2]&&y<=o.b[3]&&inRing(x,y,o.r));
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;const out={};
for(const [name,file,isRange] of [['range','C:/GitHub/worktrees/sercle-home-earth-web-002/assets/data/earth/range-shapes.json',true],['land','C:/GitHub/worktrees/sercle-home-earth-web-002/assets/data/earth/land-shapes.json',false]]){
 const FS=JSON.parse(fs.readFileSync(file,'utf8')).features;let agree=0,tot=0,inF=0,inB=0;const per=[];
 for(const f of FS){const simp=f[4].map(fl=>{const p=[];for(let i=0;i<fl.length;i+=2)p.push([fl[i],fl[i+1]]);return {r:p,b:bb(p)};});const n=norm(f[0]);
  let hits=NE.filter(g=>(isRange?g.properties.FEATURECLA==='Range/mtn':g.properties.FEATURECLA!=='Range/mtn')&&(norm(g.properties.NAME_EN)===n||norm(g.properties.NAME)===n));const c=hits.filter(g=>polys(g.geometry).some(p=>inRing(f[1],f[2],p[0])));if(c.length)hits=c;
  const full=hits.flatMap(g=>polys(g.geometry).map(p=>({r:p[0],b:bb(p[0])})));const B=full.reduce((a,o)=>[Math.min(a[0],o.b[0]),Math.max(a[1],o.b[1]),Math.min(a[2],o.b[2]),Math.max(a[3],o.b[3])],[1e9,-1e9,1e9,-1e9]);
  let a=0;for(let i=0;i<40;i++){const x=B[0]-0.3+rnd()*(B[1]-B[0]+0.6),y=B[2]-0.3+rnd()*(B[3]-B[2]+0.6);const s=inAny(x,y,simp),u=inAny(x,y,full);if(s===u)a++;if(u){inF++;if(s)inB++;}}agree+=a;tot+=40;per.push([f[0],a/40]);}
 per.sort((p,q)=>p[1]-q[1]);out[name]={outlines:FS.length,points:tot,agreement:+(agree/tot).toFixed(4),insideFullAlsoInsideSimplified:+(inB/inF).toFixed(4),lowest:per.slice(0,4)};}
fs.writeFileSync('crosscheck.json',JSON.stringify(out,null,1));console.log(JSON.stringify(out));
