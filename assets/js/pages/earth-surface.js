/* Earth surface: imagery and terrain for the Cesium explorer.
   With an Owner-provisioned Cesium ion token (injected at deploy time, never
   committed) the original Earth mainline layers are used: World Terrain
   (asset 1), Bing aerial (asset 2) and OSM Buildings (asset 96188). Enabling it
   also requires adding the ion and Bing tile hosts to the Earth CSP.
   Without one, open keyless sources are used. All sources carry on-globe credits. */
(function(){
'use strict';
const D=Math.PI/180,MAX_LAT=85.0511;
const TERRARIUM='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/';
const tiles=new Map();
function tileXY(lat,lon,z){
 const n=2**z,la=Math.max(-MAX_LAT,Math.min(MAX_LAT,lat))*D;
 const fx=(lon+180)/360*n,fy=(1-Math.log(Math.tan(la)+1/Math.cos(la))/Math.PI)/2*n;
 const x=Math.min(n-1,Math.max(0,Math.floor(fx))),y=Math.min(n-1,Math.max(0,Math.floor(fy)));
 return {x,y,px:(fx-x)*256,py:(fy-y)*256};
}
function decode(bitmap){
 const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(256,256):Object.assign(document.createElement('canvas'),{width:256,height:256});
 const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(bitmap,0,0);
 const d=ctx.getImageData(0,0,256,256).data,out=new Float32Array(65536);
 for(let i=0,j=0;i<65536;i++,j+=4)out[i]=d[j]*256+d[j+1]+d[j+2]/256-32768;
 return out;
}
// Terrain Tiles (open data on AWS, Terrarium encoding), cached per z/x/y.
function tile(z,x,y){
 const key=z+'/'+x+'/'+y;
 let p=tiles.get(key);
 if(p){tiles.delete(key);tiles.set(key,p);return p;}
 p=fetch(TERRARIUM+key+'.png',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)})
  .then(r=>r.ok?r.blob():Promise.reject(Error('terrain '+r.status))).then(b=>createImageBitmap(b)).then(decode).catch(()=>null);
 tiles.set(key,p);
 if(tiles.size>360)tiles.delete(tiles.keys().next().value);
 return p;
}
function bilinear(t,px,py){
 const x0=Math.min(255,Math.max(0,Math.floor(px-.5))),y0=Math.min(255,Math.max(0,Math.floor(py-.5)));
 const x1=Math.min(255,x0+1),y1=Math.min(255,y0+1),fx=Math.min(1,Math.max(0,px-.5-x0)),fy=Math.min(1,Math.max(0,py-.5-y0));
 const a=t[y0*256+x0],b=t[y0*256+x1],c=t[y1*256+x0],d=t[y1*256+x1];
 return (a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy;
}
const clampSea=h=>h<0?0:h;
async function heightAt(lat,lon,z=15){
 for(let zz=z;zz>=0;zz--){const p=tileXY(lat,lon,zz),t=await tile(zz,p.x,p.y);if(t)return clampSea(bilinear(t,p.px,p.py));}
 return 0;
}
async function grid(rect,level,w,h){
 const z=Math.max(0,Math.min(15,level)),out=new Float32Array(w*h),pts=[],need=new Map();
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const lon=(rect.west+(rect.east-rect.west)*i/(w-1))/D,lat=(rect.north-(rect.north-rect.south)*j/(h-1))/D;
  const p=tileXY(lat,lon,z),key=p.x+'/'+p.y;
  if(!need.has(key))need.set(key,tile(z,p.x,p.y));
  pts.push([lat,lon,key,p.px,p.py]);
 }
 const loaded=new Map();
 await Promise.all([...need].map(async([k,p])=>loaded.set(k,await p)));
 for(let i=0;i<pts.length;i++){
  const [lat,lon,key,px,py]=pts[i],t=loaded.get(key);
  out[i]=t?clampSea(bilinear(t,px,py)):(z>0?await heightAt(lat,lon,z-1):0);
 }
 return out;
}
function openTerrain(C){
 const scheme=new C.GeographicTilingScheme();
 return new C.CustomHeightmapTerrainProvider({width:33,height:33,tilingScheme:scheme,
  credit:new C.Credit('Terrain: Mapzen Terrain Tiles – 3DEP, GMTED2010 and SRTM courtesy of the U.S. Geological Survey; ETOPO1 NOAA; EU-DEM produced using Copernicus data funded by the European Union; other national sources per Terrain Tiles attribution'),
  callback:(x,y,level)=>grid(scheme.tileXYToRectangle(x,y,level),level,33,33)});
}
// Colour corrections measured against Sentinel-2 over the same tiles (z13 means,
// spread and saturation), applied about three quarters of the way so seams soften
// while each source keeps its own detail.
const TONE={eox:{brightness:1.12,contrast:1.05,saturation:.9},usgs:{brightness:.96,contrast:1.2,saturation:1.3},gsi:{brightness:.88,contrast:1,saturation:.78},ign:{brightness:.82,contrast:1,saturation:1.3},hk:{brightness:1.25,contrast:.8,saturation:.86}};
function layer(C,{url,rect,maximumLevel,minimumLevel=0,credit,tone,minimumTerrainLevel=10}){
 // Regional sources are credited by regionalCredits() only while actually drawn.
 const provider=new C.UrlTemplateImageryProvider({url,tilingScheme:new C.WebMercatorTilingScheme(),rectangle:rect&&C.Rectangle.fromDegrees(...rect),minimumLevel,maximumLevel,credit:rect?undefined:new C.Credit(credit)});
 return new C.ImageryLayer(provider,{...TONE[tone],minimumTerrainLevel:rect?minimumTerrainLevel:undefined});
}
// Open orthoimagery, best available per area. Each regional source is keyless,
// permits commercial use with attribution, and sends CORS headers.
const SOURCES=[
 // Sentinel-2 cloudless 2016 (CC BY 4.0), about 10 m per pixel worldwide.
 {tone:'eox',url:'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg',maximumLevel:14,credit:'Sentinel-2 cloudless 2016 – s2maps.eu by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016 & 2017), CC BY 4.0'},
 // USGS National Map orthoimagery (public domain), about 0.6 m in the contiguous US.
 {tone:'usgs',url:'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}',rect:[-125,24.3,-66.8,49.5],maximumLevel:19,credit:'USDA, USGS The National Map: Orthoimagery'},
 // GSI seamless aerial photographs of Japan.
 {tone:'gsi',url:'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg',rect:[122.9,24,154,45.6],minimumLevel:2,maximumLevel:18,credit:'出典：国土地理院 地理院タイル（全国最新写真（シームレス）） 地理院タイルを加工して作成'},
 // IGN BD ORTHO, about 20 cm, metropolitan France (Licence Ouverte Etalab 2.0).
 {tone:'ign',url:'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/jpeg',rect:[-5.3,41.3,9.6,51.15],maximumLevel:19,credit:'© IGN – Géoplateforme, BD ORTHO®, Licence Ouverte Etalab 2.0'},
 // Hong Kong Lands Department aerial imagery (CSDI map API).
 {tone:'hk',url:'https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/{z}/{x}/{y}.png',rect:[113.82,22.14,114.45,22.57],maximumLevel:19,credit:'<img src="https://api.hkmapservice.gov.hk/mapapi/landsdlogo.jpg" alt="Lands Department" height="22"> Aerial Photograph from Lands Department, HKSAR Government',onScreen:true}
];
function openImagery(C,viewer){
 for(const source of SOURCES)viewer.imageryLayers.add(layer(C,source));
 const regional=SOURCES.filter(s=>s.rect).map(s=>({rect:C.Rectangle.fromDegrees(...s.rect),credit:new C.Credit(s.credit,!!s.onScreen)}));
 const view=new C.Rectangle(),hit=new C.Rectangle();
 // Credit a regional source when its area is in view below the altitude at which it is drawn (terrain level 10).
 viewer.scene.preRender.addEventListener(()=>{
  if(viewer.camera.positionCartographic.height>320000||!viewer.camera.computeViewRectangle(viewer.scene.globe.ellipsoid,view))return;
  for(const r of regional)if(C.Rectangle.intersection(view,r.rect,hit))viewer.creditDisplay.addCreditToNextFrame(r.credit);
 });
}
async function install(C,viewer,token){
 if(token){
  try{
   C.Ion.defaultAccessToken=token;
   const [terrain,imagery,buildings]=await Promise.all([C.CesiumTerrainProvider.fromIonAssetId(1),C.IonImageryProvider.fromAssetId(2),C.Cesium3DTileset.fromIonAssetId(96188)]);
   viewer.scene.terrainProvider=terrain;
   viewer.imageryLayers.addImageryProvider(imagery);
   buildings.maximumScreenSpaceError=8;viewer.scene.primitives.add(buildings);
   return {kind:'ion',heightAt,buildings};
  }catch(e){console.warn('Cesium ion unavailable; using open layers',e?.message);}
 }
 viewer.scene.terrainProvider=openTerrain(C);
 openImagery(C,viewer);
 return {kind:'open',heightAt,buildings:null};
}
window.EarthSurface={install,heightAt};
})();
