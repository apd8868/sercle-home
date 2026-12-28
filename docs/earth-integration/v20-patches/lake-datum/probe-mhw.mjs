// Which item wins at coastal points with MHW-referenced tsunami DEMs, and what wins without them.
import fs from 'fs';
const NOAA='https://gis.ngdc.noaa.gov/arcgis/rest/services/DEM_mosaics/DEM_global_mosaic/ImageServer/identify';
const P=[['Kodiak harbour',57.79,-152.40],['Hilo bay',19.73,-155.07],['San Francisco Bay',37.81,-122.42],['Seattle Elliott Bay',47.60,-122.35],['Key West',24.55,-81.80],['Miami Biscayne',25.77,-80.17],['New Orleans Lake Pontchartrain',30.10,-90.10],['Sitka',57.05,-135.34],['Honolulu Oahu',21.30,-157.87],['Monterey',36.60,-121.89],['Kaneohe Bay',21.45,-157.80],['Santa Monica',34.01,-118.50]];
const q=async(la,lo,where)=>{const rule=encodeURIComponent(JSON.stringify({mosaicMethod:'esriMosaicAttribute',sortField:'LowPS',sortValue:'0',ascending:true,where}));
 const j=await (await fetch(NOAA+'?geometry='+lo+','+la+'&geometryType=esriGeometryPoint&sr=4326&returnGeometry=false&returnCatalogItems=true&f=json&mosaicRule='+rule,{signal:AbortSignal.timeout(60000)})).json();
 const it=(j.catalogItems?.features||[]).map((f,i)=>[f.attributes.Name,(j.properties?.Values||[])[i]]);const k=it.findIndex(x=>x[1]!=null&&x[1]!==''&&Number.isFinite(Number(x[1])));return {value:j.value,winner:k>=0?it[k]:null,items:it.slice(0,6)};};
const out=[];for(const [n,la,lo] of P){const a=await q(la,lo,'Category=1'),b=await q(la,lo,"Category=1 AND Name NOT LIKE '%mhw%'");
 out.push({n,la,lo,all:a,noMhw:b});console.log(n.padEnd(30),'| winner',a.winner&&a.winner.join('='),'| without MHW',b.winner&&b.winner.join('='));await new Promise(r=>setTimeout(r,300));}
fs.writeFileSync('probe.json',JSON.stringify({when:new Date().toISOString(),out},null,1));
