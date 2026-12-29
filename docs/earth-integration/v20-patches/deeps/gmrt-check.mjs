// Independent check (2026-12-29): GMRT PointServer (Lamont-Doherty, CC BY 4.0) depth at each deeps.json coordinate.
import fs from 'node:fs';const D=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).deeps;const out=[];
for(const d of D){let z=null;for(let t=0;t<4&&z==null;t++){try{const r=await fetch(`https://www.gmrt.org/services/PointServer?latitude=${d[1]}&longitude=${d[2]}&format=text/plain`,{headers:{'User-Agent':'earth-data-check/1.0'}});const s=(await r.text()).trim();z=parseFloat(s);if(!Number.isFinite(z))z=null;}catch(e){await new Promise(r=>setTimeout(r,10000));}}
 out.push({name:d[0],paper:d[3],unc:d[4],gmrt:z,diff:z==null?null:+(-z-d[3]).toFixed(1)});await new Promise(r=>setTimeout(r,800));}
fs.writeFileSync('gmrt-check.json',JSON.stringify({read:new Date().toISOString(),out},null,1));out.forEach(o=>console.log(o.name.padEnd(52),o.paper,'±'+o.unc,'GMRT',o.gmrt,'diff',o.diff));
