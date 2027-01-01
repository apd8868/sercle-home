/* Science layers from NASA GIBS (Web Mercator WMTS, no key). One registry entry per Panorae control: GIBS layer id,
   tile level, colour map, legend, data kind and the honest scope of what it shows. The newest published date is read
   from GIBS DescribeDomains when the layer is switched on (the date in the registry is only where to start looking,
   so layers that have ended, e.g. Aquarius or GRACE, still show their last date). Values at a clicked point are read
   from the same tile through the layer's GIBS colour map (the colour band, not the underlying float). */
(function(){
'use strict';
const WMTS='https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/',CM='https://gibs.earthdata.nasa.gov/colormaps/v1.3/',LEG='https://gibs.earthdata.nasa.gov/legends/';
const LV={'250m':9,'500m':8,'1km':7,'2km':6};
// key: [GIBS id, tms, colour map, start looking from (YYYY-MM-DD or null = no time), step days, kind, English scope, filter]
const R={
 airq:['MERRA2_Dust_Surface_Mass_Concentration_PM25_Monthly','2km','MERRA2_Dust_Surface_Mass_Concentration_PM25_Monthly','2026-06-01',400,'reanalysis','Dust PM2.5 surface concentration only (MERRA-2 monthly reanalysis); not total PM2.5, no ozone'],
 ozone:['OMPS_Ozone_Total_Column','2km','OMPS_Ozone_Total_Column','2026-10-01',120,'sat','Total column ozone (Suomi NPP OMPS, daily); stratosphere-dominated, not surface air quality'],
 salinity:['Aquarius_Sea_Surface_Salinity_L3_Monthly','2km','Aquarius_Sea_Surface_Salinity_L3_Monthly','2015-05-01',60,'hist','Historical: Aquarius 2011-2015 (mission ended); no current salinity layer in GIBS'],
 chl:['OCI_PACE_Chlorophyll_a','1km','MODIS_Chlorophyll','2026-12-01',60,'sat','PACE OCI daily chlorophyll-a; clouds and polar night leave gaps'],
 sstanom:['GHRSST_L4_MUR_Sea_Surface_Temperature_Anomalies','1km','GHRSST_Sea_Surface_Temperature_Anomalies','2026-12-01',60,'analysis','Sea surface temperature anomaly (MUR daily analysis); not a marine-heatwave classification, no land'],
 forest:['MODIS_Combined_L3_IGBP_Land_Cover_Type_Annual','500m','MODIS_IGBP_Land_Cover_Type','2023-01-01',800,'sat','IGBP classes 1-5 forests only (evergreen/deciduous needleleaf and broadleaf, mixed; MODIS annual land cover, tree cover > 60 %)','any:Evergreen Needleleaf Forests|Evergreen Broadleaf Forests|Deciduous Needleleaf Forests|Deciduous Broadleaf Forests|Mixed Forests'],
 wetlands:['MODIS_Combined_L3_IGBP_Land_Cover_Type_Annual','500m','MODIS_IGBP_Land_Cover_Type','2023-01-01',800,'sat','IGBP class 11 permanent wetlands only (MODIS annual land cover)','Permanent Wetlands'],
 ndvi:['MODIS_Aqua_L3_NDVI_16Day','250m','MODIS_L3_NDVI','2026-11-01',90,'sat','NDVI, 16-day composite (MODIS Aqua)'],
 landcover:['MODIS_Combined_L3_IGBP_Land_Cover_Type_Annual','500m','MODIS_IGBP_Land_Cover_Type','2023-01-01',800,'sat','IGBP land cover classes (MODIS annual)'],
 lcchange:['MODIS_Combined_L3_IGBP_Land_Cover_Type_Annual','500m','MODIS_IGBP_Land_Cover_Type','2023-01-01',800,'calc','Cells whose IGBP class differs between 2001 and the newest year, coloured by the new class (computed from MODIS annual land cover)','change:2001-01-01'],
 methane:['AIRS_L3_Methane_400hPa_Volume_Mixing_Ratio_Monthly_Day','2km','AIRS_Methane_Volume_Mixing_Ratio','2026-06-01',400,'sat','Methane at 400 hPa, mid-troposphere (AIRS monthly); not surface concentration'],
 drought:['NDH_Drought_Hazard_Frequency_Distribution_1980-2000','1km','NDH_Drought_Hazard_Frequency_Distribution_1980-2000',null,0,'hist','Historical hazard: drought frequency 1980-2000 (NASA SEDAC); not current drought'],
 slchange:['JPL_MEaSUREs_L4_Sea_Surface_Height_Anomalies','2km','MEaSUREs_Sea_Surface_Height_Anomalies','2018-12-01',90,'hist','Historical: sea surface height anomaly 1992-2019 (MEaSUREs, 5-day); ended in GIBS'],
 seaiceext:['GHRSST_L4_MUR_Sea_Ice_Concentration','1km','GHRSST_Sea_Ice_Concentration','2026-12-01',60,'analysis','Sea-ice extent: cells with concentration 15 % and above (NASA JPL MUR GHRSST L4 daily analysis)','extent15'],
 snowmonthly:['MODIS_Terra_L3_Snow_Cover_Monthly_Average_Pct','2km','MODIS_NDSI_Snow_Cover','2026-08-01',200,'sat','Monthly average snow cover, % of days (MODIS Terra)'],
 grace:['GRACE_Tellus_Liquid_Water_Equivalent_Thickness_Mascon_CRI','2km','GRACE_Tellus_Liquid_Water_Equivalent_Thickness_Mascon_CRI','2022-06-01',120,'hist','Total water storage anomaly, equivalent water thickness (GRACE/GRACE-FO mascon, monthly); GIBS copy ends 2022-07; includes ice, snow, soil and groundwater'],
 soil:['LPRM_AMSR2_Surface_Soil_Moisture_C1_Band_Day_Daily','2km','LPRM_AMSR2_Surface_Soil_Moisture_C1_Band_Day_Daily','2026-12-01',60,'sat','Surface soil moisture, top few cm (AMSR2 C1-band, LPRM, daily)'],
 flood:['MODIS_Combined_Flood_2-Day','250m','MODIS_Flood','2026-11-01',90,'sat','MODIS 2-day flood product (water beyond normal extent); cloud shadow can be misclassified']
};
const opt={credentials:'omit',referrerPolicy:'no-referrer'};
const get=(u,type='text',ms=20000)=>fetch(u,{...opt,signal:AbortSignal.timeout(ms)}).then(r=>r.ok?r[type]():Promise.reject(Error('HTTP '+r.status)));
const days=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
const dateP={},mapP={},layers={},busy={};
const tms=k=>'GoogleMapsCompatible_Level'+LV[R[k][1]];
const tpl=(k,d)=>WMTS+R[k][0]+'/default/'+(d?d+'/':'')+tms(k)+'/{z}/{y}/{x}.png';
// Newest date in GIBS from the registry start to today (DescribeDomains returns time intervals).
function newest(k){
 const [id,,,from]=R[k];if(!from)return Promise.resolve(null);
 return dateP[k]||(dateP[k]=get(WMTS+'1.0.0/'+id+'/default/'+tms(k)+'/all/'+from+'--'+new Date().toISOString().slice(0,10)+'.xml').then(x=>{
  const m=[...x.matchAll(/(\d{4}-\d\d-\d\d)(?:T[\d:]+Z)?\/(\d{4}-\d\d-\d\d)?/g)].map(m=>m[2]||m[1]).concat([...x.matchAll(/<Domain>[^<]*?(\d{4}-\d\d-\d\d)[^<\/]*<\/Domain>/g)].map(m=>m[1])).sort();
  if(!m.length)throw Error('no dates');return m.pop();
 }).catch(e=>{dateP[k]=null;throw e;}));
}
// Colour map entries of the data ColorMap: {r,g,b,lo,hi,label,units}.
function colormap(k){
 const f=R[k][2];
 return mapP[f]||(mapP[f]=get(CM+f+'.xml').then(x=>{
  const maps=[...x.matchAll(/<ColorMap([^>]*)>([\s\S]*?)<\/ColorMap>/g)].filter(m=>!/No Data/i.test(m[1]));
  const out=[];
  for(const m of maps){const units=(m[1].match(/units="([^"]*)"/)||[])[1]||'';
   const legend=new Map([...m[2].matchAll(/<LegendEntry[^>]*rgb="([\d,]+)"[^>]*tooltip="([^"]*)"/g)].map(e=>[e[1],e[2]]));
   for(const e of m[2].matchAll(/<ColorMapEntry([^>]*)\/>/g)){const a=e[1];if(/transparent="true"/.test(a))continue;
    const rgb=(a.match(/rgb="([\d,]+)"/)||[])[1];if(!rgb)continue;const [r,g,b]=rgb.split(',').map(Number);
    const v=(a.match(/ value="([^"]*)"/)||a.match(/sourceValue="([^"]*)"/)||[])[1]||'';const iv=v.match(/^\[([^,]*),([^\)\]]*)[\)\]]$/);
    out.push({r,g,b,lo:iv?parseFloat(iv[1]):parseFloat(v.replace(/[\[\]()]/g,'')),hi:iv?parseFloat(iv[2]):parseFloat(v.replace(/[\[\]()]/g,'')),label:unesc((a.match(/label="([^"]*)"/)||[])[1]||legend.get(rgb)||''),units});}
  }
  if(!out.length)throw Error('empty colour map');return out;
 }).catch(e=>{mapP[f]=null;throw e;}));
}
const unesc=t=>t.replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(+n)).replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
function nearest(entries,r,g,b){let best=null,bd=49;for(const e of entries){const d=(e.r-r)**2+(e.g-g)**2+(e.b-b)**2;if(d<bd){bd=d;best=e;}}return best;}
const fmtV=e=>e.label||(Number.isFinite(e.lo)&&Number.isFinite(e.hi)?(Math.abs(e.lo)===Infinity?'< '+e.hi:Math.abs(e.hi)===Infinity?'≥ '+e.lo:e.lo+' – '+e.hi):Number.isFinite(e.lo)?String(e.lo):'')+(e.units?' '+e.units:'');
async function toCanvas(img){const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0);return [c,x];}
// Tile filters: keep one class, draw concentration >= 15 % as one extent colour, or show only cells whose class changed
// since a base year. (The base-year tile is fetched without the Cesium request object, which belongs to the main tile.)
function filtered(C,k,prov,d,entries){
 const f=R[k][7];if(!f)return prov;
 const base=prov.requestImage.bind(prov);
 const any=f.startsWith('any:')?f.slice(4).split('|'):null;
 const keep=f==='extent15'?e=>e&&e.lo>=15:any?e=>e&&any.includes(e.label):e=>e&&e.label===f;
 let old=null;
 if(f.startsWith('change:')){old=new C.UrlTemplateImageryProvider({url:tpl(k,f.slice(7)),tilingScheme:new C.WebMercatorTilingScheme(),maximumLevel:LV[R[k][1]]});}
 prov.requestImage=(x,y,l,r)=>{const p=base(x,y,l,r);if(!p)return p;return Promise.all([p,old?old.requestImage(x,y,l):null]).then(async([img,img0])=>{
  const [c,ctx]=await toCanvas(img),id=ctx.getImageData(0,0,c.width,c.height),px=id.data;
  // Cesium decodes tiles to ImageBitmaps already flipped for upload; a canvas would be flipped again, so the result
  // goes back as the same type it came in (as EarthOcean's whiten does).
  const back=cv=>typeof ImageBitmap!=='undefined'&&img instanceof ImageBitmap?createImageBitmap(cv):cv;
  let p0=null;if(f.startsWith('change:')){if(!img0)return back(c);const [,c0]=await toCanvas(img0);p0=c0.getImageData(0,0,c.width,c.height).data;}
  for(let i=0;i<px.length;i+=4){if(!px[i+3])continue;
   if(p0){if(p0[i+3]&&Math.abs(px[i]-p0[i])+Math.abs(px[i+1]-p0[i+1])+Math.abs(px[i+2]-p0[i+2])<12)px[i+3]=0;}
   else if(!keep(nearest(entries,px[i],px[i+1],px[i+2])))px[i+3]=0;
   else if(f==='extent15'){px[i]=235;px[i+1]=245;px[i+2]=255;px[i+3]=220;}}
  ctx.putImageData(id,0,0);return back(c);});};
 return prov;
}
async function one(C,viewer,k,want){
 if(!want){if(layers[k]){viewer.imageryLayers.remove(layers[k],true);layers[k]=null;viewer.scene.requestRender();}window.EarthStatus?.clear('gibs-'+k+'-status');return;}
 if(layers[k]||busy[k])return;busy[k]=true;
 try{
  const [d,entries]=await Promise.all([newest(k),R[k][7]?colormap(k):null]);
  if(layers[k]||!window.EarthLayerControl?.isOn(k))return;
  const credit=new C.Credit('NASA GIBS · '+R[k][0]+(d?' · '+d:''));
  const prov=filtered(C,k,new C.UrlTemplateImageryProvider({url:tpl(k,d),tilingScheme:new C.WebMercatorTilingScheme(),maximumLevel:LV[R[k][1]],credit}),d,entries);
  layers[k]=viewer.imageryLayers.addImageryProvider(prov);layers[k].alpha=.85;
  window.EarthGibs.date[k]=d;
  window.EarthStatus?.set('gibs-'+k+'-status',R[k][6]+' · NASA GIBS '+R[k][0]+(d?' · '+d:' · fixed period'));
  viewer.scene.requestRender();
 }catch(e){window.EarthStatus?.fail('gibs-'+k+'-status',R[k][6].split(' (')[0],'NASA GIBS ('+R[k][0]+')',e);}
 finally{busy[k]=false;}
}
// Value at a point for every science layer that is on: [{key,title,value,date,legend,scope}].
async function point(lat,lon,pixel){
 const out=[];
 for(const k of Object.keys(layers)){if(!layers[k])continue;
  try{const d=window.EarthGibs.date[k],entries=await colormap(k),z=LV[R[k][1]];
   const px=await pixel(tpl(k,d),lat,lon,z);
   let e=px&&px[3]?nearest(entries,px[0],px[1],px[2]):null,value=e?fmtV(e):null;const f=R[k][7];
   if(f==='extent15')value=e?(e.lo>=15?'inside extent · '+value:'outside extent · '+value):null;
   else if(f&&f.startsWith('any:'))value=e?(f.slice(4).split('|').includes(e.label)?value:'not forest ('+value+')'):null;
   else if(f&&!f.startsWith('change:'))value=e?(e.label===f?value:'not '+f.toLowerCase()+' ('+value+')'):null;
   else if(f){const p0=await pixel(tpl(k,f.slice(7)),lat,lon,z),e0=p0&&p0[3]?nearest(entries,p0[0],p0[1],p0[2]):null;value=e&&e0?(e0===e?'no change · '+fmtV(e):f.slice(7,11)+' '+fmtV(e0)+' → '+(d||'').slice(0,4)+' '+fmtV(e)):null;}
   out.push({key:k,id:R[k][0],date:d,value,scope:R[k][6],legend:LEG+R[k][2]+'_H.png'});
  }catch(err){out.push({key:k,id:R[k][0],failed:window.EarthStatus?.reason(err)||'failed',scope:R[k][6]});}
 }
 return out;
}
window.EarthGibs={keys:Object.keys(R),registry:R,date:{},point,legend:k=>LEG+R[k][2]+'_H.png',
 sync(C,viewer,on){for(const k of Object.keys(R))void one(C,viewer,k,on(k));},shown:k=>!!layers[k]};
})();
