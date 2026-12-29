// Independent checks (2026-12-29) on 30 random swissNAMES3D summits (seeded), from the raw CSV rows:
// height vs swisstopo height service (api3.geo.admin.ch/rest/services/height, swissALTI3D-based DEM),
// coordinate conversion vs swisstopo REFRAME (geodesy.geo.admin.ch/reframe/lv95towgs84).
import fs from 'node:fs';
const S=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).summits.filter(s=>/swissNAMES3D/.test(s[4]));
const rows=fs.readFileSync(process.argv[3],'utf8').replace(/^\uFEFF/,'').split('\n');const H=rows[0].split(';');const ix=k=>H.indexOf(k);
const byName={};for(const l of rows.slice(1)){const c=l.split(';');if(c[ix('OBJEKTART')]==='Alpiner Gipfel'||c[ix('OBJEKTART')]==='Hauptgipfel')(byName[c[ix('NAME')]]||=[]).push(c);}
let seed=7;const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;const pick=[];while(pick.length<30){const s=S[Math.floor(rnd()*S.length)];if(!pick.includes(s))pick.push(s);}
const g=async u=>{for(let t=0;t<4;t++){try{const r=await fetch(u,{headers:{'User-Agent':'earth-data-check/1.0'}});return await r.json();}catch(e){await new Promise(r=>setTimeout(r,10000));}}return null;};
const km=(a,b,c,d)=>{const D=Math.PI/180;return 6371*Math.acos(Math.min(1,Math.sin(a*D)*Math.sin(c*D)+Math.cos(a*D)*Math.cos(c*D)*Math.cos((b-d)*D)));};
const out=[];for(const s of pick){const n=s[0].split(' / ')[0];const wg=(E,N)=>{const y=(E-2600000)/1e6,x=(N-1200000)/1e6;return [(16.9023892+3.238272*x-0.270978*y*y-0.002528*x*x-0.0447*y*y*x-0.0140*x**3)*100/36,(2.6779094+4.728982*y+0.791484*y*x+0.1306*y*x*x-0.0436*y**3)*100/36];};
 const c=(byName[n]||[]).filter(c=>c[ix('STATUS')]==='offiziell').map(c=>[c,km(s[1],s[2],...wg(+c[ix('E')],+c[ix('N')]))]).sort((a,b)=>a[1]-b[1]).map(x=>x[0])[0];// same-name summits exist: take the nearest raw rowif(!c){out.push({name:n,err:'raw row not found'});continue;}
 const E=+c[ix('E')],N=+c[ix('N')];const h=await g(`https://api3.geo.admin.ch/rest/services/height?easting=${E}&northing=${N}&sr=2056`);await new Promise(r=>setTimeout(r,600));
 const rf=await g(`https://geodesy.geo.admin.ch/reframe/lv95towgs84?easting=${E}&northing=${N}&format=json`);await new Promise(r=>setTimeout(r,600));
 out.push({name:n,survey:s[3],dem:h&&+h.height,diff:h?+(+h.height-s[3]).toFixed(1):null,reframe:rf&&[+rf.northing,+rf.easting],convErrM:rf?+(km(s[1],s[2],+rf.northing,+rf.easting)*1000).toFixed(2):null});}
fs.writeFileSync('swiss-check.json',JSON.stringify({read:new Date().toISOString(),out},null,1));
const d=out.filter(o=>o.diff!=null).map(o=>o.diff).sort((a,b)=>a-b),e=out.filter(o=>o.convErrM!=null).map(o=>o.convErrM).sort((a,b)=>a-b);
console.log('height n',d.length,'DEM-survey median',d[d.length>>1],'min',d[0],'max',d[d.length-1],'| conversion n',e.length,'median m',e[e.length>>1],'max m',e[e.length-1]);out.filter(o=>o.err||Math.abs(o.diff)>20).forEach(o=>console.log(' ',JSON.stringify(o)));
