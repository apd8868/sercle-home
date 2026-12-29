// Arakawa-dake (Mae-dake) -23.5 m: sample the GSI elevation API on a 7x7 grid (about 20 m spacing) around the list point.
import fs from 'node:fs';const [lat,lon,h]=process.argv.slice(2).map(Number);const out=[];
for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){const la=lat+i*0.00018,lo=lon+j*0.00025;let r;for(let t=0;t<4;t++){try{r=await fetch(`https://cyberjapandata2.gsi.go.jp/general/dem/scripts/getelevation.php?lon=${lo}&lat=${la}&outtype=JSON`,{headers:{"User-Agent":"earth-data-check/1.0"}});break;}catch(e){await new Promise(r=>setTimeout(r,15000));}}const k=await r.json();out.push({i,j,la:+la.toFixed(6),lo:+lo.toFixed(6),z:k.elevation,src:k.hsrc});await new Promise(r=>setTimeout(r,1000));}
fs.writeFileSync('ring-check.json',JSON.stringify({read:new Date().toISOString(),centre:[lat,lon],survey:h,out},null,1));
const m=out.filter(o=>typeof o.z==='number').sort((a,b)=>b.z-a.z);console.log('max',JSON.stringify(m[0]),'centre',JSON.stringify(out.find(o=>!o.i&&!o.j)));
for(let i=3;i>=-3;i--)console.log(out.filter(o=>o.i===i).map(o=>String(o.z).padStart(7)).join(' '));
