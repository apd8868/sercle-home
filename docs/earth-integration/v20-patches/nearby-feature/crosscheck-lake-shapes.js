// Independent check of the lake outlines used by nearest(): a 5x5 grid over each lake's bounding box, "inside this
// lake" from nearest() (name = lake, km 0) vs point-in-polygon on Natural Earth 1:10m lakes (a separate, more detailed
// digitisation). Points within 2 km of the 1:10m shore are excluded (map-scale difference).
const vm=require('vm'),fs=require('fs');const A='C:/GitHub/worktrees/sercle-home-earth-web-002/assets/';
const F={nf:fs.readFileSync(A+'data/earth/natural-features.json','utf8'),u:fs.readFileSync(A+'data/earth/undersea-shapes.json','utf8'),l:fs.readFileSync(A+'data/earth/lake-shapes.json','utf8')};
const w={};vm.runInNewContext(fs.readFileSync(A+'js/pages/earth-natural.js','utf8'),{window:w,document:{},fetch:async u=>({ok:true,json:async()=>JSON.parse(/undersea-shapes/.test(u)?F.u:/lake-shapes/.test(u)?F.l:F.nf)}),console,setTimeout});
const T=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).features;const polys=g=>g.type==='Polygon'?[g.coordinates]:g.coordinates;
const inRing=(x,y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [xi,yi]=r[i],[xj,yj]=r[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;};
const inPoly=(x,y,p)=>inRing(x,y,p[0])&&!p.slice(1).some(h=>inRing(x,y,h));
const gc=(a,b,c,d)=>{const R=Math.PI/180,x=Math.sin((c-a)*R/2)**2+Math.cos(a*R)*Math.cos(c*R)*Math.sin((d-b)*R/2)**2;return 12742*Math.asin(Math.min(1,Math.sqrt(x)));};
function shoreKm(lat,lon,rings){let b=Infinity;for(const r of rings)for(let i=1;i<r.length;i++){const [ax,ay]=r[i-1],[bx,by]=r[i];const L=gc(ay,ax,by,bx),n=Math.max(1,Math.ceil(L/0.5));if(Math.min(gc(lat,lon,ay,ax),gc(lat,lon,by,bx))>L+3)continue;for(let k=0;k<=n;k++){const t=k/n;b=Math.min(b,gc(lat,lon,ay+(by-ay)*t,ax+(bx-ax)*t));}}return b;}
(async()=>{const S=JSON.parse(F.l).features;let n=0,agree=0,skipped=0,noRef=0;const bad=[];
 for(const f of S){const [name,lx,ly]=f;const refs=T.filter(t=>polys(t.geometry).some(p=>inPoly(lx,ly,p)));if(!refs.length){noRef++;continue;}
  const P=refs.flatMap(t=>polys(t.geometry));const rings=P.flatMap(p=>p);
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const r of f[4])for(let i=0;i<r.length;i+=2){x0=Math.min(x0,r[i]);x1=Math.max(x1,r[i]);y0=Math.min(y0,r[i+1]);y1=Math.max(y1,r[i+1]);}
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){const x=x0+(x1-x0)*(i+0.5)/5,y=y0+(y1-y0)*(j+0.5)/5;
   if(shoreKm(y,x,rings)<2){skipped++;continue;}const ref=P.some(p=>inPoly(x,y,p));const r=await w.EarthNatural.nearest(y,x,'en');const got=!!(r&&r.cls==='lake'&&r.name===name&&r.km===0);
   n++;if(got===ref)agree++;else bad.push([name,+y.toFixed(3),+x.toFixed(3),'ref '+ref,'got '+(r?r.name+' '+r.km.toFixed(1):null)]);}}
 const out={lakes:S.length,lakesWithout10mPolygonAtLabel:noRef,points:n,agree,skippedNearShore:skipped,disagree:bad};fs.writeFileSync('crosscheck-result.json',JSON.stringify(out,null,1));
 console.log('lakes',S.length,'no 10m polygon at label',noRef,'points',n,'agree',agree,(100*agree/n).toFixed(2)+'%','near-shore skipped',skipped);console.log(JSON.stringify(bad.slice(0,8)));})();
