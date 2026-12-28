// Evidence for the Great Lakes datum fix: points on a grid inside each Great Lake (Natural Earth outlines), NCEI DEM
// Global Mosaic identify with all source items; compare greatlakes_lakedatum + lake chart datum (IGLD 1985 Low Water
// Datum, NOAA) with ETOPO 2022 15s surface elevation at the same point.
import fs from 'fs';
const LWD={'Lake Superior':183.2,'Lake Michigan':176.0,'Lake Huron':176.0,'Lake St. Clair':174.4,'Lake Erie':173.5,'Lake Ontario':74.2};
const LS=JSON.parse(fs.readFileSync('C:/GitHub/worktrees/sercle-home-earth-web-002/assets/data/earth/lake-shapes.json','utf8')).features;
const NOAA='https://gis.ngdc.noaa.gov/arcgis/rest/services/DEM_mosaics/DEM_global_mosaic/ImageServer/identify';
const inR=(x,y,fl)=>{let c=false;for(let i=0,j=fl.length-2;i<fl.length;j=i,i+=2){const xi=fl[i],yi=fl[i+1],xj=fl[j],yj=fl[j+1];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;};
const out=[];
for(const [name,lwd] of Object.entries(LWD)){const f=LS.find(f=>f[0]===name);if(!f){console.log('no outline',name);continue;}
 let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const fl of f[4])for(let i=0;i<fl.length;i+=2){x0=Math.min(x0,fl[i]);x1=Math.max(x1,fl[i]);y0=Math.min(y0,fl[i+1]);y1=Math.max(y1,fl[i+1]);}
 const pts=[];const N=name==='Lake St. Clair'?3:5;for(let i=0;i<N;i++)for(let j=0;j<N;j++){const x=x0+(x1-x0)*(i+0.5)/N,y=y0+(y1-y0)*(j+0.5)/N;if(f[4].some(fl=>inR(x,y,fl))&&!(f[5]||[]).some(fl=>inR(x,y,fl)))pts.push([y,x]);}
 for(const [la,lo] of pts){const rule=encodeURIComponent(JSON.stringify({mosaicMethod:'esriMosaicAttribute',sortField:'LowPS',sortValue:'0',ascending:true,where:'Category=1'}));
  const u=NOAA+'?geometry='+lo.toFixed(5)+','+la.toFixed(5)+'&geometryType=esriGeometryPoint&sr=4326&returnGeometry=false&returnCatalogItems=true&f=json&mosaicRule='+rule;
  try{const j=await (await fetch(u,{signal:AbortSignal.timeout(30000)})).json();const names=(j.catalogItems?.features||[]).map(f=>f.attributes.Name);const vals=(j.properties?.Values||[]).map(Number);
   const gl=vals[names.indexOf('greatlakes_lakedatum')],et=vals[names.findIndex(n=>/^ETOPO_2022/.test(n))];
   out.push({lake:name,lat:+la.toFixed(4),lon:+lo.toFixed(4),top:names[0],lakedatum:gl,etopo:et,converted:Number.isFinite(gl)?+(lwd+gl).toFixed(1):null,diff:Number.isFinite(gl)&&Number.isFinite(et)?+(lwd+gl-et).toFixed(1):null});}catch(e){out.push({lake:name,lat:la,lon:lo,error:String(e)});}
  await new Promise(r=>setTimeout(r,300));}}
fs.writeFileSync('samples.json',JSON.stringify({when:new Date().toISOString(),LWD,out},null,1));
const by={};for(const o of out){if(o.diff==null)continue;(by[o.lake]=by[o.lake]||[]).push(o.diff);}
for(const [k,d] of Object.entries(by)){d.sort((a,b)=>a-b);const raw=out.filter(o=>o.lake===k&&o.diff!=null).map(o=>o.lakedatum-o.etopo).sort((a,b)=>a-b);console.log(k.padEnd(15),'n',d.length,'converted-ETOPO median',d[d.length>>1],'range',d[0],d[d.length-1],'| raw-ETOPO median',+raw[raw.length>>1].toFixed(1));}
console.log('top item not lakedatum:',out.filter(o=>o.top&&o.top!=='greatlakes_lakedatum').length,'errors',out.filter(o=>o.error).length,'of',out.length);
