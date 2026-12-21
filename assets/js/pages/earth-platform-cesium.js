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
const fallback=()=>{host.hidden=true;wrap.classList.remove('cesium-ready');status.dataset.i18n='engineFallback';window.EarthLocale?.apply();};
if(!C||!host||!control){fallback();return;}
let viewer,surface=null,buildings=null,weatherLayer=null,cloudLayer=null,revision=0,weatherBusy=false,auto=false,prevTick=0,placeLabels=[],wind=[],snow=[],natural=[],signature='',windRevision=-1;
const on=name=>control.isOn(name);
function configureBaseEarthScene(C,viewer){
 const {scene}=viewer;
 scene.globe.baseColor=C.Color.fromCssColorString('#074b7a');
 scene.globe.enableLighting=false;
 scene.globe.showGroundAtmosphere=true;
 scene.globe.showWaterEffect=false;
 // Original research setting is .05; use 2 for the public consumer renderer.
 scene.globe.maximumScreenSpaceError=2;
 scene.globe.tileCacheSize=300;
 scene.highDynamicRange=false;scene.fog.enabled=true;
 scene.requestRenderMode=true;scene.maximumRenderTimeChange=0.5;
 viewer.resolutionScale=Math.min(window.devicePixelRatio||1,1.5);
 if(scene.skyAtmosphere)scene.skyAtmosphere.show=true;
 const camera=scene.screenSpaceCameraController;
 // Tilt is allowed for street and building views; the road overlay hides off-nadir.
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
 placeLabels.push({entity,p});
 }
}
function centerPoint(){
 const scene=viewer.scene,px=new C.Cartesian2(scene.canvas.clientWidth/2,scene.canvas.clientHeight/2);
 return scene.globe.pick(viewer.camera.getPickRay(px),scene)||viewer.camera.pickEllipsoid(px,scene.globe.ellipsoid);
}
function center(){
 const point=centerPoint();
 if(point){const pos=C.Cartographic.fromCartesian(point);return {lat:C.Math.toDegrees(pos.latitude),lon:C.Math.toDegrees(pos.longitude),ground:Math.max(0,pos.height)};}
 const pos=viewer.camera.positionCartographic;return {lat:C.Math.toDegrees(pos.latitude),lon:C.Math.toDegrees(pos.longitude),ground:0};
}
// Height above the ground under the camera, for zoom stages and layer fading.
function altitude(){const c=viewer.camera.positionCartographic,g=viewer.scene.globe.getHeight(c);return Math.max(1,c.height-(Number.isFinite(g)?Math.max(0,g):0));}
const STAGES=[[25e6,'stageSpace'],[3.5e6,'stageEarth'],[2.5e5,'stageCountry'],[8000,'stageCity'],[1200,'stageStreet'],[0,'stageBuilding']];
const stage=h=>STAGES.find(([min])=>h>=min)[1];
function stopAuto(){auto=false;document.querySelector('[data-auto]').setAttribute('aria-pressed','false');}
function locate(lat,lon,height=700000){stopAuto();viewer.camera.flyTo({destination:C.Cartesian3.fromDegrees(lon,lat,height),orientation:{heading:0,pitch:-Math.PI/2,roll:0},duration:.75});}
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
function zoom(factor,duration=.55){
 stopAuto();
 const target=centerPoint();
 if(!target){const p=center();const height=Math.max(120,Math.min(72e6,viewer.camera.positionCartographic.height*factor));viewer.camera.setView({destination:C.Cartesian3.fromDegrees(p.lon,p.lat,height),orientation:{heading:0,pitch:-Math.PI/2,roll:0}});viewer.scene.requestRender();return;}
 const range=Math.max(90,Math.min(40e6,C.Cartesian3.distance(viewer.camera.position,target)*factor));
 orbit(target,range,duration);
}
async function street(lat,lon,range=650){
 stopAuto();
 const ground=surface?await surface.heightAt(lat,lon,14).catch(()=>0):0;
 orbit(C.Cartesian3.fromDegrees(lon,lat,ground),range,2.2,0,pitchFor(range,NADIR));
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
async function loadClouds(){
 try{const img=new Image();img.src='assets/img/earth-clouds-2048.jpg';await img.decode();cloudLayer=viewer.imageryLayers.addImageryProvider(await layerImage(img,true));fadeKey='';fadeAtmosphere(altitude());if(weatherLayer)viewer.imageryLayers.raiseToTop(weatherLayer);viewer.scene.requestRender();}catch(_){}
}
async function weather(){
 if(weatherBusy)return;const data=window.EarthWeather?.get();if(!data?.image||data.revision===revision)return;
 weatherBusy=true;try{const provider=await layerImage(data.image);if(weatherLayer)viewer.imageryLayers.remove(weatherLayer,true);weatherLayer=viewer.imageryLayers.addImageryProvider(provider);revision=data.revision;fadeKey='';fadeAtmosphere(altitude());viewer.scene.requestRender();}catch(_){}finally{weatherBusy=false;}
}
// Draw GFS model vectors according to their east/north components and speed.
function syncWind(){
 const data=window.EarthWind?.get();
 if(!data||data.revision===windRevision)return;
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
 for(let lon=-180;lon<180;lon+=18)for(const lat of [-65,-58,58,65])snow.push(viewer.entities.add({show:on('snow'),position:C.Cartesian3.fromDegrees(lon,lat,22000),point:{pixelSize:3,color:C.Color.WHITE.withAlpha(.75),distanceDisplayCondition:new C.DistanceDisplayCondition(900000,50e6)}}));
}
function syncEvents(){
 const eq=control.getQuakes(),events=control.getEvents?.()||{storms:[],volcanoes:[]};
 const next=JSON.stringify([eq.data,events.storms,events.volcanoes,on('earthquakes'),on('storms'),on('volcanoes')]);
 if(next===signature)return;signature=next;for(const e of natural)viewer.entities.remove(e);natural=[];
 function marker(name,lat,lon,color,size){if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return;
 natural.push(viewer.entities.add({position:C.Cartesian3.fromDegrees(lon,lat,32000),name:String(name||''),point:{pixelSize:size,color:C.Color.fromCssColorString(color),outlineColor:C.Color.BLACK,outlineWidth:1,scaleByDistance:new C.NearFarScalar(1e5,1.5,25e6,1)}}));}
 if(on('earthquakes')&&eq.live)for(const q of eq.data)marker(q[3],q[0],q[1],'#ffb656',7+Math.max(0,q[2]-4)*2);
 if(events.live){if(on('storms'))for(const q of events.storms)marker(q[2],q[0],q[1],'#42dafa',14);if(on('volcanoes'))for(const q of events.volcanoes)marker(q[2],q[0],q[1],'#ff6b3f',8);}
 viewer.scene.requestRender();
}
function sync(){
 fadeKey='';if(viewer)fadeAtmosphere(altitude());
 for(const {entity,p} of placeLabels){entity.show=on('labels');entity.label.text=window.EarthLocale.place(p.name);}
 for(const e of wind)e.show=on('wind');for(const e of snow)e.show=on('snow');
 syncEvents();viewer.scene.requestRender();
}
let fadeKey='',lastBuildings=0;
// Weather textures belong to the planetary view; they fade out before cities.
function fadeAtmosphere(h){
 const f=Math.max(0,Math.min(1,(h-6e5)/(3.5e6-6e5)));
 const hide=!weatherLayer||!on('rain')||f===0;if(legend.hidden!==hide)legend.hidden=hide;
 const key=f.toFixed(2)+on('clouds')+on('rain')+!!cloudLayer+!!weatherLayer;if(key===fadeKey)return;fadeKey=key;
 if(cloudLayer){cloudLayer.alpha=.62*f;cloudLayer.show=on('clouds')&&f>0;}
 if(weatherLayer){weatherLayer.alpha=.98*f;weatherLayer.show=on('rain')&&f>0;}
}
function syncGround(){
 if(wrap.hidden)return;
 const camera=viewer.camera,h=viewer.scene.canvas.clientHeight;
 if(!h)return;
 const alt=altitude(),c=center();
 fadeAtmosphere(alt);
 wrap.dataset.stage=stage(alt);
 if(window.EarthView)window.EarthView.altitude=alt;
 const now=performance.now();
 if(buildings&&now-lastBuildings>400){lastBuildings=now;buildings.update(c.lat,c.lon,alt);}
 const render=window.EarthVectorMap?.syncDetail;
 if(!render)return;
 const nadir=Math.abs(C.Math.toDegrees(camera.pitch)+90)<6;
 const metersPerPixel=2*Math.max(1,camera.positionCartographic.height-c.ground)*Math.tan(camera.frustum.fovy/2)/h;
 render({...c,metersPerPixel,bearing:C.Math.toDegrees(camera.heading),enabled:on('roads')&&nadir});
}
async function start(){
 try{
 host.hidden=false;
 // No default ion imagery, geocoder or geolocation; ion only with an Owner token.
 viewer=new C.CesiumWidget(host,{baseLayer:false,terrainProvider:new C.EllipsoidTerrainProvider(),skyBox:false,contextOptions:{webgl:{alpha:true}},requestRenderMode:true,showRenderLoopErrors:false});
 viewer.scene.backgroundColor=C.Color.TRANSPARENT;
 configureBaseEarthScene(C,viewer);
 viewer.imageryLayers.add(await createCleanGlobalReliefLayer(C));
 const planet=await C.SingleTileImageryProvider.fromUrl('assets/img/earth-day-2048.jpg',{credit:'NASA/NOAA Earth imagery'});
 viewer.imageryLayers.addImageryProvider(planet);
 surface=await window.EarthSurface.install(C,viewer,window.SERCLE_EARTH_ION||'');
 wrap.dataset.surface=surface.kind;
 if(!surface.buildings&&window.EarthBuildings)buildings=window.EarthBuildings(C,viewer,surface.heightAt,()=>on('buildings'));
 viewer.scene.globe.tileLoadProgressEvent.addEventListener(()=>viewer.scene.requestRender());
 // Layout settles after the widget is created; repaint whenever the stage size changes.
 new ResizeObserver(()=>{if(!viewer.isDestroyed()){viewer.resize();viewer.scene.requestRender();}}).observe(host);
 // A failed building batch must not stop the globe: drop buildings and resume.
 viewer.scene.renderError.addEventListener((_,e)=>{console.warn('Earth render error',e?.message);buildings?.disable();buildings=null;if(!viewer.isDestroyed())viewer.useDefaultRenderLoop=true;});
 flyToFullEarth(C,viewer,0);
 // Above country scale keep the planet centred: an oblique camera zoomed out would face empty space.
 viewer.camera.moveEnd.addEventListener(()=>{const cam=viewer.camera,c=cam.positionCartographic;if(c.height>1.5e6&&Math.abs(C.Math.toDegrees(cam.pitch)+90)>3)cam.flyTo({destination:C.Cartesian3.fromRadians(c.longitude,c.latitude,Math.min(c.height,40e6)),orientation:{heading:0,pitch:-Math.PI/2,roll:0},duration:.6});});
 viewer.scene.postRender.addEventListener(syncGround);
 geographicLabels();illustrativeSnow();syncWind();sync();
 wrap.classList.add('cesium-ready');
 status.dataset.i18n='engineReady';window.EarthLocale?.apply();
 document.querySelector('[data-zoom-in]').onclick=()=>zoom(.58);
 document.querySelector('[data-zoom-out]').onclick=()=>zoom(1.65);
 document.querySelector('[data-reset]').onclick=()=>{stopAuto();flyToFullEarth(C,viewer);};
 document.querySelector('[data-auto]').onclick=e=>{auto=!auto;e.currentTarget.setAttribute('aria-pressed',String(auto));viewer.scene.requestRender();};
 host.addEventListener('pointerdown',stopAuto,{passive:true});
 // Wheel zoom follows the same centre-anchored path as the buttons: space to buildings and back.
 viewer.scene.screenSpaceCameraController.zoomEventTypes=[C.CameraEventType.RIGHT_DRAG,C.CameraEventType.PINCH];
 host.addEventListener('wheel',e=>{e.preventDefault();const dy=e.deltaY*(e.deltaMode===1?40:e.deltaMode===2?800:1);if(dy)zoom(Math.exp(Math.max(-360,Math.min(360,dy))*.0019),.28);},{passive:false});
 viewer.clock.onTick.addEventListener(()=>{const now=performance.now();if(auto&&!document.hidden&&!wrap.hidden){viewer.camera.rotate(C.Cartesian3.UNIT_Z,Math.min(80,now-prevTick)*.000014);viewer.scene.requestRender();}prevTick=now;});
 window.EarthView={native:true,tilesLoaded:()=>viewer.scene.globe.tilesLoaded,location:locate,street,stage:()=>stage(altitude()),center,redraw:()=>{viewer.resize();viewer.scene.requestRender();},zoomTo:()=>{}};
 document.addEventListener('earth-layer-change',()=>{sync();if(surface?.buildings)surface.buildings.show=on('buildings');if(buildings){lastBuildings=0;}});document.addEventListener('earth-wind-change',syncWind);document.addEventListener('earth-language-change',sync);
 setInterval(()=>{if(!document.hidden&&!wrap.hidden){void weather();syncEvents();}},2500);
 void loadClouds();void weather();
 }catch(e){console.warn('Earth engine unavailable',e.message);if(viewer&&!viewer.isDestroyed())viewer.destroy();fallback();}
}
void start();
})();
