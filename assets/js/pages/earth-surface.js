/* Earth surface: imagery and terrain for the Cesium explorer.
   With an Owner-provisioned Cesium ion token (injected at deploy time, never
   committed) the original Earth mainline layers are used: World Terrain
   (asset 1), Bing aerial (asset 2) and OSM Buildings (asset 96188). Enabling it
   also requires adding the ion and Bing tile hosts to the Earth CSP.
   Without one, open keyless sources are used. All sources carry on-globe credits. */
(function(){
'use strict';
const D=Math.PI/180,K=window.EarthElevationCore;
const TERRARIUM='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/';
// Ocean mask: OpenStreetMap land polygons via NASA GIBS (coastline-based, so inland lakes and
// basins such as the Dead Sea count as land). Native to Web Mercator zoom 9 (~300 m).
const MASK='https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/OSM_Land_Mask/default/GoogleMapsCompatible_Level9/';
const MASK_Z=9;
// Ocean depths in Terrain Tiles (ETOPO1) are valid to zoom 10; deeper zooms hold fill artifacts
// over open ocean (measured 2026-12-21: 0 m over the Mariana Trench, -15 km in the mid-Atlantic).
const OCEAN_Z=10;
const tiles=new Map(),masks=new Map();
let geoidGrid=null,seafloor=false;
const geoidReady=fetch('assets/data/earth/egm96-1deg.bin',{credentials:'omit'}).then(r=>r.ok?r.arrayBuffer():Promise.reject(Error('geoid'))).then(b=>{geoidGrid=new Int16Array(b);}).catch(()=>{});
function pixels(bitmap){
 const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(256,256):Object.assign(document.createElement('canvas'),{width:256,height:256});
 const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(bitmap,0,0);
 return ctx.getImageData(0,0,256,256).data;
}
function cached(map,limit,key,load){
 let p=map.get(key);
 // A failure is kept for 60 s only, so a source outage clears once it recovers (and is not retried on every frame).
 if(p&&p.failedAt&&Date.now()-p.failedAt>60000){map.delete(key);p=null;}
 if(p){map.delete(key);map.set(key,p);return p;}
 const q=load().catch(()=>{q.failedAt=Date.now();return null;});p=q;map.set(key,p);
 if(map.size>limit)map.delete(map.keys().next().value);
 return p;
}
const get=url=>fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)}).then(r=>r.ok?r.blob():Promise.reject(Error(String(r.status)))).then(b=>createImageBitmap(b));
// Terrain Tiles (open data on AWS, Terrarium encoding), cached per z/x/y.
const tile=(z,x,y)=>cached(tiles,360,z+'/'+x+'/'+y,()=>get(TERRARIUM+z+'/'+x+'/'+y+'.png').then(b=>K.decodeTerrarium(pixels(b))));
// Alpha 0 = ocean.
const maskTile=(z,x,y)=>cached(masks,240,z+'/'+x+'/'+y,()=>get(MASK+z+'/'+y+'/'+x+'.png').then(b=>{const d=pixels(b),a=new Uint8Array(65536);for(let i=0;i<65536;i++)a[i]=d[i*4+3];return a;}));
// true / false, or null when the mask is unavailable. A land pixel next to ocean counts as
// ocean, so coastal water just inside the coarse mask is not drawn as a pit below the sea.
function oceanIn(a,px,py){
 if(!a)return null;
 const x=Math.min(255,Math.floor(px)),y=Math.min(255,Math.floor(py));
 for(const [dx,dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>255||yy>255)continue;if(a[yy*256+xx]===0)return true;}
 return false;
}
async function oceanAt(lat,lon,z){
 const m=Math.min(MASK_Z,Math.max(0,z)),p=K.tileXY(lat,lon,m);
 return oceanIn(await maskTile(m,p.x,p.y),p.px,p.py);
}
async function rawAt(lat,lon,z=15){
 for(let zz=z;zz>=0;zz--){const p=K.tileXY(lat,lon,zz),t=await tile(zz,p.x,p.y);if(t)return {h:K.bilinear(t,p.px,p.py),z:zz};}
 return null;
}
// Ellipsoid height of the drawn surface, for placing buildings and the camera.
async function heightAt(lat,lon,z=15){
 await geoidReady;
 const r=await rawAt(lat,lon,z);if(!r)return K.geoid(geoidGrid,lat,lon);
 const ocean=r.h<0?await oceanAt(lat,lon,z):false;
 return K.surfaceHeight(r.h,ocean,seafloor)+K.geoid(geoidGrid,lat,lon);
}
// Quick local reading for the cursor and query panel (Terrain Tiles; orthometric, EGM96).
async function elevationAt(lat,lon,z=14){
 await geoidReady;
 let ocean=await oceanAt(lat,lon,z).catch(()=>null);
 let r=await rawAt(lat,lon,ocean?Math.min(z,OCEAN_Z):z);if(!r)return null;
 // Terrain Tiles hold open ocean as exactly 0 above zoom 10. If the land mask said "not ocean" or
 // could not be read, a 0 there over a below-sea-level zoom-10 cell is ocean, not 0 m ground.
 if(!ocean&&r.z>OCEAN_Z&&r.h===0){const o=await rawAt(lat,lon,OCEAN_Z);if(o&&o.h<0){r=o;ocean=true;}}
 // Ocean values come from ETOPO1 (1 arc-minute, about 1.85 km) however far the tile is zoomed.
 return {elevation:r.h,ocean,geoid:K.geoid(geoidGrid,lat,lon),zoom:r.z,resolution:ocean?Math.max(1852,K.groundResolution(lat,r.z)):K.groundResolution(lat,r.z),...K.classify(r.h,ocean)};
}
async function grid(rect,level,w,h){
 await geoidReady;
 const z=Math.max(0,Math.min(15,level)),mz=Math.min(MASK_Z,z),out=new Float32Array(w*h),pts=[],need=new Map(),needMask=new Map();
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const lon=(rect.west+(rect.east-rect.west)*i/(w-1))/D,lat=(rect.north-(rect.north-rect.south)*j/(h-1))/D;
  const p=K.tileXY(lat,lon,z),key=p.x+'/'+p.y,m=K.tileXY(lat,lon,mz),mkey=m.x+'/'+m.y;
  if(!need.has(key))need.set(key,tile(z,p.x,p.y));
  pts.push([lat,lon,key,p.px,p.py,mkey,m.px,m.py]);
  if(!needMask.has(mkey))needMask.set(mkey,[m.x,m.y]);
 }
 const loaded=new Map(),maskLoaded=new Map();
 await Promise.all([...need].map(async([k,p])=>loaded.set(k,await p)));
 // Mask tiles are fetched only where the tile has heights below sea level.
 const deep=seafloor&&z>OCEAN_Z;let below=deep;
 for(const [lat,lon,key,px,py] of pts){const t=loaded.get(key);if(t&&K.bilinear(t,px,py)<0){below=true;break;}}
 if(below)await Promise.all([...needMask].map(async([k,[x,y]])=>maskLoaded.set(k,await maskTile(mz,x,y))));
 for(let i=0;i<pts.length;i++){
  const [lat,lon,key,px,py,mkey,mx,my]=pts[i],t=loaded.get(key),N=K.geoid(geoidGrid,lat,lon);
  if(!t){out[i]=z>0?await heightAt(lat,lon,z-1):N;continue;}
  let raw=K.bilinear(t,px,py);
  const ocean=raw<0||deep?oceanIn(maskLoaded.get(mkey),mx,my):false;
  if(ocean&&deep){const r=await rawAt(lat,lon,OCEAN_Z);if(r)raw=Math.min(0,r.h);}
  out[i]=K.surfaceHeight(raw,ocean,seafloor)+N;
 }
 return out;
}
function openTerrain(C){
 const scheme=new C.GeographicTilingScheme();
 return new C.CustomHeightmapTerrainProvider({width:33,height:33,tilingScheme:scheme,
  credit:new C.Credit('Terrain: Mapzen Terrain Tiles – 3DEP, GMTED2010 and SRTM courtesy of the U.S. Geological Survey; ETOPO1 NOAA; EU-DEM produced using Copernicus data funded by the European Union; other national sources per Terrain Tiles attribution. Ocean mask: OpenStreetMap land polygons via NASA GIBS. Geoid: EGM96, NGA'),
  callback:(x,y,level)=>grid(scheme.tileXYToRectangle(x,y,level),level,33,33)});
}
// Colour corrections measured against Sentinel-2 over the same tiles (z13 means,
// spread and saturation), applied about three quarters of the way so seams soften
// while each source keeps its own detail.
const TONE={eox:{brightness:1.12,contrast:1.05,saturation:.9},usgs:{brightness:.96,contrast:1.2,saturation:1.3},gsi:{brightness:.88,contrast:1,saturation:.78},ign:{brightness:.82,contrast:1,saturation:1.3},hk:{brightness:1.25,contrast:.8,saturation:.86},bmng:{brightness:1.05,contrast:1.05,saturation:.95,gamma:1.45}};
// A tile that fails on the network (connection reset, offline, server error) is fetched again after
// about 2 s, 8 s, 30 s, 1, 2 and 4 min (each once the browser reports it is online), instead of staying
// failed for the rest of the visit, so tiles lost in an outage of several minutes come back; the globe keeps showing the coarser parent tile meanwhile. Missing tiles (HTTP 4xx) are not
// retried, retries run at most four at a time per source, and they stop once Cesium cancels the tile.
const RETRY_MS=[2000,8000,30000,60000,120000,240000];
function reliable(C,provider){
 const request=provider.requestImage.bind(provider);let active=0;const queue=[];
 const slot=()=>active<4?(active++,Promise.resolve()):new Promise(r=>queue.push(r));
 const free=()=>{const next=queue.shift();if(next)next();else active--;};
 const online=()=>navigator.onLine?null:new Promise(r=>addEventListener('online',r,{once:true}));
 const sleep=ms=>new Promise(r=>setTimeout(r,ms*(.75+Math.random()*.5)));
 // Cesium's Request.cancel() only sets .cancelled; a request that already failed keeps state FAILED, so check both.
 const final=(req,error)=>req&&(req.state===C.RequestState.CANCELLED||req.cancelled)||error&&error.statusCode>=400&&error.statusCode<500;
 provider.requestImage=(x,y,level,req)=>{
  const first=request(x,y,level,req);
  if(!first)return first;
  return Promise.resolve(first).catch(async error=>{
   for(const ms of RETRY_MS){
    if(final(req,error))break;
    await sleep(ms);await online();
    if(final(req,null))break;
    await slot();
    try{const image=await request(x,y,level);if(image)return image;}catch(e){error=e;}finally{free();}
   }
   throw error;
  });
 };
 return provider;
}
function layer(C,{url,rect,maximumLevel,minimumLevel=0,credit,tone,minimumTerrainLevel=10,maximumTerrainLevel}){
 // Regional sources are credited by regionalCredits() only while actually drawn.
 const provider=reliable(C,new C.UrlTemplateImageryProvider({url,tilingScheme:new C.WebMercatorTilingScheme(),rectangle:rect&&C.Rectangle.fromDegrees(...rect),minimumLevel,maximumLevel,credit:rect?undefined:new C.Credit(credit)}));
 return new C.ImageryLayer(provider,{...TONE[tone],minimumTerrainLevel:rect?minimumTerrainLevel:undefined,maximumTerrainLevel});
}
// Open orthoimagery, best available per area. Each regional source is keyless,
// permits commercial use with attribution, and sends CORS headers.
const SOURCES=[
 // Sentinel-2 cloudless 2016 (CC BY 4.0), about 10 m per pixel worldwide.
 {tone:'eox',url:'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg',maximumLevel:14,credit:'EOxCloudless 2016 – cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016 & 2017), CC BY 4.0'},
 // NASA Blue Marble Next Generation (500 m, public domain) via GIBS, drawn above Sentinel-2 at
 // continental and regional zoom only (terrain level 8, its native 500 m, and coarser). The 2016 Sentinel-2 mosaic
 // shows swath stripes, haze and residual snow there in parts of Asia; newer EOX mosaics are
 // licensed for non-commercial use only.
 {tone:'bmng',url:'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_NextGeneration/default/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',maximumLevel:8,maximumTerrainLevel:8,credit:'NASA Blue Marble Next Generation via NASA GIBS'},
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
 // EOX resets many simultaneous connections (measured 2026-12-25 from one development computer:
 // 33-38 % of tiles failed at Cesium's default 18 per server, 8-20 % at 6), so its tiles load at most 6 at a time.
 C.RequestScheduler.requestsByServer['tiles.maps.eox.at:443']=6;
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
window.EarthSurface={install,heightAt,elevationAt,openTerrain,reliable,seafloor:()=>seafloor,setSeafloor(v){seafloor=!!v;}};
})();
