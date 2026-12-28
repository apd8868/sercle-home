// Independent check of the sea/ocean outlines used by nearest(): a 2-degree global grid; the marine label from
// nearest() (class sea/ocean, inside) vs the Natural Earth 1:10m marine polygon that contains the point (a separate
// digitisation, its names mapped to labels by the same rules as build.js, by name). Points where nearest() names a
// non-marine feature (it ranks first) are left out.
const vm=require('vm'),fs=require('fs');const A='C:/GitHub/worktrees/sercle-home-earth-web-002/assets/';
const F={nf:fs.readFileSync(A+'data/earth/natural-features.json','utf8'),u:fs.readFileSync(A+'data/earth/undersea-shapes.json','utf8'),l:fs.readFileSync(A+'data/earth/lake-shapes.json','utf8'),m:fs.readFileSync(A+'data/earth/marine-shapes.json','utf8')};
const w={};vm.runInNewContext(fs.readFileSync(A+'js/pages/earth-natural.js','utf8'),{window:w,document:{},fetch:async u=>({ok:true,json:async()=>JSON.parse(/undersea-shapes/.test(u)?F.u:/lake-shapes/.test(u)?F.l:/marine-shapes/.test(u)?F.m:F.nf)}),console,setTimeout});
const T=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).features;const polys=g=>g.type==='Polygon'?[g.coordinates]:g.coordinates;
const inRing=(x,y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [xi,yi]=r[i],[xj,yj]=r[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;};
const inPoly=(x,y,p)=>inRing(x,y,p[0])&&!p.slice(1).some(h=>inRing(x,y,h));
const ringA=r=>{let a=0;for(let i=0,j=r.length-1;i<r.length;j=i++)a+=r[j][0]*r[i][1]-r[i][0]*r[j][1];return Math.abs(a/2);};
// label names for 1:10m polygons: same name as a sea/ocean label, or the 1:50m polygon name that build.js mapped
const LOG=JSON.parse(fs.readFileSync('build-log.json','utf8'));const map=new Map();
for(const p of LOG.pairs){const [lab,polys50]=p.split(' <- ');for(const q of polys50.split('+'))map.set(q.slice(q.indexOf(':')+1).toUpperCase(),lab);}
const labelOf=f=>map.get(String(f.properties.name).toUpperCase())||null;
(async()=>{let n=0,agree=0,notMapped=0,skipped=0;const bad={};
 for(let la=-78;la<=88;la+=2)for(let lo=-179;lo<180;lo+=2){const r=await w.EarthNatural.nearest(la,lo,'en');if(r&&r.cls!=='sea'&&r.cls!=='ocean'){skipped++;continue;}
  const hits=T.filter(f=>polys(f.geometry).some(p=>inPoly(lo,la,p))).map(f=>[f,polys(f.geometry).reduce((s,p)=>s+ringA(p[0]),0)]).sort((a,b)=>a[1]-b[1]);
  // nearest() prefers a sea over an ocean, then the smaller polygon: same order here
  const pick=hits.filter(([f])=>labelOf(f)).sort((a,b)=>((a[0].properties.featurecla==='ocean')-(b[0].properties.featurecla==='ocean'))||a[1]-b[1])[0];
  const ref=pick?labelOf(pick[0]):null;if(hits.length&&!pick){notMapped++;}
  if(!r&&!hits.length)continue;n++;const got=r?r.name:null;if(got===ref)agree++;else{const k=(ref||'(none'+(hits.length?': '+hits[0][0].properties.name:'')+')')+' vs '+(got||'none');bad[k]=(bad[k]||0)+1;}}
 const out={points:n,agree,pct:+(100*agree/n).toFixed(2),skippedOtherFeature:skipped,tenMPolygonWithoutLabel:notMapped,disagree:Object.entries(bad).sort((a,b)=>b[1]-a[1])};
 fs.writeFileSync('crosscheck-result.json',JSON.stringify(out,null,1));console.log('points',n,'agree',agree,out.pct+'%','skipped (other feature first)',skipped,'10m polygon with no label',notMapped);console.log(JSON.stringify(out.disagree.slice(0,15)));})();
