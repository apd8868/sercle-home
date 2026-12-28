const NOAA='https://gis.ngdc.noaa.gov/arcgis/rest/services/DEM_mosaics/DEM_global_mosaic/ImageServer/identify';
for(const [la,lo] of [[43.3272,-76.9754],[43.5856,-76.9754],[43.844,-76.9754],[43.6,-77.3],[43.45,-76.6],[44.0,-76.5],[42.6,-80.0],[42.2,-81.0],[41.9,-87.4],[47.0,-88.0]]){
 const rule=encodeURIComponent(JSON.stringify({mosaicMethod:'esriMosaicAttribute',sortField:'LowPS',sortValue:'0',ascending:true,where:'Category=1'}));
 const j=await (await fetch(NOAA+'?geometry='+lo+','+la+'&geometryType=esriGeometryPoint&sr=4326&returnGeometry=false&returnCatalogItems=true&f=json&mosaicRule='+rule)).json();
 const items=(j.catalogItems?.features||[]).map((f,i)=>f.attributes.Name+'='+(j.properties?.Values||[])[i]);console.log(la,lo,'value',j.value,'|',items.join(', '));await new Promise(r=>setTimeout(r,300));}
