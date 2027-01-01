/* Earth mainline integration: earth-timeline-globe a7633773,
   layers/baseEarth and layers/geographicLabels, adapted to the public Explorer.
   The original local NaturalEarthII base, camera limits and geographic label
   distance bands are retained. Surface imagery, terrain and buildings come from
   earth-surface.js / earth-buildings.js (ion layers only with an Owner token). */
(function(){
'use strict';
const C=window.Cesium,host=document.getElementById('cesium-globe'),status=document.getElementById('earth-engine-status'),wrap=document.getElementById('globe-view');
const legend=document.getElementById('precipitation-key');
const control=window.EarthLayerControl;
const fallback=(key='engineFallback')=>{host.hidden=true;wrap.classList.remove('cesium-ready');status.dataset.i18n=key;status.setAttribute('role','status');window.EarthLocale?.apply();};
if(window.frameElement?.dataset.basic==='true'){fallback('engineContextLost');return}
if(!C||!host||!control){fallback();return;}
let viewer,surface=null,buildings=null,roads=null,plateau=null,glide=null,weatherLayer=null,cloudLayer=null,revision=0,weatherBusy=false,auto=false,prevTick=0,placeLabels=[],wind=[],snow=[],natural=[],signature='',windRevision=-1,flow=null;
const on=name=>control.isOn(name);
// Software WebGL (SwiftShader, Microsoft Basic Render Driver, Mesa llvmpipe/softpipe: no usable GPU) spends most of a
// whole-globe frame on 4x MSAA, which only smooths polygon edges (measured: 15 -> 23 frames/s on SwiftShader with it off).
// There, draw with 1 sample. Imagery, terrain resolution and data are unchanged; hardware GPUs keep Cesium's default.
const SOFTWARE_GL=/SwiftShader|Basic Render Driver|llvmpipe|softpipe/i;
function adaptAntialiasing(viewer){
 try{
  const gl=viewer.scene.context._gl,ext=gl&&gl.getExtension('WEBGL_debug_renderer_info');
  const renderer=ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)):'';
  if(SOFTWARE_GL.test(renderer)){viewer.scene.msaaSamples=1;viewer.targetFrameRate=24;}
 }catch(_){}
}
function configureBaseEarthScene(C,viewer){
 const {scene}=viewer;
 scene.globe.baseColor=C.Color.fromCssColorString('#074b7a');
 scene.globe.enableLighting=false;
 scene.globe.showGroundAtmosphere=true;
 scene.globe.showWaterEffect=false;
 // Original research setting is .05; use 2 for the public consumer renderer.
 const coarse=matchMedia('(pointer:coarse)').matches;
 scene.globe.maximumScreenSpaceError=coarse?2.5:2;
 // Keep parents and siblings ready so zooming and panning never reveal empty tiles;
 // bound the tile cache, smaller on phones and tablets.
 scene.globe.preloadAncestors=true;scene.globe.preloadSiblings=true;
 scene.globe.loadingDescendantLimit=coarse?12:20;
 scene.globe.tileCacheSize=coarse?120:260;
 scene.highDynamicRange=false;scene.fog.enabled=true;
 scene.requestRenderMode=true;scene.maximumRenderTimeChange=0.5;
 viewer.resolutionScale=Math.min(window.devicePixelRatio||1,coarse?1.25:1.5);
 if(scene.skyAtmosphere)scene.skyAtmosphere.show=true;
 const camera=scene.screenSpaceCameraController;
 // Tilt is allowed at street and building level (right/middle drag, ctrl-drag, two-finger drag).
 camera.enableTilt=true;
 camera.minimumZoomDistance=35;camera.maximumZoomDistance=40_000_000;
 camera.inertiaSpin=.88;camera.inertiaTranslate=.82;camera.inertiaZoom=.78;
}
async function createCleanGlobalReliefLayer(C){
 const provider=await C.TileMapServiceImageryProvider.fromUrl(C.buildModuleUrl('Assets/Textures/NaturalEarthII'),{fileExtension:'jpg',maximumLevel:2});
 const layer=new C.ImageryLayer(provider);layer.brightness=.98;layer.contrast=1.06;layer.saturation=1.08;return layer;
}
function flyToFullEarth(C,viewer,duration=.9){
 viewer.camera.flyTo({destination:C.Cartesian3.fromDegrees(18,18,11_500_000),orientation:{heading:0,pitch:C.Math.toRadians(-90),roll:0},duration});
}
function geographicLabels(){
 for(const p of window.EarthGeography.labels){
 const condition=p.kind==='country'?[8_000_000,80_000_000]:p.kind==='capital'?[1_300_000,15_000_000]:[0,4_000_000];
 const entity=viewer.entities.add({position:C.Cartesian3.fromDegrees(p.lon,p.lat,0),label:{text:window.EarthLocale.place(p.name),font:p.kind==='city'?'500 13px Arial':'600 15px Arial',fillColor:C.Color.WHITE.withAlpha(.86),outlineColor:C.Color.BLACK.withAlpha(.75),outlineWidth:3,style:C.LabelStyle.FILL_AND_OUTLINE,scale:p.kind==='country'?.8:p.kind==='capital'?.62:.52,distanceDisplayCondition:new C.DistanceDisplayCondition(...condition),pixelOffset:new C.Cartesian2(0,0)}});
 window.EarthHorizon(viewer).label(entity);
 placeLabels.push({entity,p});
 }
}
function centerPoint(){
 const scene=viewer.scene,px=new C.Cartesian2(scene.canvas.clientWidth/2,scene.canvas.clientHeight/2);
 if(!scene.canvas.clientWidth||!scene.canvas.clientHeight)return;
 const ray=viewer.camera.getPickRay(px);
 if(!ray)return;
 return scene.globe.pick(ray,scene)||viewer.camera.pickEllipsoid(px,scene.globe.ellipsoid);
}
function center(){
 const point=centerPoint();
 if(point){const pos=C.Cartographic.fromCartesian(point);return {lat:C.Math.toDegrees(pos.latitude),lon:C.Math.toDegrees(pos.longitude),ground:Math.max(0,pos.height)};}
 const pos=viewer.camera.positionCartographic;return {lat:C.Math.toDegrees(pos.latitude),lon:C.Math.toDegrees(pos.longitude),ground:0};
}
// Height above the ground under the camera, for zoom stages and layer fading.
// Camera height above the drawn ground (terrain heights are ellipsoidal: MSL height + geoid).
function altitude(){const c=viewer.camera.positionCartographic,g=viewer.scene.globe.getHeight(c);return Math.max(1,c.height-(Number.isFinite(g)?g:0));}
const STAGES=[[25e6,'stageSpace'],[3.5e6,'stageEarth'],[2.5e5,'stageCountry'],[8000,'stageCity'],[1200,'stageStreet'],[0,'stageBuilding']];
const stage=h=>STAGES.find(([min])=>h>=min)[1];
function stopAuto(){auto=false;document.querySelector('[data-auto]').setAttribute('aria-pressed','false');}
function locate(lat,lon,height=700000){stopAuto();glide=null;viewer.camera.flyTo({destination:C.Cartesian3.fromDegrees(lon,lat,height),orientation:{heading:0,pitch:-Math.PI/2,roll:0},duration:.75});}
// Nadir down to street level, then an increasingly oblique view so buildings read in 3D.
// A pitch the user chose by tilting is kept near the ground and eased back to nadir above it.
const NADIR=-Math.PI/2;
function pitchFor(range,current=NADIR){
 if(range>=3000)return current+(NADIR-current)*.45;
 const auto=C.Math.toRadians(-90+45*Math.min(1,(3000-range)/2600));
 return Math.max(auto,Math.min(current,C.Math.toRadians(-12)));
}
function orbit(target,range,duration=.55,heading=viewer.camera.heading,pitch=pitchFor(range,viewer.camera.pitch)){
 if(Math.abs(pitch-NADIR)<.01)pitch=NADIR;
 viewer.camera.flyToBoundingSphere(new C.BoundingSphere(target,0),{offset:new C.HeadingPitchRange(heading,pitch,range),duration,complete:()=>viewer.scene.requestRender()});
}
// Wheel and buttons glide toward a goal distance around a fixed ground point, one
// small step per frame, so the view never jumps between stages.
function zoom(factor,touch=false){
 stopAuto();
 // During a pinch the user may also tilt or turn: follow their current view.
 if(glide&&touch){glide.heading=viewer.camera.heading;glide.pitch=viewer.camera.pitch;}
 if(!glide){
  const target=centerPoint();
  if(!target){const p=center();const height=Math.max(120,Math.min(40e6,viewer.camera.positionCartographic.height*factor));viewer.camera.setView({destination:C.Cartesian3.fromDegrees(p.lon,p.lat,height),orientation:{heading:0,pitch:NADIR,roll:0}});viewer.scene.requestRender();return;}
  viewer.camera.cancelFlight();
  const range=C.Cartesian3.distance(viewer.camera.position,target);
  glide={target,range,goal:range,heading:viewer.camera.heading,pitch:viewer.camera.pitch,last:performance.now()};
 }
 glide.goal=Math.max(90,Math.min(40e6,glide.goal*factor));
 viewer.scene.requestRender();
}
function stepGlide(){
 if(!glide)return;
 const now=performance.now(),k=1-Math.exp(-(now-glide.last)/110);glide.last=now;
 glide.range=Math.exp(Math.log(glide.range)+(Math.log(glide.goal)-Math.log(glide.range))*k);
 const p=pitchFor(glide.range,glide.pitch);
 glide.pitch=glide.range>=3000?glide.pitch+(NADIR-glide.pitch)*Math.min(1,k*1.4):p;
 if(Math.abs(glide.pitch-NADIR)<.002)glide.pitch=NADIR;
 viewer.camera.lookAt(glide.target,new C.HeadingPitchRange(glide.heading,glide.pitch,glide.range));
 viewer.camera.lookAtTransform(C.Matrix4.IDENTITY);
 if(Math.abs(Math.log(glide.goal/glide.range))<.002&&(glide.range<3000||glide.pitch===NADIR))glide=null;
 viewer.scene.requestRender();
}
async function street(lat,lon,range=650){
 stopAuto();
 const ground=surface?await surface.heightAt(lat,lon,14).catch(()=>0):0;
 glide=null;orbit(C.Cartesian3.fromDegrees(lon,lat,ground),range,2.2,0,pitchFor(range,NADIR));
}
function layerImage(img,cloud=false){
 const canvas=document.createElement('canvas');canvas.width=img.naturalWidth||img.width;canvas.height=img.naturalHeight||img.height;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,canvas.width,canvas.height);
 const d=ctx.getImageData(0,0,canvas.width,canvas.height);
 for(let i=0;i<d.data.length;i+=4){const a=d.data;
 if(cloud){const v=a[i];a[i]=235;a[i+1]=245;a[i+2]=255;a[i+3]=Math.round(Math.max(0,v-18)*.68);}
 else {const chroma=Math.max(a[i],a[i+1],a[i+2])-Math.min(a[i],a[i+1],a[i+2]);if(chroma<15)a[i+3]=0;else if(a[i+3]>0)a[i+3]=Math.min(255,Math.max(150,a[i+3]));}
 }
 ctx.putImageData(d,0,0);
 return C.SingleTileImageryProvider.fromUrl(canvas.toDataURL('image/png'),{credit:cloud?'NASA/NOAA archival clouds':'NASA GIBS IMERG precipitation'});
}
// Live geostationary clouds first; the archival texture only if no live imagery can be loaded.
let liveClouds=[];
async function loadClouds(){
 if(window.EarthClouds&&window.EarthCloudsCore){
  const live=window.EarthClouds(C,viewer);
  const first=await new Promise(done=>live.start((layers,msg)=>{
   if(!viewer)return done(true);
   liveClouds=layers;
   document.querySelectorAll('.cloud-status').forEach(e=>e.textContent=msg);
   if(layers.length){
    const note=document.querySelector('[data-i18n="archival"]');if(note){note.dataset.i18n='cloudLive';window.EarthLocale?.apply();}
    if(cloudLayer){viewer.imageryLayers.remove(cloudLayer,true);cloudLayer=null;}
    if(weatherLayer)viewer.imageryLayers.raiseToTop(weatherLayer);
   }
   fadeKey='';fadeAtmosphere(altitude());viewer.scene.requestRender();done(layers.length>0);
  }));
  if(first)return;
 }
 try{const img=new Image();img.src='assets/img/earth-clouds-2048.jpg';await img.decode();cloudLayer=viewer.imageryLayers.addImageryProvider(await layerImage(img,true));fadeKey='';fadeAtmosphere(altitude());if(weatherLayer)viewer.imageryLayers.raiseToTop(weatherLayer);viewer.scene.requestRender();}catch(_){}
}
async function weather(){
 if(weatherBusy)return;const data=window.EarthWeather?.get();if(!data?.image||data.revision===revision)return;
 weatherBusy=true;try{const provider=data.template?new C.UrlTemplateImageryProvider({url:data.template,tilingScheme:new C.WebMercatorTilingScheme(),maximumLevel:6,credit:new C.Credit('Precipitation: NASA GPM IMERG early run via NASA GIBS, '+String(data.stamp).slice(0,16).replace('T',' ')+' UTC')}):await layerImage(data.image);if(weatherLayer)viewer.imageryLayers.remove(weatherLayer,true);weatherLayer=viewer.imageryLayers.addImageryProvider(provider);revision=data.revision;fadeKey='';fadeAtmosphere(altitude());viewer.scene.requestRender();}catch(_){}finally{weatherBusy=false;}
}
// Draw GFS model vectors according to their east/north components and speed.
function syncWind(){
 flow?.sync();
 const data=window.EarthWind?.get();
 if(flow||!data?.rows||data.revision===windRevision)return;
 windRevision=data.revision;
 for(const e of wind)viewer.entities.remove(e);
 wind=[];
 for(const {lat,lon,u,v} of data.rows){
  const speed=Math.hypot(u,v);if(speed<.5)continue;
  const bearing=Math.atan2(u,v),delta=C.Math.toRadians(Math.min(10,2+speed*.42));
  const phi=C.Math.toRadians(lat),lam=C.Math.toRadians(lon);
  const endLat=Math.asin(Math.sin(phi)*Math.cos(delta)+Math.cos(phi)*Math.sin(delta)*Math.cos(bearing));
  const endLon=lam+Math.atan2(Math.sin(bearing)*Math.sin(delta)*Math.cos(phi),Math.cos(delta)-Math.sin(phi)*Math.sin(endLat));
  const color=speed>=20?'#f6b65d':speed>=10?'#a6fcea':'#58d8ed';
  wind.push(viewer.entities.add({show:on('wind'),polyline:{positions:C.Cartesian3.fromDegreesArrayHeights([lon,lat,18000,C.Math.toDegrees(endLon),C.Math.toDegrees(endLat),18000]),width:4,material:new C.PolylineArrowMaterialProperty(C.Color.fromCssColorString(color).withAlpha(.9)),arcType:C.ArcType.GEODESIC,distanceDisplayCondition:new C.DistanceDisplayCondition(900000,50e6)}}));
 }
 viewer.scene.requestRender();
}
function illustrativeSnow(){
 // Snow is the observed VIIRS snow-cover layer (earth-snow.js).
}
// Tropical cyclone category from the latest reported 1-minute sustained wind (JTWC/NHC, knots).
function stormClass(k){return k==null?'':k<34?'TD':k<64?'TS':k<83?'Cat 1':k<96?'Cat 2':k<113?'Cat 3':k<137?'Cat 4':'Cat 5';}
function storm([lat,lon,title,date,track,kts]){
 if(!Number.isFinite(lat)||!Number.isFinite(lon))return;
 const age=(Date.now()-Date.parse(date))/3600000,stale=!(age<24);
 const when=String(date||'').slice(0,16).replace('T',' ')+' UTC';
 if(Array.isArray(track)&&track.length>1){
  const pos=track.filter(p=>Number.isFinite(p[0])&&Number.isFinite(p[1])).map(p=>C.Cartesian3.fromDegrees(p[1],p[0],30000));
  natural.push(viewer.entities.add({polyline:{positions:pos,width:2.5,arcType:C.ArcType.GEODESIC,material:new C.PolylineDashMaterialProperty({color:C.Color.fromCssColorString('#42dafa').withAlpha(stale?.45:.9),dashLength:14})}}));
  for(const p of track)if(Number.isFinite(p[0])&&Number.isFinite(p[1]))natural.push(window.EarthHorizon(viewer).pin({position:C.Cartesian3.fromDegrees(p[1],p[0],30000),point:{pixelSize:4,color:C.Color.fromCssColorString('#42dafa').withAlpha(stale?.5:.95)}}));
 }
 const text=[title,[kts!=null?kts+' kt':'',stormClass(kts)].filter(Boolean).join(' · '),(stale?(window.EarthLocale?.t('stormLastReport')||'Last report')+' ':'')+when].filter(Boolean).join('\n');
 natural.push(window.EarthHorizon(viewer).pin({position:C.Cartesian3.fromDegrees(lon,lat,32000),name:String(title||''),point:{pixelSize:14,color:C.Color.fromCssColorString('#42dafa').withAlpha(stale?.55:1),outlineColor:C.Color.BLACK,outlineWidth:1},label:{text,font:'12px system-ui,sans-serif',fillColor:C.Color.WHITE,outlineColor:C.Color.BLACK,outlineWidth:3,style:C.LabelStyle.FILL_AND_OUTLINE,pixelOffset:new C.Cartesian2(12,-8),horizontalOrigin:C.HorizontalOrigin.LEFT,verticalOrigin:C.VerticalOrigin.BOTTOM,distanceDisplayCondition:new C.DistanceDisplayCondition(0,16e6),disableDepthTestDistance:0}}));
}
function syncEvents(){
 const eq=control.getQuakes(),events=control.getEvents?.()||{storms:[],volcanoes:[]};
 const visibleLand=(events.land||[]).filter(r=>on(r.type));
 const next=JSON.stringify([visibleLand,eq.data,events.storms,events.volcanoes,on('earthquakes'),on('storms'),on('volcanoes'),on('quakedepth')]);
 if(next+(window.EarthLocale?.language()||'')===signature)return;signature=next+(window.EarthLocale?.language()||'');for(const e of natural)viewer.entities.remove(e);natural=[];
 function marker(name,lat,lon,color,size){if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return;
 natural.push(window.EarthHorizon(viewer).pin({position:C.Cartesian3.fromDegrees(lon,lat,32000),name:String(name||''),point:{pixelSize:size,color:C.Color.fromCssColorString(color),outlineColor:C.Color.BLACK,outlineWidth:1,scaleByDistance:new C.NearFarScalar(1e5,1.5,25e6,1)}}));}
 // Earthquake depth (USGS hypocentre depth, km): shallow < 70 red, intermediate 70-300 yellow-green, deep > 300 blue.
 const depthCol=d=>d===null?'#bbbbbb':d<70?'#ff4d3d':d<300?'#d9e04a':'#3d7bff';
 if((on('earthquakes')||on('quakedepth'))&&eq.live)for(const q of eq.data)marker(q[3]+(on('quakedepth')&&q[5]!==null?' · depth '+Math.round(q[5])+' km':''),q[0],q[1],on('quakedepth')?depthCol(q[5]??null):'#ffb656',7+Math.max(0,q[2]-4)*2);
 for(const r of visibleLand)marker(r.title,r.coords[1],r.coords[0],{wildfires:'#fa7060',floods:'#36ace7',landslides:'#cfad7b'}[r.type],8);
 if(events.live&&on('storms'))for(const q of events.storms)storm(q);
 if(events.live){if(on('volcanoes'))for(const q of events.volcanoes)marker(q[2],q[0],q[1],'#ff6b3f',8);}
 viewer.scene.requestRender();
}
let contours;
function sync(){
 if(on('terrain')&&!contours)contours=C.Material.fromType('ElevationContour',{spacing:250,width:1.2,color:new C.Color(1,0.86,0.49,0.65)});
 viewer.scene.globe.material=on('terrain')?contours:undefined;
 fadeKey='';if(viewer)fadeAtmosphere(altitude());
 // Natural Earth places replace the 21 built-in names once places.json has loaded; the built-in set stays as fallback.
 const placesLang=window.EarthLocale?.language?.()||'en';
 for(const {entity,p} of placeLabels){entity.show=on('labels')&&!window.EarthPlaces?.ready();entity.label.text=window.EarthLocale.place(p.name);}
 void window.EarthPlaces?.sync(C,viewer,on('labels'),placesLang).then(ok=>{if(ok)for(const {entity} of placeLabels)entity.show=false;viewer?.scene.requestRender();});
 void window.EarthNatural?.sync(C,viewer,on('labels'),window.EarthLocale?.language?.()||'en');
 for(const e of wind)e.show=on('wind');
 syncEvents();viewer.scene.requestRender();
}
let fadeKey='',lastBuildings=0;
// Weather textures belong to the planetary view; they fade out before cities.
function fadeAtmosphere(h){
 const f=Math.max(0,Math.min(1,(h-6e5)/(3.5e6-6e5)));
 const hide=!weatherLayer||!on('rain')||f===0;if(legend.hidden!==hide)legend.hidden=hide;
 const key=f.toFixed(2)+on('clouds')+on('rain')+!!cloudLayer+!!weatherLayer+liveClouds.length;if(key===fadeKey)return;fadeKey=key;
 for(const l of liveClouds){l.alpha=.95*f;l.show=on('clouds')&&f>0;}
 if(cloudLayer){cloudLayer.alpha=.62*f;cloudLayer.show=on('clouds')&&f>0;}
 if(weatherLayer){weatherLayer.alpha=.98*f;weatherLayer.show=on('rain')&&f>0;}
}
// Sea-floor mode redraws the ocean at its measured depth instead of the sea surface.
// NASA Blue Marble shaded relief with bathymetry (GIBS, public domain) shows the relief that
// height-map terrain cannot shade; exaggeration grows with distance so streets stay true to scale.
let currentFlow=null,seaLayer=null,gebcoLayer=null,oceanLayers=null,oceanBusy=false,sky=null,skyOn=false;
function syncSky(){
 const want=on('daynight');if(want===skyOn||!window.EarthSky)return;skyOn=want;
 sky=sky||window.EarthSky(C,viewer);
 const st=document.querySelector('.sky-status');
 sky.set(want,s=>{if(st){st.textContent=sky.text(s);st.hidden=false;}});
 if(!want&&st)st.hidden=true;
}
// Sea surface temperature and sea-ice concentration (same daily MUR analysis) as two independent layers,
// below precipitation and clouds. Sea ice is drawn above SST when both are on.
let oceanProviders=null;
async function syncOcean(){
 const st=document.querySelector('.ocean-status'),wantT=on('sst'),wantI=on('seaice');
 oceanLayers||=[null,null];
 const drop=i=>{if(oceanLayers[i]){viewer.imageryLayers.remove(oceanLayers[i],true);oceanLayers[i]=null;}};
 if(!wantT)drop(0);if(!wantI)drop(1);
 const status=()=>{if(!st)return;const parts=[];if(oceanLayers[0])parts.push('sea surface temperature');if(oceanLayers[1])parts.push('sea-ice concentration (15 % and above)');
  st.textContent=parts.length?'NASA JPL MUR GHRSST L4 · '+oceanProviders.day+' (daily analysis) · '+parts.join(' · '):'';st.hidden=!parts.length;};
 if((!wantT||oceanLayers[0])&&(!wantI||oceanLayers[1])){status();viewer.scene.requestRender();return;}
 if(oceanBusy||!window.EarthOcean)return;
 oceanBusy=true;
 try{
  // Providers are cached per analysis day; a new day (checked on each sync) rebuilds them.
  const day=await window.EarthOcean.day();
  if(!oceanProviders||oceanProviders.day!==day){oceanProviders=await window.EarthOcean.providers(C);drop(0);drop(1);}
  if(on('sst')&&!oceanLayers[0]){oceanLayers[0]=viewer.imageryLayers.addImageryProvider(oceanProviders.sst);oceanLayers[0].alpha=.82;}
  if(on('seaice')&&!oceanLayers[1])oceanLayers[1]=viewer.imageryLayers.addImageryProvider(oceanProviders.ice);
  if(oceanLayers[0]&&oceanLayers[1])viewer.imageryLayers.raiseToTop(oceanLayers[1]);
  for(const l of [cloudLayer,...liveClouds,weatherLayer])if(l)viewer.imageryLayers.raiseToTop(l);
  status();
 }catch(e){if(st){st.textContent=window.EarthStatus?.text(on('sst')?'Sea surface temperature':'Sea ice','NASA GIBS (JPL MUR)',e,'retrying in 30 s')||'Sea temperature unavailable';st.hidden=false;}}
 finally{oceanBusy=false;viewer.scene.requestRender();if((on('sst')&&!oceanLayers[0])||(on('seaice')&&!oceanLayers[1]))setTimeout(()=>{if(viewer)void syncOcean();},30000);}
}
function syncSeafloor(){
 const S=window.EarthSurface;if(!S||surface?.kind!=='open'||S.seafloor()===on('seafloor'))return;
 // Sea-floor tiles lost to a network error (GEBCO DNS failures and resets were 17.5 % of its requests in the
 // 24 h production run) are fetched again with the same backoff as the base imagery (EarthSurface.reliable).
 const retry=p=>typeof S.reliable==='function'?S.reliable(C,p):p;
 S.setSeafloor(on('seafloor'));viewer.scene.terrainProvider=S.openTerrain(C);
 if(on('seafloor')&&!seaLayer){
  seaLayer=viewer.imageryLayers.addImageryProvider(retry(new C.UrlTemplateImageryProvider({url:'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',tilingScheme:new C.WebMercatorTilingScheme(),maximumLevel:8,credit:new C.Credit('Sea-floor relief: NASA Blue Marble shaded relief and bathymetry (NASA Earth Observatory, GIBS)')})));
  // Closer in: GEBCO 2026 grid, colour-shaded (15 arc-seconds, about 460 m), so ridges, fracture
  // zones, trenches and shelf edges are sharp. Drawn on terrain level 7 and finer only (layer
  // minimumTerrainLevel), up to tile level 10 (finer tiles add no detail); a provider minimumLevel of 7
  // made Cesium request every level-7 tile of the visible globe (about 15,000) from a whole-globe view.
  // Toned to sit with the NASA relief used for the whole-globe view.
  gebcoLayer=new C.ImageryLayer(retry(new C.WebMapServiceImageryProvider({url:'https://wms.gebco.net/mapserv',layers:'GEBCO_LATEST_2',parameters:{format:'image/png',transparent:false,version:'1.3.0'},crs:'EPSG:3857',tilingScheme:new C.WebMercatorTilingScheme(),maximumLevel:10,credit:new C.Credit('Sea-floor relief: GEBCO Compilation Group (2026) GEBCO 2026 Grid (doi:10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa) · not for navigation')})),{minimumTerrainLevel:7});
  viewer.imageryLayers.add(gebcoLayer);
  Object.assign(gebcoLayer,{brightness:.5,contrast:1.55,saturation:.75,hue:-.3,gamma:1.15});
  if(weatherLayer)viewer.imageryLayers.raiseToTop(weatherLayer);
 }else if(!on('seafloor')&&seaLayer){viewer.imageryLayers.remove(seaLayer,true);seaLayer=null;if(gebcoLayer){viewer.imageryLayers.remove(gebcoLayer,true);gebcoLayer=null;}viewer.scene.verticalExaggeration=1;}
 const row=clarityInput?.closest('.layer-range');if(row)row.hidden=!on('seafloor');
 fadeSeafloor(altitude());viewer.scene.requestRender();
}
// Water transparency: 0 shows the sea surface imagery, 100 the sea-floor relief.
const clarityInput=document.querySelector('[data-sea-clarity]');
const clarity=()=>clarityInput?Number(clarityInput.value)/100:.92;
clarityInput?.addEventListener('input',()=>{const o=clarityInput.parentElement.querySelector('output');if(o)o.textContent=clarityInput.value+'%';fadeSeafloor(altitude());viewer?.scene.requestRender();});
function fadeSeafloor(h){
 if(!seaLayer)return;
 const f=Math.max(0,Math.min(1,(h-40e3)/(220e3-40e3)));
 seaLayer.alpha=clarity()*f;seaLayer.show=f>0&&clarity()>0;
 if(gebcoLayer){gebcoLayer.alpha=seaLayer.alpha;gebcoLayer.show=seaLayer.show;}
 const ve=1+5*f;if(Math.abs(viewer.scene.verticalExaggeration-ve)>.01)viewer.scene.verticalExaggeration=ve;
}
function syncGround(){
 if(wrap.hidden)return;
 const camera=viewer.camera,h=viewer.scene.canvas.clientHeight;
 if(!h)return;
 const alt=altitude(),c=center();
 fadeAtmosphere(alt);fadeSeafloor(alt);
 wrap.dataset.stage=stage(alt);
 if(window.EarthView)window.EarthView.altitude=alt;
 const now=performance.now();
 if(now-lastBuildings>350){lastBuildings=now;plateau?.update(c.lat,c.lon,alt);buildings?.update(c.lat,c.lon,alt);roads?.update(c.lat,c.lon,alt);}
}
// Light the scene from over the viewer's shoulder so building walls and roofs
// always read, at any local time of day.
function shoulderLight(){
 const cam=viewer.camera,d=viewer.scene.light.direction;
 C.Cartesian3.multiplyByScalar(cam.directionWC,.75,d);
 C.Cartesian3.add(d,C.Cartesian3.multiplyByScalar(cam.rightWC,.45,new C.Cartesian3()),d);
 C.Cartesian3.subtract(d,C.Cartesian3.multiplyByScalar(cam.upWC,.5,new C.Cartesian3()),d);
 C.Cartesian3.normalize(d,d);
}
let observer,weatherTimer;
const basicControls=['zoom-in','zoom-out','reset','auto'].map(k=>document.querySelector('[data-'+k+']')).filter(Boolean);
let basicView,buttons;
function graphicsLost(){
 const v=viewer;if(!v)return;
 let point=null;try{point=center()}catch{}
 observer?.disconnect();clearInterval(weatherTimer);
 if(window.EarthView?.native)window.EarthView=basicView;
 if(buttons)basicControls.forEach((b,i)=>b.onclick=buttons[i]);
 viewer=null;
 try{if(!v.isDestroyed())v.destroy()}catch{}
 const frame=window.frameElement;
 if(frame?.id==='planet-frame'){
  frame.dispatchEvent(new CustomEvent('panorae-graphics-reset',{detail:point}));
  return;
 }
 fallback('engineContextLost');
}
async function start(){
 try{
 host.hidden=false;
 // No default ion imagery, geocoder or geolocation; ion only with an Owner token.
 viewer=new C.CesiumWidget(host,{baseLayer:false,terrainProvider:new C.EllipsoidTerrainProvider(),skyBox:false,contextOptions:{webgl:{alpha:true}},requestRenderMode:true,showRenderLoopErrors:false});
 viewer.scene.canvas.addEventListener('webglcontextlost',graphicsLost,{once:true});
 viewer.scene.backgroundColor=C.Color.TRANSPARENT;
 configureBaseEarthScene(C,viewer);
 adaptAntialiasing(viewer);
 const relief=await createCleanGlobalReliefLayer(C);if(!viewer)return;viewer.imageryLayers.add(relief);
 const planet=await C.SingleTileImageryProvider.fromUrl('assets/img/earth-day-2048.jpg',{credit:'NASA/NOAA Earth imagery'});
 if(!viewer)return;viewer.imageryLayers.addImageryProvider(planet);
 surface=await window.EarthSurface.install(C,viewer,window.SERCLE_EARTH_ION||'');
 if(!viewer)return;wrap.dataset.surface=surface.kind;
 if(!surface.buildings&&window.EarthPlateau)plateau=window.EarthPlateau(C,viewer,()=>on('buildings'));
 // Surveyed PLATEAU models take precedence; elsewhere schematic OSM volumes.
 if(!surface.buildings&&window.EarthBuildings)buildings=window.EarthBuildings(C,viewer,surface.heightAt,()=>on('buildings')&&!plateau?.covers());
 if(window.EarthRoads)roads=window.EarthRoads(C,viewer,()=>on('roads'));
 if(window.EarthWindFlow)flow=window.EarthWindFlow(C,viewer,()=>on('wind'));
 window.EarthWindSymbols?.install(C,viewer,host);
 // Ocean currents: same particle renderer on the currents field; 0.5 m/s crosses the view in about 6 s,
 // and slow water is fainter so the strong currents stand out.
 if(window.EarthWindFlow&&window.EarthCurrents)currentFlow=window.EarthWindFlow(C,viewer,()=>on('currents'),{source:()=>window.EarthCurrents.get().field,ramp:[[0,'#3d7fd1'],[.1,'#4fb6d8'],[.25,'#7ee0c3'],[.5,'#e8e27a'],[.8,'#f4a24c'],[1.2,'#ef5a4c']],scale:(f,b)=>(b.n-b.s)*111320/3,minSpeed:.04,height:2500,count:c=>c?900:2400,trail:22,width:2,alphaFor:s=>Math.min(1,.25+s/.35)});
 if(window.EarthQuery&&surface.kind==='open')window.EarthQuery(C,viewer,host,window.EarthSurface);
 const osmCredit=new C.Credit('OpenFreeMap © OpenMapTiles · Data © OpenStreetMap contributors',true);
 viewer.scene.preRender.addEventListener(()=>{if(buildings?.active()||roads?.active())viewer.creditDisplay.addCreditToNextFrame(osmCredit);});
 viewer.scene.light=new C.DirectionalLight({direction:new C.Cartesian3(1,0,0),intensity:1.7});
 viewer.scene.preRender.addEventListener(()=>{stepGlide();shoulderLight();});
 viewer.scene.globe.tileLoadProgressEvent.addEventListener(()=>viewer.scene.requestRender());
 viewer.camera.moveEnd.addEventListener(()=>{lastBuildings=0;viewer.scene.requestRender()});
 // Layout settles after the widget is created; repaint whenever the stage size changes.
 observer=new ResizeObserver(()=>{if(viewer&&!viewer.isDestroyed()){viewer.resize();viewer.scene.requestRender();}});observer.observe(host);
 // A failed building batch must not stop the globe: drop buildings and resume.
 viewer.scene.renderError.addEventListener((_,e)=>{console.warn('Earth render error',e?.message);buildings?.disable();buildings=null;if(!viewer.isDestroyed())viewer.useDefaultRenderLoop=true;});
 flyToFullEarth(C,viewer,0);
 // Above country scale keep the planet centred: an oblique camera zoomed out would face empty space.
 const windDetail=()=>{if(!on('wind'))return;const c=center();void window.EarthWind?.focus?.(c.lat,c.lon,altitude());};
 viewer.camera.moveEnd.addEventListener(windDetail);document.addEventListener('earth-wind-change',()=>{if(!viewer)return;if(!window.EarthWind?.get().field?.detail)windDetail();});
 viewer.camera.moveEnd.addEventListener(()=>{const cam=viewer.camera,c=cam.positionCartographic;if(c.height>1.5e6&&Math.abs(C.Math.toDegrees(cam.pitch)+90)>3)cam.flyTo({destination:C.Cartesian3.fromRadians(c.longitude,c.latitude,Math.min(c.height,40e6)),orientation:{heading:0,pitch:-Math.PI/2,roll:0},duration:.6});});
 viewer.scene.postRender.addEventListener(syncGround);
 geographicLabels();illustrativeSnow();syncWind();sync();
 basicView=window.EarthView;buttons=basicControls.map(b=>b.onclick);
 wrap.classList.add('cesium-ready');
 status.dataset.i18n='engineReady';window.EarthLocale?.apply();
 document.querySelector('[data-zoom-in]').onclick=()=>zoom(.58);
 document.querySelector('[data-zoom-out]').onclick=()=>zoom(1.65);
 document.querySelector('[data-reset]').onclick=()=>{stopAuto();flyToFullEarth(C,viewer);};
 document.querySelector('[data-auto]').onclick=e=>{auto=!auto;e.currentTarget.setAttribute('aria-pressed',String(auto));viewer.scene.requestRender();};
 host.addEventListener('pointerdown',e=>{stopAuto();if(e.pointerType!=='touch'||e.isPrimary)glide=null;},{passive:true});
 // Wheel zoom follows the same centre-anchored path as the buttons: space to buildings and back.
 viewer.scene.screenSpaceCameraController.zoomEventTypes=[C.CameraEventType.RIGHT_DRAG];
 // Two-finger pinch feeds the same glide as the wheel; Cesium keeps two-finger tilt and rotate.
 const touches=new Map();let spread=0;
 const gap=()=>{const [a,b]=[...touches.values()];return Math.hypot(a.x-b.x,a.y-b.y);};
 host.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touches.size===2)spread=gap();},{passive:true});
 host.addEventListener('pointermove',e=>{
  if(!touches.has(e.pointerId))return;touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(touches.size!==2||!spread)return;
  const now=gap();if(now<8)return;
  const ratio=spread/now;spread=now;
  if(Math.abs(Math.log(ratio))>.002){zoom(ratio,true);}
 },{passive:true});
 const lift=e=>{touches.delete(e.pointerId);spread=touches.size===2?gap():0;};
 host.addEventListener('pointerup',lift,{passive:true});host.addEventListener('pointercancel',lift,{passive:true});
 host.addEventListener('wheel',e=>{e.preventDefault();const dy=e.deltaY*(e.deltaMode===1?40:e.deltaMode===2?800:1);if(dy)zoom(Math.exp(Math.max(-360,Math.min(360,dy))*.0024));},{passive:false});
 viewer.clock.onTick.addEventListener(()=>{const now=performance.now();if(auto&&!document.hidden&&!wrap.hidden){viewer.camera.rotate(C.Cartesian3.UNIT_Z,Math.min(80,now-prevTick)*.000014);viewer.scene.requestRender();}prevTick=now;});
 let report;
 function reportPin(coords,title){
  if(report)viewer.entities.remove(report);report=null;
  if(coords)report=window.EarthHorizon(viewer).pin({position:C.Cartesian3.fromDegrees(coords[0],coords[1],2000),point:{pixelSize:13,color:C.Color.GOLD,outlineWidth:2,outlineColor:C.Color.BLACK},label:{text:title.slice(0,68),font:'13px sans-serif',showBackground:true,pixelOffset:new C.Cartesian2(0,-24)}});
  viewer.scene.requestRender();
 }
 document.querySelector('[data-reset]').addEventListener('click',()=>{if(viewer)reportPin()});
 window.EarthView={reportPin,native:true,tilesLoaded:()=>viewer.scene.globe.tilesLoaded,location:locate,street,stage:()=>stage(altitude()),center,redraw:()=>{viewer.resize();viewer.scene.requestRender();},zoomTo:()=>{}};
 document.querySelector('[data-wind-level]')?.addEventListener('change',e=>window.EarthWind?.setLevel(e.target.value));
 document.querySelector('[data-weathermap-field]')?.addEventListener('change',e=>viewer&&window.EarthWeatherMap?.setField(C,viewer,e.target.value));
 document.addEventListener('earth-layer-change',()=>{if(!viewer)return;flow?.sync();const wl=document.querySelector('[data-wind-level]')?.closest('.layer-range');if(wl)wl.hidden=!on('wind');syncSeafloor();void syncOcean();window.EarthHydro?.sync(C,viewer,on);window.EarthGibs?.sync(C,viewer,on);window.EarthSpace?.sync(C,viewer,on);window.EarthTectonics?.sync(C,viewer,on);void window.EarthTsunami?.sync(C,viewer,on('tsunami'));void window.EarthPrem?.sync(on('prem'));void window.EarthGravity?.sync(C,viewer,on('gravity'));window.EarthAlerts?.sync(C,viewer,on);window.EarthEventFilters?.sync(C,viewer,on);void window.EarthCO2?.sync(on('co2'));void window.EarthGlaciers?.sync(C,viewer,on('glaciers'));window.EarthWoa?.sync(C,viewer,on);window.EarthGbif?.sync(C,viewer,on('gbif'));window.EarthGpcp?.sync(C,viewer,on('precipanom'));void window.EarthReefs?.sync(C,viewer,on('reefs'));void window.EarthPermafrost?.sync(C,viewer,on('permafrost'));void window.EarthHistory?.sync(C,viewer,on);window.EarthFuture?.sync(C,viewer,on);window.EarthGeoFuture?.sync(C,viewer,on);window.EarthResearch?.sync(C,viewer,on);window.EarthCme?.sync(C,viewer,on);window.EarthRegional?.sync(C,viewer,on);window.EarthSeaFeatures?.sync(C,viewer,on);window.EarthRaob?.sync(C,viewer,on);window.EarthWorkspace?.sync(C,viewer,on);/* the engine's logo credit is an image-only link: give it an accessible name (P6 sweep) */for(const a of document.querySelectorAll('.cesium-credit-logoContainer a:not([aria-label]),.cesium-widget-credits a:not([aria-label])'))if(!a.textContent.trim())a.setAttribute('aria-label','CesiumJS (globe engine) — opens cesium.com');if(window.EarthStatus)window.EarthStatus.set('quakedepth-status',on('quakedepth')?'Earthquake depth: USGS hypocentre depth, past 24 h M4.5+ feed · red < 70 km, yellow 70–300 km, blue > 300 km · observed':'');syncSky();window.EarthDepthSource?.sync(C,viewer,on('depthsource'));void window.EarthTides?.sync(C,viewer,on('tides'));void window.EarthMetar?.sync(C,viewer,on('metar'));void window.EarthLightning?.sync(C,viewer,on('lightning'));void window.EarthSnow?.sync(C,viewer,on('snow')).then(()=>{for(const l of [cloudLayer,...liveClouds])if(l)viewer.imageryLayers.raiseToTop(l);});{const wr=document.querySelector('[data-weathermap-field]')?.closest('.layer-range');if(wr)wr.hidden=!on('weathermap');}void window.EarthWeatherMap?.sync(C,viewer,on('weathermap')).then(()=>{for(const l of [cloudLayer,...liveClouds,weatherLayer])if(l)viewer.imageryLayers.raiseToTop(l);});void window.EarthWaves?.sync(C,viewer,on('waves')).then(()=>{for(const l of [cloudLayer,...liveClouds,weatherLayer])if(l)viewer.imageryLayers.raiseToTop(l);});if(on('currents'))window.EarthCurrents?.start();else window.EarthCurrents?.stop();currentFlow?.sync();sync();if(surface?.buildings)surface.buildings.show=on('buildings');lastBuildings=0;roads?.show();viewer.scene.requestRender();});document.addEventListener('earth-wind-change',()=>{if(viewer)syncWind()});document.addEventListener('earth-language-change',()=>{if(viewer)sync()});
 weatherTimer=setInterval(()=>{if(viewer&&!document.hidden&&!wrap.hidden){void weather();syncEvents();}},2500);
 document.dispatchEvent(new CustomEvent('earth-layer-change'));
 document.dispatchEvent(new Event('panorae-ready'));
 void loadClouds();void weather();
 }catch(e){console.warn('Earth engine unavailable',e.message);if(viewer&&!viewer.isDestroyed())viewer.destroy();fallback();}
}
void start();
})();
