/* Earth location query: click (or tap) any point for coordinates, elevation or depth, datum and
   sources; the cursor readout follows the pointer. Values come only from the named sources;
   anything without a reliable source shows "Not available". */
(function(){
'use strict';
// Officially surveyed summit heights (assets/data/earth/summits.json), shown within 1.5 km of a summit
// beside the DEM value, which is a grid-cell value and reads low on sharp peaks.
let summits=[];fetch('assets/data/earth/summits.json',{credentials:'omit'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&Array.isArray(j.summits))summits=j.summits;}).catch(()=>{});
// Measured deepest points (assets/data/earth/deeps.json): multibeam survey depths of the deepest places, shown within
// 1.5 km beside the grid depth, which averages a narrow trench floor and reads shallower.
let deeps=[];fetch('assets/data/earth/deeps.json',{credentials:'omit'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&Array.isArray(j.deeps))deeps=j.deeps;}).catch(()=>{});
// NGU seamount summits (assets/data/earth/seamounts-ngu.json, Dolan et al. 2025, NLOD 2.0): grid-analysis summit depth with
// NGU's data-quality class (share of directly measured data within 20 km, GEBCO TID), shown within 1.5 km of a peak.
let seamounts=[];fetch('assets/data/earth/seamounts-ngu.json',{credentials:'omit'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&Array.isArray(j.peaks))seamounts=j.peaks;}).catch(()=>{});
function nearSeamount(lat,lon){const D=Math.PI/180;let best=null,bd=1.5;for(const s of seamounts){const d=6371*Math.acos(Math.min(1,Math.sin(lat*D)*Math.sin(s[1]*D)+Math.cos(lat*D)*Math.cos(s[1]*D)*Math.cos((lon-s[2])*D)));if(d<=bd){bd=d;best=s;}}return best;}
function nearDeep(lat,lon){const D=Math.PI/180;let best=null,bd=1.5;for(const s of deeps){const d=6371*Math.acos(Math.min(1,Math.sin(lat*D)*Math.sin(s[1]*D)+Math.cos(lat*D)*Math.cos(s[1]*D)*Math.cos((lon-s[2])*D)));if(d<=bd){bd=d;best=s;}}return best;}
function nearSummit(lat,lon){const D=Math.PI/180;let best=null,bd=1.5;for(const s of summits){const d=6371*Math.acos(Math.min(1,Math.sin(lat*D)*Math.sin(s[1]*D)+Math.cos(lat*D)*Math.cos(s[1]*D)*Math.cos((lon-s[2])*D)));if(d<=bd){bd=d;best=s;}}return best;}
// NOAA NCEI DEM Global Mosaic: ETOPO 2022 (15 arc-seconds) worldwide, finer NOAA coastal DEMs
// where they exist. Public domain. One request per click, never on pointer move.
const NOAA='https://gis.ngdc.noaa.gov/arcgis/rest/services/DEM_mosaics/DEM_global_mosaic/ImageServer/identify';
const GMRT='https://www.gmrt.org/services/PointServer';  // GMRT synthesis (LDEO, CC BY 4.0): multibeam where surveyed
const GPM_COLORMAP='https://gibs.earthdata.nasa.gov/colormaps/v1.3/GPM_Precipitation_Rate.xml';
let gpmColormap=null;
window.EarthQuery=function(C,viewer,host,surface){
 const t=(k,...a)=>window.EarthLocale?.t(k,...a)||k;
 const fmt=(v,d=0)=>Number.isFinite(v)?v.toLocaleString(window.EarthLocale?.language?.()||'en',{maximumFractionDigits:d,minimumFractionDigits:d}):'—';
 const coord=(v,pos,neg)=>Math.abs(v).toFixed(5)+'° '+(v>=0?pos:neg);
 host.__earthQuery?.destroy();
 const panel=document.createElement('section');panel.className='earth-query';panel.hidden=true;panel.setAttribute('aria-live','polite');
 const cursor=document.createElement('div');cursor.className='earth-cursor';cursor.hidden=true;
 host.parentElement.append(panel,cursor);
 let marker=null,seq=0,last=null;
 function pick(x,y){
  const r=host.getBoundingClientRect(),pos=new C.Cartesian2(x-r.left,y-r.top);
  const ray=viewer.camera.getPickRay(pos);if(!ray)return null;
  const p=viewer.scene.globe.pick(ray,viewer.scene)||viewer.camera.pickEllipsoid(pos);
  if(!p)return null;
  const c=C.Cartographic.fromCartesian(p);
  return {lat:C.Math.toDegrees(c.latitude),lon:C.Math.toDegrees(c.longitude),h:c.height,position:p};
 }
 function row(dl,label,value,note){
  const dt=document.createElement('dt');dt.textContent=label;
  const dd=document.createElement('dd');dd.textContent=value;
  if(note){const s=document.createElement('small');s.textContent=note;dd.append(s);}
  dl.append(dt,dd);
 }
 function solarTime(lon){
  const now=new Date(),m=(now.getUTCHours()*60+now.getUTCMinutes()+lon*4+1440)%1440;
  return String(Math.floor(m/60)).padStart(2,'0')+':'+String(Math.floor(m%60)).padStart(2,'0');
 }
 // Inside a lake outline, or the Caspian Sea (an inland sea whose surface is not sea level).
 // Natural Earth "lakes" that are coastal lagoons open to the sea: surface at sea level.
 const SEA_LAGOON=['Lake Kaliningradskiy Zaliv','Lake Laguna Madre','Lake Syvash'];
 const inland=f=>!!f&&f.ref==='shape'&&f.km===0&&(f.cls==='lake'||(f.cls==='sea'&&/^Caspian/.test(f.en||'')));
 function describe(r,label){
  if(!r||r.kind==='none')return [label,t('qUnavailable')];
  if(r.kind==='ocean')return [t('qDepth'),fmt(r.depth)+' m',t('qSeabed')+' '+fmt(r.seabed)+' m'];
  if(r.kind==='below-sea-land')return [t('qElevation'),fmt(r.elevation)+' m',t('qBelowSea')];
  return [t('qElevation'),fmt(r.elevation)+' m'];
 }
 // Chart datums (IGLD 1985 Low Water Datum, NOAA) of the Great Lakes, with boxes around each lake; St. Clair before
 // Erie, Erie and Ontario before Huron (Huron's box reaches 79.6 W, over western Lake Ontario; Huron has no water
 // there south of Georgian Bay, 44.45 N). Michigan and Huron share one level (176.0 m).
 const LAKE_DATUM=[['St. Clair',174.4,42.25,42.75,-82.95,-82.38],['Superior',183.2,46.35,49.05,-92.3,-84.3],['Erie',173.5,41.3,42.95,-83.7,-78.8],['Michigan',176.0,41.55,46.1,-88.1,-84.7],['Ontario',74.2,43.15,44.3,-79.9,-76.0],['Huron',176.0,42.95,46.4,-84.8,-79.6]];
 const lakeDatum=(lat,lon)=>LAKE_DATUM.find(d=>lat>=d[2]&&lat<=d[3]&&lon>=d[4]&&lon<=d[5])||null;
 async function noaa(lat,lon){
  // Source items only (no overviews), finest first, so the catalog item named is the one that gave the value.
  // IBCAO (Arctic, 100 m) covers north of 64 N; south of that its edge cells can win on resolution with
  // wrong land heights (Denali 63.07 N: IBCAO 5,257 m vs USGS 3DEP 6,147 m), so it is not used there.
  const where='Category=1'+(lat<64?" AND Name NOT LIKE 'ibcao%'":'');
  const rule=encodeURIComponent(JSON.stringify({mosaicMethod:'esriMosaicAttribute',sortField:'LowPS',sortValue:'0',ascending:true,where}));
  const u=NOAA+'?geometry='+lon.toFixed(6)+','+lat.toFixed(6)+'&geometryType=esriGeometryPoint&sr=4326&returnGeometry=false&returnCatalogItems=true&f=json&mosaicRule='+rule;
  const r=await fetch(u,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error('noaa '+r.status);
  const j=await r.json(),raw=j.value;if(raw===''||raw==null)return null;
  // The item that gave the value is the first one (finest first) with data at the point; an item listed first can have
  // no data there (CRM over eastern Lake Ontario, the lake-datum grid over the Niagara River).
  const items=j.catalogItems?.features||[],vals=j.properties?.Values||[];const has=i=>vals[i]!=null&&vals[i]!==''&&Number.isFinite(Number(vals[i]));
  let k=items.findIndex((f,i)=>has(i));let v=k>=0?Number(vals[k]):Number(raw),a=(k>=0?items[k]:items[0])?.attributes||{};
  // no per-item values: a lake-datum first item may not be the one that gave the mosaic value, so it cannot be converted
  if(k<0&&/^greatlakes_lakedatum/i.test(a.Name||''))return null;
  // greatlakes_lakedatum is relative to the lake's chart datum: add it; with no known lake use the next item with data.
  let lake=null;
  if(/^greatlakes_lakedatum/i.test(a.Name||'')){const L=lakeDatum(lat,lon);
   if(L){v=L[1]+v;lake=L[1];}
   else{k=items.findIndex((f,i)=>i>k&&has(i)&&!/^greatlakes_lakedatum/i.test(f.attributes?.Name||''));if(k<0)return null;v=Number(vals[k]);a=items[k].attributes||{};}}
  if(!(Number.isFinite(v)&&Math.abs(v)<12000))return null;
  const ps=Number(a.LowPS);
  return {v,source:String(a.Name||'DEM Global Mosaic').replace(/\.tiff?$/i,''),cell:Number.isFinite(ps)?ps*111320:null,lakeDatum:lake};  // north-south cell size
 }
 // Sea-floor depth from the GMRT synthesis: the highest-resolution data at the point (ship multibeam where
 // surveyed, otherwise GEBCO), so narrow trench floors are not smoothed away by a 15-arc-second cell.
 async function gmrt(lat,lon){
  const r=await fetch(GMRT+'?latitude='+lat.toFixed(5)+'&longitude='+lon.toFixed(5)+'&format=json',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error('gmrt '+r.status);
  const j=await r.json();
  const number=v=>typeof v==='number'||(typeof v==='string'&&v.trim())?Number(v):NaN;
  if(!(Math.abs(number(j?.latitude)-lat)<=.00001&&Math.abs(number(j?.longitude)-lon)<=.00001))return null;
  const v=number(j.elevation);
  return Number.isFinite(v)&&v<0&&v>-12000?-v:null;  // depth in metres; land points get no row
 }
 // Observed precipitation: the IMERG tile pixel under the point (z6), read back through the
 // published GIBS colour map. Same image the rain layer shows; no interpolation.
 // RGBA of the pixel under a point in a GIBS Web Mercator tile (no interpolation).
 async function pixel(template,lat,lon,z){
  // Web Mercator tiles stop at ±85.0511°; beyond that there is no pixel for this point.
  if(Math.abs(lat)>85.0511)throw Error('outside tile coverage');
  const E=window.EarthElevationCore,tile=E.tileXY(lat,lon,z);
  const r=await fetch(template.replace('{z}',z).replace('{x}',tile.x).replace('{y}',tile.y),{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error('tile '+r.status);
  const bmp=await createImageBitmap(await r.blob());
  const c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(bmp,0,0);
  const s=bmp.width/256;
  return ctx.getImageData(Math.min(bmp.width-1,Math.floor(tile.px*s)),Math.min(bmp.height-1,Math.floor(tile.py*s)),1,1).data;
 }
 async function observed(lat,lon){
  const w=window.EarthWeather?.get(),K=window.EarthCloudsCore,E=window.EarthElevationCore;
  if(!w?.template||!K||!E)return null;
  const opt={credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)};
  if(!gpmColormap)gpmColormap=fetch(GPM_COLORMAP,opt).then(r=>r.ok?r.text():Promise.reject(Error('colormap'))).then(K.parsePrecipColormap).catch(e=>{gpmColormap=null;throw e;});
  const cm=await gpmColormap,d=await pixel(w.template,lat,lon,6),v=K.precipFromPixel(cm,d[0],d[1],d[2],d[3]);
  return v?{...v,time:w.stamp}:null;
 }
 // Terrain Tiles are wrong in the ocean near 180 deg and read 0 where deep-ocean tiles are missing: label the reading when the NOAA NCEI reference disagrees.
function tileSuspect(state){
 const q=state.local?.elevation,ref=state.reference;if(!Number.isFinite(q)||!Number.isFinite(ref)||ref>=0)return false;
 const d=Math.abs(ref-q);if(!(d>Math.max(25,Math.abs(q)*.02)))return false;
 return Math.abs(state.lon)>=179.5||(q===0&&ref<=-50);
}
// layer on/off as the runtime checkbox says; render() needs it too (it was only defined inside query(), so a panel
// row guarded by layer() threw 'layer is not defined' - found by the EARTH-PRO-001 P6.1 control sweep)
const layer=k=>!!document.querySelector('[data-layer="'+k+'"]')?.checked;
function render(state){
  last=state;panel.replaceChildren();
  const head=document.createElement('header');
  const h=document.createElement('h3');h.textContent=t('qTitle');
  const close=document.createElement('button');close.type='button';close.className='earth-query-close';close.textContent='×';close.setAttribute('aria-label',t('qClose'));close.onclick=hide;
  head.append(h,close);panel.append(head);
  const dl=document.createElement('dl');
  row(dl,t('latitude'),coord(state.lat,'N','S'));
  row(dl,t('longitude'),coord(state.lon,'E','W'));
  const wind=window.EarthWindReadout?.(state);
  if(wind)row(dl,wind.title,[wind.value,wind.dir].filter(Boolean).join(' · '),wind.note);
  const ref=state.reference;
  // Land or sea: terrain tiles when they answered; else GEBCO TID 0 (land) or a measured TID (sea; TID 40 also marks land below sea level), the reference above sea level,
  // then a Natural Earth outline the point lies inside. Inland water is water. No evidence -> null (unknown), never a guess.
  const inShape=f=>!!f&&f.ref==='shape'&&f.km===0,dsc=state.depthSource?state.depthSource.code:undefined,seaShape=inShape(state.feature)&&['sea','ocean','undersea'].includes(state.feature.cls);
  // Tiles still loading: undecided (no sea rows, no unknown row) so nothing appears and then disappears. Measured soundings with the
  // surface reference 10 m or more above sea level are inland water (a lake missing from the outline data).
  const surfaceKind=inland(state.feature)?'water':state.local===undefined?null:state.local?((state.local.kind==='land'||state.local.kind==='below-sea-land')?'land':'sea'):dsc===0?'land':state.depthSource&&state.depthSource.measured?(Number.isFinite(ref)&&ref>=10?'water':'sea'):(Number.isFinite(ref)&&ref>0)?(seaShape?null:'land')
   :seaShape?'sea':inShape(state.feature)&&['land','island','group','range','canyon'].includes(state.feature.cls)?'land':null;
  const knownLand=surfaceKind==='land',seaRows=surfaceKind==='sea'||surfaceKind==='water';
  if(ref===undefined)row(dl,t('qAuthoritative'),t('qLoading'));
  else if(ref===null)row(dl,t('qAuthoritative'),t('qUnavailable'),'NOAA NCEI DEM Global Mosaic');
  else if(state.refLake!=null)row(dl,t('qLakeBed'),fmt(ref)+' m',t('qLakeDatum',fmt(state.refLake,1),fmt(state.refLake-ref))+' · NOAA NCEI DEM Global Mosaic · '+state.refSource+(state.refCell?' · '+t('qGrid')+' ≈ '+fmt(state.refCell)+' m':''));
  else if(inland(state.feature))row(dl,t('qInlandWater'),fmt(ref)+' m',t('qInlandNote',state.feature.name)+' · NOAA NCEI DEM Global Mosaic · '+(state.refSource||'')+(state.refCell?' · '+t('qGrid')+' ≈ '+fmt(state.refCell)+' m':''));
  else {const [l,v,n]=describe(window.EarthElevationCore.classify(ref,state.local?.ocean??null),t('qElevation'));row(dl,l,v,(n?n+' · ':'')+'NOAA NCEI DEM Global Mosaic · '+(state.refSource||'')+(/mhw/i.test(state.refSource||'')?' · '+t('qMhwDatum'):'')+(state.refCell?' · '+t('qGrid')+' ≈ '+fmt(state.refCell)+' m':'')+(()=>{const q=state.local?.elevation,d=Number.isFinite(q)?ref-q:NaN;return Number.isFinite(d)&&Math.abs(d)>Math.max(25,Math.abs(q)*.02)?' · '+t('qSourcesDiffer')+' '+(d>0?'+':'')+fmt(d)+' m':'';})());}
  if(state.local?.ocean===true)row(dl,inland(state.feature)?t('qInlandMultibeam'):t('qMultibeam'),state.gmrt===undefined?t('qLoading'):state.gmrt===null?t('qUnavailable'):fmt(inland(state.feature)?-state.gmrt:state.gmrt)+' m','GMRT (LDEO) · '+t('qMultibeamNote')+' · CC BY 4.0');
  if(!state.feature&&state.featureFailed)row(dl,t('qFeature'),t('qUnavailable'),'Natural Earth');
  {const onLand=state.local?(state.local.kind==='land'||state.local.kind==='below-sea-land'):knownLand,F=state.feature;let f=F&&F.cls==='undersea'&&onLand?F.land:F;
   // An island group (hull over sea) is shown only on land, where nothing more specific than a sea matched.
   // On land a sea or ocean is not the feature of the click (review earth-056: coarse marine polygons cover coastal cities).
   if(onLand&&(!f||f.cls==='sea'||f.cls==='ocean'))f=F&&F.group||null;if(f&&f.cls==='group'&&!onLand)f=null;if(f)row(dl,t('qFeature'),f.name,(f.kind?t('qLand'+f.kind):t('qFeat'+f.cls[0].toUpperCase()+f.cls.slice(1)))+' · '+(f.ref==='shape'?(f.km<0.05?t('qFeatInside'):t('qFeatFromShape',fmt(f.km,f.km<10?1:0))):t('qFeatAway',fmt(f.km,f.km<10?1:0)))+' · '+(f.cls==='undersea'?'IHO-IOC GEBCO':'Natural Earth'+(f.wd?' · Wikidata':'')));}
  // Summit authority note in the user's language: the three regular templates are rebuilt from locale strings with the
  // point number, accuracy, list date and row copied from the stored note; anything else is shown as stored.
  const smNote=n=>{let m=n.match(/^Kartverket trig point (\S+) on the top \(NN2000; stated ±([\d.]+) m; (theodolite and tape|theodolite and EDM|levelling|static GNSS|unknown method); (bolt height|height at the foot of the cairn)\)$/);
   if(m)return t('qKvNote',m[1],m[2],t({'theodolite and tape':'qMTape','theodolite and EDM':'qMEdm','levelling':'qMLevel','static GNSS':'qMGnss','unknown method':'qMUnknown'}[m[3]]),t(m[4]==='bolt height'?'qRefBolt':'qRefCairn'));
   m=n.match(/^swisstopo swissNAMES3D (\d{4}) \((main|alpine) summit, LN02, metre\)$/);if(m)return t('qChNote',m[1],t(m[2]==='main'?'qChMain':'qChAlpine'));
   m=n.match(/^Geospatial Information Authority of Japan \(GSI\), ([\d,]+)-mountain list (\d{4}-\d\d-\d\d), row (\d+) \((triangulation point|spot height|measured point), metre(; kanji not encodable in the Shift_JIS CSV restored)?\)$/);
   if(m)return t('qGsiNote',m[1],m[2],m[3],t({'triangulation point':'qGsiTri','spot height':'qGsiSpot','measured point':'qGsiMeas'}[m[4]]),m[5]?t('qGsiKanji'):'');
   return n;};
  {const sm=nearSummit(state.lat,state.lon);if(sm)row(dl,t('qSurveyed'),fmt(sm[3],Math.min(3,(String(sm[3]).split('.')[1]||'').length))+' m',sm[0]+' · '+smNote(sm[4])+' · '+t('qSurveyedNote'));}
  {const dp=nearDeep(state.lat,state.lon);if(dp)row(dl,t('qDeep'),fmt(dp[3])+' ± '+fmt(dp[4])+' m',dp[0]+' · '+dp[5]+' · '+t('qDeepNote'));}
  {const sm=nearSeamount(state.lat,state.lon);if(sm)row(dl,t('qSeamount'),fmt(sm[3])+' m',(sm[6]?sm[6]+' · ':'')+t('qRelHeight')+' '+fmt(sm[4])+' m'+({dd:1,di:1,ii:1}[sm[5]]?' · '+t({dd:'qSmDd',di:'qSmDi',ii:'qSmIi'}[sm[5]]):'')+' · NGU, Dolan et al. 2025 (NLOD 2.0) · '+t('qSeamountNote'));}
  if(!state.local&&state.localFailed){row(dl,t('qLocalPreview'),t('qUnavailable'),'Terrain Tiles ('+t('qOpenData')+')');row(dl,t('qEllipsoid'),t('qUnavailable'),'EGM96 · Terrain Tiles ('+t('qOpenData')+')');}
  if(!state.local&&state.localFailed&&surfaceKind===null&&state.depthSource!==undefined&&state.feature!==undefined&&state.reference!==undefined)row(dl,t('qSurfaceKind'),t('qUnknown'),t('qSurfaceNote'));
  if(state.local){const iwl=inland(state.feature)&&Number.isFinite(state.local.elevation);const [l,v,n]=iwl?[null,fmt(state.local.elevation)+' m',t('qInlandWater')]:describe(state.local,t('qElevation'));row(dl,t('qLocalPreview'),v,(n?n+' · ':'')+'Terrain Tiles ('+t('qOpenData')+') · '+fmt(state.local.resolution)+' m '+t('qTileSpacing')+(tileSuspect(state)?' · '+t('qTileSeam'):''));}
  if(state.local&&Number.isFinite(ref??state.local.elevation)){
   // Over a Great Lake (chart datum known) the water surface is the chart datum unless the sea floor is shown.
   const lake=state.refLake!=null&&!surface.seafloor(),iw=!lake&&inland(state.feature),lagoon=iw&&!surface.seafloor()&&SEA_LAGOON.includes(state.feature.en);
   // Inland water without a known surface level: the height of the grid value, said so (not 0 m for the Caspian).
   const H=iw?(lagoon?0:(ref??state.local.elevation)):lake?state.refLake:state.local.kind==='ocean'&&!surface.seafloor()?0:(ref??state.local.elevation);
   row(dl,t('qEllipsoid'),fmt(H+state.local.geoid,1)+' m',(lake?t('qLakeLevel',fmt(state.refLake,1))+' · ':lagoon?t('qLagoonLevel')+' · ':iw?t('qInlandH')+' · ':'')+'EGM96 N = '+fmt(state.local.geoid,1)+' m (1° '+t('qGridNote')+', ±2 m '+t('qTypical')+')');
  }
  row(dl,t('qUtc'),new Date().toISOString().slice(11,16));
  row(dl,t('qSolar'),solarTime(state.lon));
  const m=state.model;
  if(m===undefined)row(dl,t('qWeather'),t('qLoading'));
  else if(!m)row(dl,t('qWeather'),t('qUnavailable'),'NOAA GFS');
  else{
   const W=window.EarthWindCore.speedDirection(m.u,m.v);
   const gfs='NOAA GFS · '+t('qForecast')+' · '+m.time.slice(0,16).replace('T',' ')+' UTC'+(m.between?' ('+t('qLinearBetween',m.between[0].slice(11,16),m.between[1].slice(11,16))+')':'')+' · '+t('qGridNote')+' '+m.lat.toFixed(1)+'°, '+m.lon.toFixed(1)+'°';
   row(dl,t('qTempHum'),fmt(m.temperature,1)+' °C · '+fmt(m.humidity)+' % RH',gfs);
   if(!wind?.available||window.EarthWind.level()!==10)row(dl,t('qWind'),fmt(W.speed,1)+' m/s'+(Number.isFinite(W.from)?' · '+window.EarthWindCore.compass(W.from)+' ('+fmt(W.from)+'°)':''),gfs+' · 10 m');
   row(dl,t('qPressure'),fmt(m.pressure,1)+' hPa · '+fmt(m.precipitation,1)+' mm/h',gfs);
  }
  const o=state.observed;
  if(o===undefined)row(dl,t('qPrecipObs'),t('qLoading'));
  else if(!o)row(dl,t('qPrecipObs'),t('qUnavailable'),'NASA GPM IMERG');
  else row(dl,t('qPrecipObs'),o.phase==='none'?t('qPrecipNone'):fmt(o.rate,o.rate<1?2:1)+' mm/h · '+t(o.phase==='snow'?'qSnow':'qRain'),'NASA GPM IMERG early run · '+String(o.time).slice(0,16).replace('T',' ')+' UTC'+(Math.abs(state.lat)>60?' · '+t('qPrecipPolar'):''));
  const cur=window.EarthCurrents?.point(state.lat,state.lon);
  if(!cur&&window.EarthCurrents?.failed?.()&&seaRows)row(dl,t('qCurrent'),t('qUnavailable'),'NOAA AOML');
  if(cur)row(dl,t('qCurrent'),fmt(cur.speed,2)+' m/s · '+t('qToward')+' '+window.EarthWindCore.compass(cur.to)+' ('+fmt(cur.to)+'°)','NOAA AOML '+t('qGeostrophic')+' · '+t('qAnalysis')+' '+cur.time.slice(0,10)+' UTC · 1° '+t('qGridNote'));
  const td=state.tide;
  if(td?.failed)row(dl,t('qTideObs'),t('qUnavailable'),'NOAA CO-OPS');
  else if(td?.unavailable)row(dl,t('qTideObs'),t('qUnavailable'),'NOAA CO-OPS '+td.name+' ('+td.id+', '+fmt(td.km,0)+' km)');
  else if(td){const when=s=>s.slice(11,16)+' UTC';
   row(dl,t('qTideObs'),fmt(td.observed.v,2)+' m ('+td.datum+')',t('qObserved')+' · NOAA CO-OPS '+td.name+' ('+td.id+', '+fmt(td.km,0)+' km) · '+td.observed.t.slice(0,10)+' '+when(td.observed.t)+' · '+td.observed.quality);
   if(td.predicted)row(dl,t('qTidePred'),fmt(td.predicted.v,2)+' m · '+t('qResidual')+' '+(td.residual>=0?'+':'')+fmt(td.residual,2)+' m',t('qPrediction')+' · NOAA CO-OPS · '+when(td.predicted.t));
   if(td.next.length)row(dl,t('qTideNext'),td.next.map(p=>(p.type==='H'?t('qHigh'):t('qLow'))+' '+when(p.t)+' '+fmt(p.v,2)+' m').join(' · '),t('qPrediction')+' · NOAA CO-OPS');}
  const ug=state.uhslc;
  if(ug?.failed)row(dl,t('qSeaLevelGauge'),t('qUnavailable'),'UHSLC');
  else if(ug){const age=Math.round((Date.now()-Date.parse(ug.last.t))/3600000);
   row(dl,t('qSeaLevelGauge'),fmt(ug.last.obs,2)+' m (MLLW)'+(ug.last.pred!==null?' · '+t('qTidePred')+' '+fmt(ug.last.pred,2)+' m · '+t('qResidual')+' '+(ug.last.res>=0?'+':'')+fmt(ug.last.res,2)+' m':''),t('qObserved')+' · UHSLC near-real-time · '+ug.name+' ('+ug.id+', '+fmt(ug.km,0)+' km) · '+ug.last.t.slice(0,10)+' '+ug.last.t.slice(11,16)+' UTC · '+age+' h '+t('qAgo'));}
  const sl=state.sla;
  if(sl?.failed)row(dl,t('qSla'),t('qUnavailable'),'NOAA/NESDIS altimetry');
  else if(sl){const days=Math.round((Date.now()-Date.parse(sl.time))/86400000);
   row(dl,t('qSla'),(sl.sla>=0?'+':'')+fmt(sl.sla,2)+' m',t('qObserved')+' · NOAA/NESDIS multi-mission altimetry · '+sl.time.slice(0,10)+' ('+days+' d '+t('qAgo')+') · 0.25° '+t('qCell')+' '+fmt(sl.lat,3)+'°, '+fmt(sl.lon,3)+'°');}
  const wx=state.station;
  if(wx?.failed)row(dl,t('qStationWx'),t('qUnavailable'),'NOAA CO-OPS');
  else if(wx){
   const src=x=>t('qObserved')+' · NOAA CO-OPS '+wx.name+' ('+wx.id+', '+fmt(wx.km,0)+' km) · '+x.t.slice(0,10)+' '+x.t.slice(11,16)+' UTC';
   // Humidity keeps the sensor's 0.1 % (99.9 must not read as saturated 100 %). A value observed at a
   // different time from the first one gets its own UTC time in the note, so none sits under another's time.
   const first=wx.airTemp||wx.humidity||wx.pressure;
   const parts=[wx.airTemp&&fmt(wx.airTemp.v,1)+' °C',wx.humidity&&fmt(wx.humidity.v,1)+' % RH',wx.pressure&&fmt(wx.pressure.v,1)+' hPa'].filter(Boolean);
   const other=[[wx.humidity,'% RH'],[wx.pressure,'hPa']].filter(([x])=>x&&first&&x.t!==first.t).map(([x,u])=>u+' '+x.t.slice(0,10)+' '+x.t.slice(11,16)+' UTC').join(' · ');
   row(dl,t('qStationWx'),parts.length?parts.join(' · '):t('qUnavailable'),first?src(first)+(other?' · '+other:''):'NOAA CO-OPS '+wx.name+' ('+wx.id+', '+fmt(wx.km,0)+' km)');
   if(wx.wind)row(dl,t('qStationWind'),fmt(wx.wind.speed,1)+' m/s'+(Number.isFinite(wx.wind.from)?' · '+window.EarthWindCore.compass(wx.wind.from)+' ('+fmt(wx.wind.from)+'°)':'')+(wx.wind.gust!==null?' · '+t('qGust')+' '+fmt(wx.wind.gust,1)+' m/s':''),src(wx.wind));
   if(wx.vis)row(dl,t('qVisibility'),wx.visibility?(wx.visibility.atLimit?'≥ 10 km ('+t('qSensorLimit')+')':fmt(wx.visibility.v,2)+' km'):t('qUnavailable'),wx.visibility?src(wx.visibility):'NOAA CO-OPS');
  }
  const lt=state.lightning;
  if(lt?.failed&&lt.source!=='li')row(dl,t('qLightning'),t('qUnavailable'),'NOAA GOES GLM');
  else if(lt?.source==='li')row(dl,t('qLightning'),lt.failed?t('qUnavailable'):lt.seen?t('qLightningSeen'):t('qLightningNone'),(lt.failed?'':t('qObserved')+' · ')+'EUMETSAT MTG Lightning Imager'+(lt.from?' · '+lt.from.slice(11,16)+'–'+lt.to.slice(11,16)+' UTC':''));
  else if(lt){const src=t('qObserved')+' · NOAA GOES-East/West GLM · '+(lt.from||'').slice(11,16)+'–'+(lt.to||'').slice(11,16)+' UTC';
   row(dl,t('qLightning'),!lt.covered?t('qLightningOutside'):lt.count?lt.count+' '+t('qFlashes')+' · '+t('qLatest')+' '+lt.latest.slice(11,19)+' UTC':t('qLightningNone'),src);}
  const mt=state.metar;
  if(mt?.failed)row(dl,t('qMetar'),t('qUnavailable'),'NOAA AWC METAR');
  else if(mt===null)row(dl,t('qMetar'),t('qMetarNone'),'NOAA AWC METAR');
  else if(mt){
   const src=t('qObserved')+' · METAR '+mt.id+' ('+fmt(mt.km,0)+' km) · '+mt.time.replace('T',' ').slice(0,16)+' UTC · NOAA Aviation Weather Center';
   const parts=[mt.tempC!==null&&fmt(mt.tempC,1)+' °C',mt.dewC!==null&&t('qDewPoint')+' '+fmt(mt.dewC,1)+' °C',mt.rh!==null&&mt.rh+' % RH ('+t('qRhComputed')+')',mt.pres&&fmt(mt.pres.hPa,1)+' hPa ('+(mt.pres.kind==='slp'?t('qSlp'):'QNH')+')'].filter(Boolean);
   row(dl,t('qMetar'),parts.length?parts.join(' · '):t('qUnavailable'),src);
   if(mt.windMs!==null)row(dl,t('qStationWind'),mt.windMs===0?'0 m/s':fmt(mt.windMs,1)+' m/s'+(mt.windFrom!==null&&mt.windFrom>0?' · '+window.EarthWindCore.compass(mt.windFrom)+' ('+fmt(mt.windFrom)+'°)':mt.windMs>0&&/ VRB\d/.test(mt.raw)?' · VRB':'')+(mt.gustMs!==null?' · '+t('qGust')+' '+fmt(mt.gustMs,1)+' m/s':''),src);
   row(dl,t('qVisibility'),mt.vis?(mt.vis.atLeast?'≥ ':'')+fmt(mt.vis.km,mt.vis.km<5?2:1)+' km':t('qUnavailable'),src);
   row(dl,t('qPresentWx'),(mt.kind==='none'?t('wxNone'):t('wx_'+mt.kind))+(mt.wx?' ('+mt.wx+')':''),src);
   row(dl,t('qRawReport'),mt.raw,src);
  }
  // Nearest PB2002 boundary step (within 150 km).
  {const pl=state.plate;if(pl&&!pl.failed&&pl.boundary)row(dl,'Plate boundary',pl.boundary+' · '+pl.type+' · '+pl.velocity+' mm/yr (azimuth '+pl.azimuth+'°)','Bird (2003) PB2002 · relative velocity, model · step '+Math.round(pl.km)+' km away');}
  {const f=state.fault;if(f&&!f.failed&&f.type)row(dl,'Active fault',(f.name||'unnamed fault')+' · '+f.type+(f.slipRate!=null?' · '+f.slipRate+' mm/yr net slip':''),'GEM Global Active Faults'+(f.catalog?' ('+f.catalog+')':'')+' · trace '+Math.round(f.km)+' km away');}
  if(window.EarthEventFilters&&layer('outlook')){const o=window.EarthEventFilters.outlookAt(p.lat,p.lon);if(o)row(dl,'SPC convective outlook (day '+o.day+')',o.category||'no categorical risk at this point',o.valid?'NOAA SPC · valid '+o.valid:'NOAA SPC · United States only');}
  if(window.EarthAlerts&&(layer('nwsalerts')||layer('gdacs'))){const a=window.EarthAlerts.query(p.lat,p.lon);
   if(layer('nwsalerts'))row(dl,'US weather alerts here',a.nws&&a.nws.length?a.nws.map(x=>x.event+' ('+x.severity+', until '+String(x.expires).slice(0,16).replace('T',' ')+')').join('; '):'none with a polygon at this point','NWS api.weather.gov · zone-based alerts not checked');
   if(a.gdacs)row(dl,'GDACS event',a.gdacs.name+' · '+a.gdacs.type+' · '+a.gdacs.level+' alert'+(a.gdacs.severity?' · '+a.gdacs.severity:''),'GDACS event '+a.gdacs.id+' from '+String(a.gdacs.from).slice(0,16).replace('T',' ')+' UTC · '+Math.round(a.gdacs.km)+' km away');}
  if(layer('paleocoast')||layer('paleoplates')){const g=state.paleo;if(g&&!g.failed)row(dl,'At '+g.ma+' Ma',g.then?'this present-day point was near '+g.then[0]+'°, '+g.then[1]+'° ('+g.label+')':'not on a reconstructed plate at that time','MERDITH2021 via GPlates Web Service · model reconstruction');}
  if(layer('permafrost')){const g=state.permafrost;if(g&&!g.failed)row(dl,'Permafrost',g.outside?'outside the Northern Hemisphere map (25°N and north)':g.probability==null?'no data (sea, ice sheet or outside the model)':Math.round(g.probability*100)+' % probability · '+g.zone+(g.magt!=null?' · ground temperature '+g.magt.toFixed(1)+' °C':''),'Obu et al. 2019, 2000–2016 model, 0.25° cell');}
  if(layer('reefs')){const g=state.reef;if(g&&!g.failed)row(dl,'Nearest mapped reef',g.km<1?'on a mapped reef line':g.km.toLocaleString('en')+' km','Natural Earth 10m reefs · type not classified');}
  {const g=state.geofut;if(g&&!g.failed){if(g.plate)row(dl,'Plate motion',g.plate.speed+' mm/yr toward '+g.plate.azimuth+'° (east '+g.plate.ve+', north '+g.plate.vn+') · '+(g.plate.plate||'plate ID '+g.plate.pid),'MULLER2019 model via GPlates Web Service, 1° node '+g.plate.node.join(', ')+' · CC BY 4.0');
   if(g.ocean)row(dl,'Ocean floor age',g.ocean.age==null?'no oceanic crust age here (continent or unmapped)':g.ocean.age.toFixed(1)+' Ma'+(g.ocean.rate!=null?'; full spreading rate when formed '+g.ocean.rate.toFixed(1)+' mm/yr':''),'Seton et al. 2020, 0.5° cell '+g.ocean.cell.join(', ')+' · CC BY 4.0');}}
  if(layer('raob')){const g=state.raob;if(g&&!g.failed)row(dl,'Radiosonde',g.none?'no sounding station within 300 km (nearest '+g.name+', '+g.km+' km)':g.name+' ('+g.id+'), '+g.km+' km · launch '+g.time+' · 850 hPa T/Td '+g.t850+' · 500 hPa '+g.t500+' · 0 °C level '+(g.freezing==null?'not crossed':g.freezing+' m (computed)'),'NOAA NCEI IGRA2, observed');}
  if(layer('seafeatures')){const g=state.seafeat;if(g&&!g.failed){const w=g.within||[];row(dl,'Undersea feature',w.length?w.map(x=>x.name+' ('+x.type.toLowerCase()+', GEBCO id '+x.id+')').join(' within ')+(g.near&&!w.some(x=>x.id===g.near.id)?' · nearest named line/point: '+g.near.name+', '+g.near.km+' km':''):g.near?g.near.name+' ('+g.near.type.toLowerCase()+', GEBCO id '+g.near.id+'), '+g.near.km+' km away':'no named feature here or within 60 km','IHO-IOC GEBCO Gazetteer of Undersea Feature Names, www.gebco.net');}}
  if(layer('regtemp')||layer('regprecip')){const g=state.regional;if(g&&!g.failed){const sg=(x,d)=>(x>=0?'+':'')+x.toFixed(d);if(!g.region)row(dl,'CMIP6 region','outside the AR6 reference regions','IPCC AR6 Atlas');else{if(g.tas)row(dl,'Regional temperature change',sg(g.tas.median,2)+' °C (likely '+sg(g.tas.likely[0],2)+' to '+sg(g.tas.likely[1],2)+'), '+g.ssp+' '+g.period+' vs 1995–2014, '+g.name,'CMIP6, '+g.tas.n+' models, IPCC AR6 Atlas repository · CC BY 4.0');if(g.pr)row(dl,'Regional precipitation change',sg(g.pr.median,1)+' % (likely '+sg(g.pr.likely[0],1)+' to '+sg(g.pr.likely[1],1)+'), '+g.ssp+' '+g.period+' vs 1995–2014, '+g.name,'CMIP6, '+g.pr.n+' models, IPCC AR6 Atlas repository · CC BY 4.0');}}}
  if(layer('futtemp')){const g=state.future;if(g&&!g.failed)row(dl,'Warming at +'+g.level+' °C global',g.value==null?'no data':(g.value>=0?'+':'')+g.value.toFixed(2)+' °C vs 1850–1900 (annual mean, 1° cell '+g.cell.join(', ')+')','IPCC AR6 WGI SPM.5, CMIP6 multi-model mean; level chosen for '+g.scenario+' in '+g.year+' · CC BY 4.0');}
  if(layer('precipanom')){const g=state.gpcp;if(g&&!g.failed)row(dl,'Precipitation '+g.month,g.value==null?'no data':g.value+' mm/day; anomaly '+(g.anomaly>=0?'+':'')+g.anomaly+' mm/day'+(g.percent!=null?' ('+(g.percent>=0?'+':'')+g.percent+' %)':'')+' vs 1991–2020 mean '+g.mean,'GPCP v2.3 monthly, 2.5° cell '+(g.cell||[]).join(', ')+' · NOAA NCEI CDR');}
  if(layer('gbif')){const g=state.gbif;if(g&&!g.failed)row(dl,'Species within 10 km',g.records?g.records.toLocaleString('en')+' records; most recorded: '+g.top.map(t=>t[0]+' '+t[1]).join('; '):'no CC0 / CC BY records','GBIF.org occurrence search · CC0 and CC BY only');}
  {const w=state.glodapph;if(layer('glodapph')&&w&&!w.failed&&w.profile)row(dl,'Seawater pH at '+w.depth+' m',w.value==null?'no data at this depth (sea floor shallower, land, or masked region)':w.value.toFixed(3)+(w.omega!=null?' · aragonite saturation Ω '+w.omega+(w.omega<1?' (undersaturated: aragonite shells dissolve)':''):''),'GLODAPv2.2016b mapped climatology (normalised to 2002), 1° cell '+w.cell.join(', '));}
  for(const k of ['woatemp','woaoxygen']){const w=state[k];if(w&&!w.failed&&w.profile)row(dl,(k==='woatemp'?'Temperature':'Dissolved oxygen')+' at '+w.depth+' m',w.value==null?'no water at this depth (sea floor shallower, or land)':w.value+' '+w.unit,'WOA23 annual climatology, 1° cell '+w.cell.join(', ')+' · profile: '+w.profile.filter(q=>q[1]!=null).map(q=>q[0]+' m '+q[1]).join(', '));}
  if(layer('glaciers')){const g=state.glacier;if(g&&!g.failed)row(dl,'Glacier / ice',(g.name||'unnamed')+' · '+g.kind,'Natural Earth 10m glaciated areas · mapped extent');else if(g===null)row(dl,'Glacier / ice','not inside a mapped glaciated area','Natural Earth 10m glaciated areas');}
  {const g=state.gravity;if(g&&!g.failed&&Number.isFinite(g.mgal))row(dl,'Free-air gravity anomaly',(g.mgal>0?'+':'')+g.mgal.toFixed(1)+' mGal','EGM2008 degree/order 720 · '+g.res+'° cell at '+g.cellLat.toFixed(3)+', '+g.cellLon.toFixed(3)+' · model');}
  {const t=state.tsunami;if(t&&!t.failed&&t.date)row(dl,'Tsunami report',t.date+' · '+t.place+' · '+t.cause+(t.eqMagnitude!=null?' M'+t.eqMagnitude:'')+(t.maxWaterHeight!=null?' · max water height '+t.maxWaterHeight+' m':'')+(t.deaths!=null?' · '+t.deaths+' deaths':''),'NOAA NCEI Global Historical Tsunami Database (event '+t.id+', '+t.validity+') · source '+Math.round(t.km)+' km away');}
  // NASA GIBS science layers that are on: colour band at the point, date and scope.
  for(const g of (Array.isArray(state.gibs)?state.gibs:[])){
   if(g.failed)row(dl,g.scope.split(' (')[0].split(';')[0],t('qUnavailable'),'NASA GIBS '+g.id+' · '+g.failed);
   else row(dl,g.scope.split(' (')[0].split(';')[0],g.value===null?'no data at this point':g.value,'NASA GIBS '+g.id+(g.date?' · '+g.date:'')+' · '+t('qColourBand'));
  }
  const sn=state.snow;
  if(sn?.failed)row(dl,t('snowCover'),t('qUnavailable'),'NOAA-20/21 VIIRS NDSI');
  else if(sn)row(dl,t('snowCover'),sn.day?fmt(sn.ndsi)+' · '+t('qSnowFraction'):t('qSnowNone'),(sn.sat||'NOAA-20/21')+' VIIRS NDSI · '+(sn.day||sn.from+' – '+sn.to)+' · '+t('qObserved'));
  const ds=state.depthSource;
  if(!ds&&state.dsFailed&&seaRows)row(dl,t('qDepthSource'),t('qUnavailable'),'GEBCO_2026 TID');
  if(ds&&ds.code!==0&&!knownLand&&state.local!==undefined)row(dl,t('qDepthSource'),(ds.code===44?t('qSoundingConstrained'):ds.measured?t('qMeasured'):t('qPredicted'))+' · '+(ds.code===null?t('qTidMeasuredOther'):[10,11,17,40,41,44].includes(ds.code)?t('qTid'+ds.code):ds.name)+(ds.code!==null?' (TID '+ds.code+')':''),'GEBCO_2026 TID · 15″ '+t('qCell'));
  const wv=state.waves;
  if(wv?.failed){if(seaRows)row(dl,t('qWaves'),t('qUnavailable'),'NOAA WaveWatch III');}
  else if(wv)row(dl,t('qWaves'),fmt(wv.height,1)+' m · '+fmt(wv.period,1)+' s · '+t('qFrom')+' '+window.EarthWindCore.compass(wv.from)+' ('+fmt(wv.from)+'°)','NOAA WaveWatch III · '+wv.time.slice(0,13).replace('T',' ')+':00 UTC '+t('qForecast')+' · '+t('qModelCell')+' '+fmt(wv.lat,1)+'°, '+fmt(wv.lon,1)+'°');
  const sea=state.ocean;
  if(sea?.failed){if(seaRows)row(dl,t('qSst'),t('qUnavailable'),'NASA JPL MUR GHRSST L4');}
  else if(sea){
   const src='NASA JPL MUR GHRSST L4 · '+sea.day+' '+t('qAnalysis');
   if(sea.sst!==null)row(dl,t('qSst'),(sea.sst<=0?'< 0':sea.sst>=32?'≥ 32':fmt(sea.sst,1))+' °C',src+' · ±0.1 °C '+t('qColourBand'));
   if(sea.ice!==null)row(dl,t('qSeaIce'),fmt(sea.ice)+' %',src);
  }
  panel.append(dl);
  const note=document.createElement('p');note.className='earth-query-note';note.textContent=t('qDatum');panel.append(note);
  panel.hidden=false;
 }
 function hide(){seq++;panel.hidden=true;if(marker){viewer.entities.remove(marker);marker=null;}viewer.scene.requestRender();}
 async function query(x,y){
  const p=pick(x,y);if(!p)return;
  const id=++seq,state={lat:p.lat,lon:p.lon};
  if(marker)viewer.entities.remove(marker);
  marker=window.EarthHorizon(viewer).pin({position:p.position,point:{pixelSize:9,color:C.Color.fromCssColorString('#ffd36b'),outlineColor:C.Color.BLACK,outlineWidth:2,disableDepthTestDistance:0}});
  render(state);viewer.scene.requestRender();
  // Every source settles within 25 s; a synchronous throw, a non-promise or a hang becomes 'failed'.
  // 'failed' rows say unavailable; null means the source does not apply here (e.g. waves on land).
  const FAIL={failed:true};
  const get=(on,f)=>on?Promise.race([Promise.resolve().then(f).then(v=>v??null),new Promise(r=>setTimeout(()=>r(FAIL),25000))]).catch(()=>FAIL):Promise.resolve(null);
  // Each row fills in as its source answers, so a slow source never holds the others at Loading.
  const ok=v=>v===FAIL?null:v;
  const fill=(p,set)=>p.then(v=>{if(id!==seq)return;set(v);render(state);});
  await Promise.all([
   fill(get(!!window.EarthNatural?.nearest,()=>window.EarthNatural.nearest(state.lat,state.lon,window.EarthLocale?.language?.()||'en')),v=>{state.feature=ok(v);state.featureFailed=v===FAIL;}),
   // Negative terrain includes dry basins. Only request bathymetry for confirmed ocean points.
   fill(get(true,()=>surface.elevationAt(p.lat,p.lon,14)),v=>{state.local=ok(v);state.localFailed=v===FAIL||v===null;}).then(()=>{
    if(id===seq&&state.local?.ocean===true)return fill(get(true,()=>gmrt(p.lat,p.lon)),v=>{state.gmrt=ok(v);});
   }),
   fill(get(true,()=>noaa(p.lat,p.lon)),v=>{const r=ok(v);state.reference=r?r.v:null;state.refSource=r?.source||'';state.refCell=r?.cell??null;state.refLake=r?.lakeDatum??null;}),
   fill(get(window.EarthWind,()=>window.EarthWind.point(p.lat,p.lon)),v=>{state.model=ok(v);}),
   fill(get(true,()=>observed(p.lat,p.lon)),v=>{state.observed=ok(v);}),
   fill(get(window.EarthOcean,()=>window.EarthOcean.point(p.lat,p.lon,pixel)),v=>{state.ocean=v;}),
   fill(get(window.EarthWaves,()=>window.EarthWaves.point(p.lat,p.lon)),v=>{state.waves=v;}),
   fill(get(window.EarthDepthSource,()=>window.EarthDepthSource.point(p.lat,p.lon)),v=>{state.depthSource=ok(v);state.dsFailed=v===FAIL||(v===null&&!!window.EarthDepthSource);}),
   fill(get(window.EarthTides&&layer('tides'),()=>window.EarthTides.point(p.lat,p.lon)),v=>{state.tide=v;}),
   fill(get(window.EarthTides?.gauge&&layer('tides'),()=>window.EarthTides.gauge(p.lat,p.lon)),v=>{state.uhslc=v;}),
   fill(get(window.EarthTides?.anomaly&&layer('sla'),()=>window.EarthTides.anomaly(p.lat,p.lon)),v=>{state.sla=v;}),
   fill(get(window.EarthTides?.weather,()=>window.EarthTides.weather(p.lat,p.lon)),v=>{state.station=v;}),
   fill(get(window.EarthMetar,()=>window.EarthMetar.nearest(p.lat,p.lon)),v=>{state.metar=v;}),
   fill(get(window.EarthLightning&&layer('lightning'),()=>window.EarthLightning.near(p.lat,p.lon)),v=>{state.lightning=v;}),
   fill(get(window.EarthSnow&&layer('snow'),()=>window.EarthSnow.point(p.lat,p.lon,pixel)),v=>{state.snow=v;}),
   fill(get(window.EarthTectonics&&(layer('plates')||layer('platevel')),()=>window.EarthTectonics.nearest(p.lat,p.lon)),v=>{state.plate=v;}),
   fill(get(window.EarthTectonics&&layer('faults'),()=>window.EarthTectonics.nearestFault(p.lat,p.lon)),v=>{state.fault=v;}),
   fill(get(window.EarthHistory&&(layer('paleocoast')||layer('paleoplates')),()=>window.EarthHistory.query(p.lat,p.lon)),v=>{state.paleo=v;}),
   fill(get(window.EarthPermafrost&&layer('permafrost'),()=>window.EarthPermafrost.at(p.lat,p.lon)),v=>{state.permafrost=v;}),
   fill(get(window.EarthReefs&&layer('reefs'),()=>window.EarthReefs.nearest(p.lat,p.lon)),v=>{state.reef=v;}),
   fill(get(window.EarthGpcp&&layer('precipanom'),()=>window.EarthGpcp.at(p.lat,p.lon)),v=>{state.gpcp=v;}),
   fill(get(window.EarthGeoFuture&&(layer('platemotion')||layer('oceanbasins')),()=>window.EarthGeoFuture.at(p.lat,p.lon)),v=>{state.geofut=v;}),
   fill(get(window.EarthRaob&&layer('raob'),()=>window.EarthRaob.at(p.lat,p.lon)),v=>{state.raob=v;}),
   fill(get(window.EarthSeaFeatures&&layer('seafeatures'),()=>window.EarthSeaFeatures.at(p.lat,p.lon)),v=>{state.seafeat=v;}),
   fill(get(window.EarthRegional&&(layer('regtemp')||layer('regprecip')),()=>window.EarthRegional.at(p.lat,p.lon)),v=>{state.regional=v;}),
   fill(get(window.EarthFuture&&layer('futtemp'),()=>window.EarthFuture.at(p.lat,p.lon)),v=>{state.future=v;}),
   fill(get(window.EarthGbif&&layer('gbif'),()=>window.EarthGbif.at(p.lat,p.lon)),v=>{state.gbif=v;}),
   fill(get(window.EarthWoa&&layer('woatemp'),()=>window.EarthWoa.at('woatemp',p.lat,p.lon)),v=>{state.woatemp=v;}),
   fill(get(window.EarthWoa&&layer('glodapph'),()=>window.EarthWoa.at('glodapph',p.lat,p.lon)),v=>{state.glodapph=v;}),
   fill(get(window.EarthWoa&&layer('woaoxygen'),()=>window.EarthWoa.at('woaoxygen',p.lat,p.lon)),v=>{state.woaoxygen=v;}),
   fill(get(window.EarthGlaciers&&layer('glaciers'),()=>window.EarthGlaciers.at(p.lat,p.lon)),v=>{state.glacier=v;}),
   fill(get(window.EarthGravity&&layer('gravity'),()=>window.EarthGravity.at(p.lat,p.lon)),v=>{state.gravity=v;}),
   fill(get(window.EarthTsunami&&layer('tsunami'),()=>window.EarthTsunami.nearest(p.lat,p.lon)),v=>{state.tsunami=v;}),
   fill(get(window.EarthGibs&&window.EarthGibs.keys.some(layer),()=>window.EarthGibs.point(p.lat,p.lon,pixel)),v=>{state.gibs=v;})]);
 }
 // A click is a press and release with little movement; drags rotate the globe as before.
 let down=null;
 const onDown=e=>{down={x:e.clientX,y:e.clientY,t:performance.now(),n:e.isPrimary};};
 const onUp=e=>{
  if(!down||!e.isPrimary)return;
  const moved=Math.hypot(e.clientX-down.x,e.clientY-down.y),dt=performance.now()-down.t;down=null;
  if(moved<6&&dt<450){const c=window.EarthResearch&&pick(e.clientX,e.clientY);if(c&&window.EarthResearch.capture(c))return;void query(e.clientX,e.clientY);}
 };
 // Cursor readout: local terrain tiles only, throttled; no network request per move.
 let pending=null,busy=false,inside=false;
 const onMove=e=>{if(e.pointerType!=='mouse')return;inside=true;pending=[e.clientX,e.clientY];if(!busy)void track();};
 const onLeave=()=>{inside=false;cursor.hidden=true;pending=null;};
 async function track(){
  busy=true;
  while(pending){
   const [x,y]=pending;pending=null;
   const p=pick(x,y);
   if(!p){cursor.hidden=true;}
   else{
    const alt=viewer.camera.positionCartographic.height,z=Math.max(4,Math.min(13,Math.round(Math.log2(4e7/Math.max(alt,200)))));
    const r=await surface.elevationAt(p.lat,p.lon,z).catch(()=>null);
    const [l,v]=describe(r,t('qElevation'));
    cursor.textContent=p.lat.toFixed(4)+'°, '+p.lon.toFixed(4)+'° · '+l+' '+v+(r&&r.kind!=='none'?' · '+t('qLocalPreview'):'');  // value always names its source
    cursor.hidden=!inside;
   }
   await new Promise(r=>setTimeout(r,120));
  }
  busy=false;
 }
 const onLang=()=>{if(!panel.hidden&&last)render(last);};
 const L=[[host,'pointerdown',onDown],[host,'pointerup',onUp],[host,'pointermove',onMove],[host,'pointerleave',onLeave],[document,'earth-language-change',onLang],[document,'earth-wind-change',onLang],[document,'wind-status-change',onLang],[document,'earth-layer-change',onLang]];
 for(const [el,ev,f] of L)el.addEventListener(ev,f,el===host?{passive:true}:undefined);
 function destroy(){seq++;inside=false;pending=null;for(const [el,ev,f] of L)el.removeEventListener(ev,f);hide();panel.remove();cursor.remove();if(host.__earthQuery===api)host.__earthQuery=null;}
 const api={query,hide,destroy};host.__earthQuery=api;
 return api;
};
})();
