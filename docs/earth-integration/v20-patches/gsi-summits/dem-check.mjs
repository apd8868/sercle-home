// Spot check (2026-12-29): 30 random GSI-list summits (seeded) vs the GSI elevation API (DEM 5 m / 10 m,
// cyberjapandata2.gsi.go.jp/general/dem/scripts/getelevation.php), an independent dataset from the list's survey points.
import fs from 'node:fs';
const S=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).summits.filter(s=>/GSI\), 1,003-mountain list 2026-03-31, row/.test(s[4]));
let seed=42;const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;const pick=[];while(pick.length<30){const s=S[Math.floor(rnd()*S.length)];if(!pick.includes(s))pick.push(s);}
const out=[];for(const s of pick){const r=await fetch(`https://cyberjapandata2.gsi.go.jp/general/dem/scripts/getelevation.php?lon=${s[2]}&lat=${s[1]}&outtype=JSON`,{headers:{'User-Agent':'earth-data-check/1.0'}});const j=await r.json();out.push({name:s[0],survey:s[3],dem:j.elevation,hsrc:j.hsrc,diff:typeof j.elevation==='number'?+(j.elevation-s[3]).toFixed(1):null});await new Promise(r=>setTimeout(r,700));}
fs.writeFileSync('dem-check.json',JSON.stringify({read:new Date().toISOString(),out},null,1));
const d=out.filter(o=>o.diff!=null).map(o=>o.diff).sort((a,b)=>a-b);console.log('n',d.length,'DEM-survey median',d[d.length>>1],'min',d[0],'max',d[d.length-1]);out.filter(o=>o.diff==null||Math.abs(o.diff)>30).forEach(o=>console.log(' ',o.name,o.survey,o.dem,o.hsrc));
