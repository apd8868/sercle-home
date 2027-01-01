const A=require('./earth-analysis.js');let s=11;const r=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296;
const n=120,x=[...Array(n)].map((_,i)=>i),e=[];let p=0;for(let i=0;i<n;i++){p=0.6*p+(r()-.5);e.push(p);}
const y=x.map((v,i)=>0.03*v+e[i]);y[7]=null;const z=y.map((v,i)=>v==null?null:v*0.5+Math.sin(i)+(r()-.5));
const g={w:6,h:4,west:0,north:40,dx:1,dy:1,values:Float32Array.from([...Array(24)].map((_,i)=>i*1.5))};
const out={x,y,z,describe:A.describe(y),pearson:A.pearson(y,z),spearman:A.spearman(y,z),ols:A.ols(x,y),olsac:A.ols(x,y,{autocorr:true}),tcrit10:A.tcrit(10),
 sample:A.sample(g,38.3,2.2),reg:Array.from(A.register(g,{w:3,h:2,west:0.5,north:39.5,dx:1.5,dy:1.5}).values),stats:A.gridStats(g),
 anom:A.anomalies(x,y,{base:[0,59],months:x.map(i=>i%12),k:2}).filter(a=>a.flag).length,unc:A.unc.diff(0.3,0.4)};
require('fs').writeFileSync('out/an.json',JSON.stringify(out));
