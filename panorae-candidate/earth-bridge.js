'use strict';
// Existing released Earth implementation, isolated from speculative scientific reference pages.
const earthEntryLabels={
 en:'Interactive Earth',zh:'交互地球','zh-TW':'互動地球',es:'Tierra interactiva',fr:'Terre interactive',ja:'インタラクティブ地球',ko:'대화형 지구'
};
const earthEntryCopy={
 en:'Open the existing interactive globe, street maps and available agency data. Historical and future views remain scientific previews.',
 zh:'打开已有交互地球、街道地图及可用的机构数据。历史和未来视图仍为科研预览。',
 'zh-TW':'開啟既有互動地球、街道地圖及可用的機構資料。歷史與未來視圖仍為科研預覽。',
 es:'Abre el globo interactivo, mapas de calles y datos disponibles. Las vistas históricas y futuras siguen en vista previa.',
 fr:'Ouvrir le globe interactif, les cartes et les données disponibles. Le passé et le futur restent en aperçu.',
 ja:'既存の対話型地球儀、地図、利用可能な機関データを開きます。過去と未来はプレビューです。',
 ko:'기존 대화형 지구본, 거리 지도 및 사용 가능한 기관 데이터를 엽니다. 과거와 미래는 미리보기입니다.'
};
(()=>{
const pages={
 'global-events':['Earthquakes','Volcanoes','Severe storms and cyclones'],
 'living-earth':['Geographic labels','Satellite clouds','Day and night'],
 weather:['Wind speed and direction','Satellite clouds'],
 oceans:['Surface currents'],geology:['Earthquakes','Volcanoes'],
 'land-water':['Elevation contours · 250 m','River networks'], 'climate-cryosphere':['Sea ice'],
 'research-lab':['Geographic labels'],'earth-history':['Ancient continents'],'future-earth':['SSP2-4.5 (intermediate)','Temperature anomaly'],biosphere:['Vegetation index (NDVI)'],'space-weather':['Auroral oval','Geomagnetic activity (Kp)','Solar wind']
};
const binding={
 Floods:'floods',Wildfires:'wildfires',Landslides:'landslides',Earthquakes:'earthquakes',Volcanoes:'volcanoes','Tropical cyclones':'storms',Storms:'storms',
 'Satellite clouds':'clouds',Wind:'wind','Wind speed and direction':'wind','Rain and snow':'rain snow',Rain:'rain',Snow:'snow','Snow cover':'snow',
 'Day and night':'daynight',Topography:'terrain',Elevation:'terrain','Ocean currents':'currents','Surface currents':'currents',
 'Sea temperature':'sst','Sea surface temperature':'sst','Sea ice':'seaice','Geographic labels':'labels',
 'River networks':'rivers','Lakes and reservoirs':'lakes','Street map':'map','Observation stations':'metar',
 Temperature:'weathermap:temperature','Surface pressure':'weathermap:pressure',Humidity:'weathermap:humidity',
 Visibility:'metar',Lightning:'lightning','Wave height':'waves',Tides:'tides','Sea level anomaly':'sla',
 'Seafloor bathymetry':'seafloor',Bathymetry:'seafloor'
};
const extra={
 terrain:['Elevation contours · 250 m','等高线 · 250 米'],floods:['Floods','洪水'],wildfires:['Wildfires','山火'],landslides:['Landslides','滑坡'],
 buildings:['3D buildings','三维建筑'],roads:['Roads','道路'],labels:['Geographic labels','地理标注'],
 depthsource:['Depth sources','水深来源'],seafloor:['Seafloor','海底地形'],sst:['Sea surface temperature','海表温度'],seaice:['Sea ice','海冰'],
 wind:['Wind','风场'],daynight:['Day and night','昼夜'],metar:['Observation stations','观测站'],
 lightning:['Lightning','闪电'],rain:['Precipitation (satellite estimate)','降水（卫星估算）'],clouds:['Satellite clouds','卫星云图'],
 earthquakes:['Earthquakes','地震'],volcanoes:['Volcanoes','火山'],currents:['Surface currents','表层洋流'],
 tides:['Tide gauges','潮位站'],sla:['Sea level anomaly (click query)','海平面异常（点击查询）'],rivers:['Rivers','河流'],lakes:['Lakes and reservoirs','湖泊与水库'],waves:['Wave height','浪高'],snow:['Snow cover (satellite)','积雪（卫星观测）'],storms:['Storms','风暴'],
 'weathermap:temperature':['Temperature','气温'],'weathermap:pressure':['Surface pressure','海平面气压'],'weathermap:humidity':['Humidity','湿度']
};
const items=p=>p.sections.flatMap(s=>s.items);
const key=i=>i.engine||binding[i.label[0]];
// Each control drives its own layer: gauges and sea-level anomaly, rivers and lakes, sea temperature and sea ice.
function syncGroup(p,i,on){
 if(!pages[p.id]||!key(i))return;
 for(const j of items(p)){
  if(key(j)===key(i))on?selected.add(j.id):selected.delete(j.id);
  else if(on&&key(i).startsWith('weathermap:')&&key(j)?.startsWith('weathermap:'))selected.delete(j.id);
 }
}
window.catalogChange=(p,i,on)=>{
 syncGroup(p,i,on);
 if(on)selected.add(i.id);else selected.delete(i.id);
 if(page===p){window.beforeLayerChange(i,on);layers();right()}
 for(const input of document.querySelectorAll('[data-catalog-id]'))input.checked=selected.has(input.dataset.catalogId);
};
const GIBS_ITEMS={
 'weather|Upper-air soundings (radiosonde)':['raob',['Radiosonde soundings · temperature, dewpoint, humidity, wind aloft (NOAA IGRA2)','探空廓线 · 高空气温、露点、湿度、风（NOAA IGRA2）']],'weather|Air quality (PM2.5, ozone)':['airq',['Dust PM2.5 (reanalysis) · not total PM2.5','沙尘 PM2.5（再分析）· 非总 PM2.5']],
 'oceans|Salinity':['salinity',['Sea surface salinity · Aquarius 2011–2015','海表盐度 · Aquarius 2011–2015']],
 'oceans|Chlorophyll':['chl'],'biosphere|Chlorophyll':['chl'],
 'oceans|Marine heatwaves':['sstanom',['Sea surface temperature anomaly · not heatwave classes','海表温度异常 · 非热浪分级']],
 'climate-cryosphere|Temperature anomaly':['sstanom',['Sea surface temperature anomaly','海表温度异常']],
 'biosphere|Wetlands':['wetlands'],'biosphere|Vegetation index (NDVI)':['ndvi'],
 'biosphere|Land cover change':['lcchange',['Land cover change · 2001 vs newest year','土地覆盖变化 · 2001 年对比最新年份']],
 'climate-cryosphere|Methane':['methane',['Methane · 400 hPa (mid-troposphere)','甲烷 · 400 hPa（对流层中层）']],
 'climate-cryosphere|Drought':['drought',['Drought hazard frequency 1980–2000','干旱灾害频率 1980–2000']],
 'climate-cryosphere|Sea level change':['slchange',['Sea surface height anomaly · 1992–2019','海面高度异常 · 1992–2019']],
 'climate-cryosphere|Sea ice extent':['seaiceext',['Sea ice extent (≥ 15 %)','海冰范围（≥ 15 %）']],
 'climate-cryosphere|Snow cover':['snowmonthly',['Snow cover · monthly average','积雪 · 月平均']],
 'climate-cryosphere|Ice sheet mass':['grace',['Total water storage anomaly (GRACE, to 2022)','陆地总储水异常（GRACE，至 2022 年）']],
 'land-water|Groundwater':['grace',['Total water storage anomaly (GRACE, to 2022) · not groundwater alone','陆地总储水异常（GRACE，至 2022 年）· 非单独地下水']],
 'land-water|Soil moisture':['soil',['Surface soil moisture (satellite)','表层土壤水分（卫星）']],
 'space-weather|Solar X-rays':['xray'],'space-weather|Solar flares':['flares'],'space-weather|Coronal mass ejections':['cme',['Coronal mass ejections · WSA-Enlil forecast + LASCO catalog','日冕物质抛射 · WSA-Enlil 预报与 LASCO 目录']],'space-weather|Sunspots':['sunspots'],'space-weather|Solar wind':['solarwind'],
 'space-weather|Geomagnetic activity (Kp)':['kp'],'space-weather|Radiation belts':['electrons',['Radiation belts · GOES electrons at GEO','辐射带 · 地球同步轨道电子通量（GOES）']],
 'space-weather|Auroral oval':['aurora'],'space-weather|Visibility outlook':['viewline',['Aurora view line · clouds not included','极光可见线 · 未计入云量']],
 'space-weather|Ionosphere':['tec',['Ionosphere · total electron content (GloTEC)','电离层 · 总电子含量（GloTEC）']],'space-weather|Magnetosphere':['magnetopause',['Magnetopause · Shue 1998 model from live solar wind','磁层顶 · 实时太阳风驱动的 Shue 1998 模型']],
 'geology|Plate boundaries':['plates'],'living-earth|Plate boundaries':['plates'],'geology|Plate velocity (mm/yr)':['platevel',['Relative plate velocity (mm/yr) · PB2002 model','板块相对速度（毫米/年）· PB2002 模型']],'geology|Earthquake depth':['quakedepth'],'oceans|Temperature at depth':['woatemp',['Temperature at depth · World Ocean Atlas 2023','深海温度 · 世界海洋图集 2023']],'oceans|Ocean pH / acidification':['glodapph',['Ocean pH and aragonite saturation · GLODAPv2','海水 pH 与文石饱和度 · GLODAPv2']],'oceans|Dissolved oxygen':['woaoxygen',['Dissolved oxygen · World Ocean Atlas 2023','溶解氧 · 世界海洋图集 2023']],
 'climate-cryosphere|Precipitation anomaly':['precipanom',['Precipitation anomaly · GPCP monthly vs 1991–2020','降水异常 · GPCP 月值对比 1991–2020']],
 'biosphere|Coral reefs':['reefs',['Reefs · Natural Earth (tropical belt, type not classified)','珊瑚礁 · Natural Earth（热带礁带，未区分类型）']],
 'biosphere|Species observations':['gbif',['Species observations · GBIF (CC0 / CC BY records)','物种观测 · GBIF（CC0 / CC BY 记录）']],
 'biosphere|Forest cover':['forest',['Forest cover · MODIS IGBP forest classes','森林覆盖 · MODIS IGBP 森林类别']],
 'earth-history|Ancient continents':['paleocoast',['Ancient continents · MERDITH2021 reconstruction','古大陆 · MERDITH2021 板块重建']],'earth-history|Fossils and extinction events':['fossils',['Fossils and extinction events · Paleobiology Database','化石与灭绝事件 · 古生物数据库 PBDB']],'future-earth|SSP1-1.9 (very low)':['ssp119',['SSP1-1.9 very low emissions · IPCC AR6','SSP1-1.9 极低排放 · IPCC AR6']],'future-earth|SSP1-2.6 (low)':['ssp126',['SSP1-2.6 low emissions · IPCC AR6','SSP1-2.6 低排放 · IPCC AR6']],'future-earth|SSP2-4.5 (intermediate)':['ssp245',['SSP2-4.5 intermediate emissions · IPCC AR6','SSP2-4.5 中等排放 · IPCC AR6']],'future-earth|SSP3-7.0 (high)':['ssp370',['SSP3-7.0 high emissions · IPCC AR6','SSP3-7.0 高排放 · IPCC AR6']],'future-earth|SSP5-8.5 (very high)':['ssp585',['SSP5-8.5 very high emissions · IPCC AR6','SSP5-8.5 极高排放 · IPCC AR6']],'future-earth|Temperature anomaly':['futtemp',['Temperature anomaly · vs 1850–1900, AR6','温度异常 · 相对 1850–1900，AR6']],'future-earth|Sea level change':['futsl',['Sea level change · vs 1900, AR6 to 2100 and 2300','海平面变化 · 相对 1900，AR6 至 2100 及 2300']],'future-earth|Ice extent':['futice',['Ice extent · September Arctic sea-ice area, AR6','冰范围 · 9 月北极海冰面积，AR6']],'future-earth|Plate motion':['platemotion',['Plate motion · present velocities, MULLER2019 model','板块移动 · 当今速度（MULLER2019 模型）']],'future-earth|Ocean basins':['oceanbasins',['Ocean basins · ocean floor age and spreading, Seton et al. 2020','海盆 · 洋底年龄与扩张（Seton 等 2020）']],'research-lab|Point profile':['ptprof',['Point profile · elevation/depth, slope and aspect','点位剖面 · 高程/水深、坡度与坡向']],'research-lab|Earthquake depth section':['qsection',['Earthquake depth section · hypocentres along the line (USGS)','地震震源深度剖面 · 沿线震源（USGS）']],'research-lab|Atmospheric profile':['atmprof',['Atmospheric vertical profile · nearest radiosonde (NOAA IGRA2)','大气垂直廓线 · 最近探空站（NOAA IGRA2）']],'research-lab|Statistics and anomalies':['stats',['Statistics and anomalies · describe, z-scores, correlation, trend','统计与异常 · 描述统计、异常、相关、趋势']],'research-lab|Region grid and raster calculation':['rgrid',['Region grid · elevation, ocean temperature, slope, differencing','区域栅格 · 高程、海温、坡度、差值计算']],'research-lab|Export':['export',['Export · CSV, JSON, GeoJSON, GeoTIFF, NetCDF, KML/KMZ, charts, report','导出 · CSV、JSON、GeoJSON、GeoTIFF、NetCDF、KML/KMZ、图表、报告']],'research-lab|Research project':['projects',['Research project · save versions, restore, replay (this browser)','研究项目 · 保存版本、恢复、重放（本浏览器）']],'research-lab|Spatial measurement':['measure',['Spatial measurement · geodesic distance, bearing, area','空间测量 · 测地距离、方位、面积']],'research-lab|Time series':['tseries',['Time series · NASA POWER monthly at a point since 1981','时间序列 · NASA POWER 自 1981 年逐月单点序列']],'research-lab|Dataset comparison':['compare',['Dataset comparison · GPCP vs NASA POWER precipitation','数据集对比 · GPCP 与 NASA POWER 降水']],'research-lab|Uncertainty':['uncert',['Uncertainty · 95 % intervals for trends and biases','不确定性 · 趋势与偏差的 95% 区间']],'research-lab|Vertical cross-section':['xsection',['Vertical cross-section · terrain and ocean temperature','垂直剖面 · 地形与海洋温度']],'oceans|Undersea feature names (GEBCO)':['seafeatures',['Undersea feature names · trenches, seamounts, ridges, basins (GEBCO gazetteer)','海底地名 · 海沟、海山、海岭、海盆（GEBCO 地名录）']],'future-earth|Regional temperature change (CMIP6)':['regtemp',['Regional temperature change · CMIP6 ensemble, 58 AR6 regions','区域温度变化 · CMIP6 多模式集合，58 个 AR6 区域']],'future-earth|Regional precipitation change (CMIP6)':['regprecip',['Regional precipitation change · CMIP6 ensemble, 58 AR6 regions','区域降水变化 · CMIP6 多模式集合，58 个 AR6 区域']],'future-earth|Future continents':['futcontinents',['Future continents · present plate motion extrapolated','未来大陆 · 当今板块运动外推']],'future-earth|Solar evolution':['solar',['Solar evolution · brightness over time, Gough 1981','太阳演化 · 亮度随时间（Gough 1981）']],'future-earth|Habitability':['habit',['Habitability · climate limits and biosphere timeline','宜居性 · 气候极限与生物圈时间线']],'future-earth|Uncertainty':['futunc',['Uncertainty · AR6 published ranges','不确定性 · AR6 公布的范围']],'earth-history|Earth & Moon formation':['earthmoon',['Earth & Moon formation · dated events and oldest rocks','地球与月球形成 · 定年事件与最古老岩石']],'earth-history|Origin of life':['origin',['Origin of life · earliest evidence of life','生命起源 · 最早生命证据']],'earth-history|Paleo sea level':['paleosealevel',['Paleo sea level · PANALESIS model, Franziskakis et al. 2025','古海平面 · PANALESIS 模型（Franziskakis 等 2025）']],'earth-history|Paleoclimate':['paleoclimate',['Paleoclimate · global mean temperature, Scotese et al. 2021','古气候 · 全球平均温度（Scotese 等 2021）']],'earth-history|Plate boundaries':['paleoplates',['Plate boundaries (reconstructed) · MERDITH2021','板块边界（重建）· MERDITH2021']],'earth-history|Hadean':['ics:hadean',['Hadean · ICS time scale','冥古宙 · 国际年代地层表']],'earth-history|Archean':['ics:archean',['Archean · ICS time scale','太古宙 · 国际年代地层表']],'earth-history|Proterozoic':['ics:proterozoic',['Proterozoic · ICS time scale','元古宙 · 国际年代地层表']],'earth-history|Phanerozoic':['ics:phanerozoic',['Phanerozoic · ICS time scale','显生宙 · 国际年代地层表']],'earth-history|Paleozoic':['ics:paleozoic',['Paleozoic · ICS time scale','古生代 · 国际年代地层表']],'earth-history|Mesozoic':['ics:mesozoic',['Mesozoic · ICS time scale','中生代 · 国际年代地层表']],'earth-history|Cenozoic':['ics:cenozoic',['Cenozoic · ICS time scale','新生代 · 国际年代地层表']],
 'climate-cryosphere|Permafrost':['permafrost',['Permafrost · Obu et al. 2019 (2000–2016 model)','永久冻土 · Obu 等 2019（2000–2016 模型）']],
 'climate-cryosphere|Glaciers':['glaciers',['Glaciers and ice sheets · Natural Earth','冰川与冰盖 · Natural Earth']],'climate-cryosphere|Atmospheric CO₂':['co2',['Atmospheric CO₂ · NOAA Mauna Loa and global','大气二氧化碳 · NOAA 莫纳罗亚与全球']],'global-events|Confirmed reports':['confirmed',['Confirmed reports · USGS reviewed + EONET closed','已确认报道 · USGS 已复核与 EONET 已结束事件']],'global-events|Archived events':['archive',['Archived events · USGS catalogue by date','历史事件 · 按日期查询 USGS 目录']],'global-events|Forecasts / risk outlooks':['outlook',['Risk outlook · SPC convective outlook (US)','风险展望 · SPC 强对流展望（美国）']],
 'global-events|Severe weather':['nwsalerts',['Severe weather · US NWS alerts','极端天气 · 美国气象局预警']],'global-events|Official alerts':['gdacs',['Official alerts · GDACS','官方预警 · GDACS 全球灾害预警']],'global-events|Tsunamis':['tsunami',['Tsunamis · NOAA NCEI since 1900','海啸 · NOAA NCEI 1900 年以来']],
 'geology|Gravity field':['gravity',['Gravity field · EGM2008 free-air anomaly','重力场 · EGM2008 自由空气异常']],'geology|Interior cross-section':['prem',['Interior cross-section · PREM model','地球内部剖面 · PREM 模型']],'geology|Tsunami reports':['tsunami',['Tsunami reports · NOAA NCEI since 1900','海啸报道 · NOAA NCEI 1900 年以来']],'geology|Fault lines':['faults',['Active faults · GEM database','活动断层 · GEM 全球数据库']],
 'land-water|Land cover':['landcover'],'land-water|Flood extent':['flood',['Flood extent · MODIS 2-day','洪水范围 · MODIS 两日']]};
for(const p of catalog.filter(p=>pages[p.id])){
 const add=['living-earth','research-lab'].includes(p.id)?Object.keys(extra):
 ({weather:['labels'],oceans:['depthsource','labels'],geology:['landslides','depthsource','labels'], 'global-events':['lightning','labels'],'climate-cryosphere':['seaice','labels'],'land-water':['floods','seafloor','depthsource','buildings','roads'],biosphere:['labels'],'space-weather':['labels']})[p.id]||[];
 const more=[...new Set([...add,'wind','buildings','roads'])].filter(k=>!items(p).some(i=>key(i)===k)).map(k=>({id:p.id+'-earth-'+k,engine:k,label:extra[k]}));
 // Keep independent switches for rain and snow. Combined modes share one control.
 for(const section of p.sections)section.items=section.items.filter(i=>i.label[0]!=='Rain and snow');
 if(more.length)p.sections.unshift({title:['Earth tools','地球工具'],items:more});
 for(const i of items(p)){
  const orig=i.label[0];   // catalog label, before any relabel below: page defaults are listed by it
  // NASA GIBS science layers (earth-gibs.js), per page; labels say what the layer really is.
  const g=GIBS_ITEMS[p.id+'|'+i.label[0]];if(g){i.engine=g[0];if(g[1])i.label=g[1];}
  if(p.id==='global-events'&&i.label[0]==='Tropical cyclones'){i.label=['Severe storms and cyclones','强风暴及热带气旋'];i.engine='storms'}
  if(i.label[0]==='Visibility'){i.engine='metar';i.label=['Observation stations · visibility','观测站 · 能见度']}
  // Rain / Snow items drive satellite precipitation (IMERG, liquid-equivalent rate) and satellite snow cover (VIIRS,
  // snow on the ground); say so, so snowfall is not confused with snow cover. Falling snow is in Observation stations.
  // The engine is pinned before the label changes, because key() otherwise looks the layer up by the label.
  if(key(i)==='snow'&&i.label[0]!=='Snow cover'){i.engine='snow';i.label=['Snow cover (satellite) · not snowfall','积雪（卫星观测）· 非降雪'];}
  if(key(i)==='rain'&&i.label[0]==='Rain'){i.engine='rain';i.label=['Precipitation (satellite estimate)','降水（卫星估算）'];}
  if(key(i)==="terrain"){i.engine="terrain";i.label=["Elevation contours · 250 m","等高线 · 250 米"]}
  if(pages[p.id].includes(i.label[0])||pages[p.id].includes(orig)||['buildings','roads'].includes(key(i)))selected.add(i.id);
  if(i.label[0]==='Surface pressure')i.engine='weathermap:pressure',i.label=['Sea-level pressure','海平面气压'];
 }
}
for(const p of catalog.filter(p=>pages[p.id]))for(const i of items(p))if(selected.has(i.id))syncGroup(p,i,true);
let frame,ready=false,lastArea='',currentPage='',street=false;
window.mapConnected=i=>!!key(i)&&catalog.some(p=>pages[p.id]&&items(p).some(j=>j.id===i.id));
window.mapCatalogAction=(p,i)=>{
 if(!window.mapConnected(i))return null;
 return btn(tr('Open map','打开地图'),e=>{
  e.preventDefault();syncGroup(p,i,true);selected.add(i.id);street=key(i)==='map';
  if(!street)for(const j of items(p))if(key(j)==='map'||(j!==i&&key(i).startsWith('weathermap:')&&key(j)?.startsWith('weathermap:')))selected.delete(j.id);
  scienceView='map';if(page.id===p.id)render();else location.hash=p.id;
 });
};
let focus=null,graphicsReset=false,restorePoint=null;
// A lost WebGL context (GPU reset, driver update, too many contexts, sleep) first falls back to the basic globe; the
// full 3D globe is then tried again after 20 s, 60 s and 180 s while the tab is visible, at the same place. After three
// losses within 30 minutes the basic globe stays, so a failing GPU is not hit again and again.
const graphicsLosses=[];let graphicsRetry=null;
function retryFullGlobe(delay){
 clearTimeout(graphicsRetry);
 graphicsRetry=setTimeout(()=>{
  if(document.hidden){document.addEventListener('visibilitychange',()=>retryFullGlobe(2000),{once:true});return;}
  if(!graphicsReset)return;
  const basic=frame;graphicsReset=false;
  if(basic){try{const v=basic.contentWindow?.EarthView;const c=v?.center?.();if(c&&Number.isFinite(c.lat))restorePoint={lat:c.lat,lon:c.lon};}catch(_){}basic.onload=null;basic.remove();}
  frame=null;ready=false;lastArea='';sync();
 },delay);
}
function replaceLostGlobe(e){
 if(graphicsReset||e.target!==frame)return;
 // Retire the whole failed WebGL document, including all render loops and async layer callbacks.
 graphicsReset=true;
 restorePoint=e.detail;
 frame.onload=null;frame.remove();frame=null;ready=false;lastArea='';
 const now=Date.now();graphicsLosses.push(now);while(graphicsLosses.length&&now-graphicsLosses[0]>30*60000)graphicsLosses.shift();
 if(graphicsLosses.length<=3)retryFullGlobe([20000,60000,180000][graphicsLosses.length-1]);
 sync();
}
window.returnToGlobe=()=>{street=false;focus=null};
window.locateReport=(r,k)=>{
 focus={coords:r.coords,history:k==='week',title:r.title};
 if(k!=='week')point(r.type,true);
 street=false;scienceView='map';if(location.hash==='#event-center')history.pushState(null,'','#global-events');render()
};
const active=()=>!!pages[page.id]&&scienceView==='map';
const doc=()=>frame?.contentDocument;
const child=q=>doc()?.querySelector(q);
const change=(e,v,type='change')=>{if(e&&e.value!==v){e.value=v;e.dispatchEvent(new frame.contentWindow.Event(type,{bubbles:true}))}};
const labels=()=>currentLayers().map(key).filter(Boolean).flatMap(x=>x.split(' '));
// What each connected layer is, shown as a tag on its row: real-time observation, event report, satellite estimate,
// daily analysis, model forecast, reference data or computed. Rows not connected to a dataset say so.
const KIND={
 obs:['Observed · near real time','实时观测'],report:['Event reports','事件报道'],sat:['Satellite observation','卫星观测'],
 est:['Satellite estimate','卫星估算'],analysis:['Daily analysis','日分析'],forecast:['Model forecast','模型预报'],
 gauge:['Observed + tide prediction','实测与天文预报'],nowcast:['Model nowcast','模型实况'],reanalysis:['Reanalysis','再分析'],hist:['Historical (ended)','历史数据（已结束）'],ref:['Reference data (static)','参考数据（静态）'],calc:['Computed','计算'],obsdelay:['Observed (archive, about 1–4 days behind)','观测（存档，约延迟 1–4 天）'],model:['Reference model','参考模型'],alert:['Official alert (live)','官方预警（实时）'],official:['Official forecast','官方预报'],clim:['Climatology (long-term mean)','气候态（长期平均）'],manalysis:['Monthly analysis','月分析'],tool:['Analysis tool','分析工具']};
const KIND_OF={earthquakes:'obs',lightning:'obs',metar:'obs',volcanoes:'report',storms:'report',floods:'report',wildfires:'report',landslides:'report',
 clouds:'sat',snow:'sat',rain:'est',sst:'analysis',seaice:'analysis',currents:'analysis',wind:'forecast',waves:'forecast',
 'weathermap:temperature':'forecast','weathermap:pressure':'forecast','weathermap:humidity':'forecast',tides:'gauge',sla:'analysis',rivers:'ref',lakes:'ref',airq:'reanalysis',raob:'obsdelay',ptprof:'tool',qsection:'tool',atmprof:'tool',stats:'tool',rgrid:'tool',export:'tool',projects:'tool',ozone:'sat',salinity:'hist',chl:'sat',sstanom:'analysis',wetlands:'sat',ndvi:'sat',landcover:'sat',lcchange:'calc',methane:'sat',drought:'hist',slchange:'hist',seaiceext:'analysis',snowmonthly:'sat',grace:'hist',soil:'sat',flood:'sat',xray:'obs',flares:'obs',cme:'model',sunspots:'obs',solarwind:'obs',kp:'obs',electrons:'obs',aurora:'forecast',viewline:'calc',tec:'nowcast',magnetopause:'calc',plates:'ref',platevel:'ref',quakedepth:'obs',faults:'ref',tsunami:'hist',prem:'model',gravity:'model',co2:'obs',glaciers:'ref',permafrost:'model',paleocoast:'model',paleoplates:'model',fossils:'obs',paleoclimate:'model',paleosealevel:'model',earthmoon:'ref',origin:'ref',ssp119:'model',ssp126:'model',ssp245:'model',ssp370:'model',ssp585:'model',futtemp:'model',futsl:'model',futice:'model',futunc:'model',platemotion:'model',oceanbasins:'model',solar:'model',futcontinents:'model',regtemp:'model',seafeatures:'ref',regprecip:'model',measure:'tool',xsection:'tool',tseries:'reanalysis',compare:'tool',uncert:'tool',habit:'model','ics:hadean':'ref','ics:archean':'ref','ics:proterozoic':'ref','ics:phanerozoic':'ref','ics:paleozoic':'ref','ics:mesozoic':'ref','ics:cenozoic':'ref',forest:'sat',gbif:'obs',reefs:'ref',precipanom:'manalysis',woatemp:'clim',woaoxygen:'clim',glodapph:'clim',confirmed:'obs',archive:'hist',outlook:'official',nwsalerts:'alert',gdacs:'alert',
 terrain:'ref',seafloor:'ref',depthsource:'ref',labels:'ref',roads:'ref',buildings:'ref',map:'ref',daynight:'calc'};
window.layerKind=i=>{const k=pages[page.id]&&key(i);return k?KIND[KIND_OF[k]]||null:null};
window.markLayer=(i,l)=>{
 if(pages[page.id]&&key(i))l.classList.add('linked');
 {const kind=window.layerKind(i);const tag=el('small','kind-tag'+(kind?'':' kind-none'),kind?L(kind):tr('Not connected · design reference','未接入 · 设计参考'));l.append(tag);}
 if(pages[page.id]&&key(i)==='seafloor'){
  const slot=el('div','sea-settings');
  queueMicrotask(()=>{if(l.isConnected){l.after(slot);fillSea(slot)}});
 }
 if(page.id!=='global-events')return;
 const link=null;
 if(link)i.redirect=link;
 if(link)l.replaceChildren(btn(L(i.label)+' ↗',()=>{eventCategory=link;showScience('events')}));
};
window.bulkLayers=(entries,on)=>{
 let field=false;
 const list=entries.filter(i=>!i.redirect);
 for(const i of list){
  const k=key(i);
  if(on&&pages[page.id]){
   if(k==='map'&&list.some(j=>key(j)&&key(j)!=='map'))continue;
   if(k?.startsWith('weathermap:')){if(field)continue;field=true}
  }
  if(pages[page.id])window.beforeLayerChange(i,on);
  if(on)selected.add(i.id);else selected.delete(i.id);
 }
 if(pages[page.id]&&(!on||list.some(i=>key(i)&&key(i)!=='map'))){street=false;point('map',false)}
};
window.beforeLayerChange=(i,on)=>{
 if(!pages[page.id])return;
 if(on&&street&&key(i)&&key(i)!=='map'){street=false;point('map',false)}

 syncGroup(page,i,on);
 if(key(i)==='map')street=on;

 if(!on&&page.id==='global-events'&&ready)frame?.contentWindow.EarthView?.reportPin?.();
};
const point=(k,on)=>{
 const i=items(page).find(i=>key(i)===k);
 if(i){window.beforeLayerChange(i,on);if(on)selected.add(i.id);else selected.delete(i.id)}
};
function apply(){
 if(!active()||!ready)return;
 if(page.id==='living-earth')street=labels().includes('map');
 const w=frame.contentWindow;
 if(w.PanoraeWindMode!==mode){
  w.PanoraeWindMode=mode;
  doc().dispatchEvent(new w.Event('panorae-wind-mode'));
 }
 if(!w.EarthLayerControl)return;
 for(const k of ['floods','wildfires','landslides']){
  const show=labels().includes(k);if(w.EarthLayerControl.isOn(k)!==show)w.EarthLayerControl.set(k,show)
 }
 change(child('#earth-language'),lang==='zh'?'zh-CN':lang);
 const list=labels(),field=list.find(k=>k.startsWith('weathermap:'));
 if(field)change(child('[data-weathermap-field]'),field.split(':')[1]);
 for(const b of doc().querySelectorAll('[data-layer]')){
  const k=b.dataset.layer,on=k==='weathermap'?!!field:list.includes(k);
  b.checked=on;if(w.EarthLayerControl.isOn(k)!==on)w.EarthLayerControl.set(k,on);
 }
 const modeButton=child(street?'[data-mode=map]':'[data-mode=globe]');
 if(modeButton?.getAttribute('aria-pressed')==='false')modeButton.click();
 if(studyBounds&&lastArea!==JSON.stringify(studyBounds)&&w.EarthView?.native&&!street){
  const {south,north,west,east,antimeridian}=studyBounds,span=east-west+(antimeridian?360:0);
  w.EarthView.location((south+north)/2,(west+span/2+540)%360-180,Math.max(400,Math.min(35e6,Math.max(north-south,span)*155000)));
  lastArea=JSON.stringify(studyBounds);
 }
 if(!studyBounds)lastArea='';
 if(focus&&graphicsReset&&w.EarthView){w.EarthView.location(focus.coords[1],focus.coords[0]);focus=null}
 if(focus&&w.EarthView?.native){w.EarthView.location(focus.coords[1],focus.coords[0],900000);
 w.EarthView.reportPin?.(focus.coords,(focus.history?tr('Historical · ','历史 · '):'')+focus.title);focus=null;}
 for(const b of document.querySelectorAll('[data-variable]'))b.checked=selected.has(b.dataset.variable);
}
function info(){
 const box=$('planet-info');if(!box||!ready||!active())return;
 const targets=box.querySelector('.feed');
 // Core engines keep fetching (and writing their status) whether or not their layer is on; only list a line while one
 // of its layers is on this page, so the data panel does not report layers that are not shown.
 const OWN={'quake-status':['earthquakes'],'event-status':['storms','volcanoes'],'land-status':['floods','wildfires','landslides'],'wind-status':['wind'],'cloud-status':['clouds'],'rain-status':['rain']},on=labels();
 const shownFor=x=>{const c=[...x.classList].find(n=>OWN[n]);return !c||OWN[c].some(k=>on.includes(k));};
 const values=Array.from(doc().querySelectorAll('.panel-note [class$="-status"],#earth-engine-status,.weathermap-legend')).filter(x=>!x.hidden&&x.textContent.trim()&&shownFor(x)).map(x=>x.textContent.trim());
 const text=street?child('.map-foot')?.textContent.trim():values.join('\n');
 if(targets&&targets.textContent!==text)targets.textContent=text||'';
}
const windCopy={
 en:['Wind','Wind level','Weak','Strong'],zh:['风场','风场高度','弱','强'],'zh-TW':['風場','風場高度','弱','強'],
 es:['Viento','Nivel del viento','Débil','Fuerte'],fr:['Vent','Altitude du vent','Faible','Fort'],
 ja:['風','風の高度','弱','強'],ko:['바람','바람 고도','약','강']
};
const windHints={
 en:['Faster winds leave longer trails.','Arrows point downwind. Longer, faster trails show stronger winds.','Barbs point upwind. Half, full and triangle marks add 5, 10 and 50 kt. Circle ≈ calm.'],
 zh:['风越快，流线越长。','箭头指向风吹去的方向。流线越快、越长，风越强。','风羽指向来风方向。短羽 5 节，长羽 10 节，三角旗 50 节，累加读数。空圈表示近静风。'],
 'zh-TW':['風越快，流線越長。','箭頭指向風吹去的方向。流線越快、越長，風越強。','風羽指向來風方向。短羽 5 節，長羽 10 節，三角旗 50 節，累加讀數。空圈表示近靜風。'],
 es:['Más velocidad, estelas más largas.','Las flechas indican hacia dónde sopla el viento. A más velocidad, estelas más largas.','Las barbas apuntan al origen. Sume 5, 10 y 50 kt por media barba, barba y triángulo. Círculo ≈ calma.'],
 fr:['Plus le vent est fort, plus la trace est longue.','Les flèches suivent le vent. Les longues traces indiquent un vent plus fort.','La hampe pointe vers la provenance. Additionnez demi-barbe, barbe et fanion (5, 10 et 50 kt). Cercle ≈ calme.'],
 ja:['強い風ほど軌跡が長くなります。','矢印は風下を示します。速く長い軌跡ほど強い風です。','矢羽根は風上を指します。短線 5、長線 10、三角 50 ノットを合計します。丸はほぼ無風です。'],
 ko:['바람이 빠를수록 궤적이 깁니다.','화살표는 바람이 향하는 방향입니다. 빠르고 긴 궤적은 강한 바람입니다.','풍향봉은 바람이 불어오는 쪽입니다. 짧은 선 5, 긴 선 10, 삼각형 50 kt를 합산하세요. 원은 거의 무풍입니다.']
};
function fillWind(slot){
 slot.replaceChildren();
 slot.hidden=graphicsReset||!ready||street||!labels().includes('wind');
 if(slot.hidden)return;
 const input=child('[data-wind-level]');if(!input)return;
 const [,level,weak,strong]=windCopy[lang]||windCopy.en;
 const select=input.cloneNode(true);select.value=input.value;select.removeAttribute('aria-describedby');
 const label=el('label','',level);label.append(select);
 const scale=el('div','wind-bands');
 const ends=el('div','wind-ends');ends.append(el('span','',weak),el('span','','m/s'),el('span','',strong));
 function paint(){
  scale.replaceChildren();
  for(const [speed,color,width] of window.PanoraeWindScale(select.value)){
   const band=el('span','',speed+'+'),line=el('i');
   line.style.backgroundColor=color;line.style.height=Math.round(width*2)+'px';band.prepend(line);scale.append(band);
  }
 }
 select.onchange=()=>{change(input,select.value);paint()};paint();slot.append(label,scale,ends,el('p','wind-hint',(windHints[lang]||windHints.en)[mode==='research'?2:mode==='learn'?1:0]));
}
window.windLayerRow=(item,label)=>{
 if(!pages[page.id]||key(item)!=='wind')return null;
 const wrap=el('div','wind-options'),slot=el('div','wind-settings');
 label.lastChild.textContent=(windCopy[lang]||windCopy.en)[0];
 wrap.append(label,slot);fillWind(slot);return wrap;
};
function fillSea(slot){
 slot.replaceChildren();
 const input=ready&&child('[data-sea-clarity]');
 slot.hidden=!input||street||!labels().includes('seafloor');
 if(slot.hidden)return;
 const control=input.cloneNode(true),value=el('output');
 control.removeAttribute('aria-describedby');control.value=input.value;
 const label=el('label','',tr('Water transparency','海水透明度')+' ');
 const update=()=>{change(input,control.value,'input');value.textContent=control.value+'%'};
 control.oninput=update;update();label.append(value,control);slot.append(label);
}
function state(){
 if(!active())return;
 apply();
 document.querySelectorAll('#left-body .sea-settings').forEach(fillSea);
 const slot=document.querySelector('#left-body .wind-settings');if(slot)fillWind(slot);
 $('planet-info')?.remove();
 const box=section(tr('Data status','数据状态'));box.id='planet-info';
 const list=labels();
 if(ready&&!street){
  const notes=new Set();
  for(const b of doc().querySelectorAll('[data-layer]:checked')){
   const note=b.closest('label')?.querySelector('small')?.textContent;if(note)notes.add(note);
  }
  if(notes.size)box.append(el('p','muted',[...notes].join(' · ')));
 }
 box.append(el('p','feed',ready?'':tr('Loading…','加载中…')));
 const a=el('a','',tr('Data sources','数据来源'));a.href='earth-runtime/credits.html';a.target='_blank';a.rel='noopener';box.append(a);
 $('right-body').prepend(box);info();
}
function tools(){
 $('planet-tools')?.remove();if(!active())return;
 const bar=el('div');bar.id='planet-tools';
 const globeName=graphicsReset?tr('Basic globe','基础地球'):tr('3D Earth','三维地球');
 const map=btn(street?globeName:tr('Street map','街道地图'),()=>{street=!street;point('map',street);layers();state();tools()});
 const select=el('select');select.setAttribute('aria-label',tr('Map layers','地图图层'));
 select.append(new Option(tr('Map layers','地图图层'),''));
 for(const i of items(page).filter(i=>key(i)&&!['map','wind'].includes(key(i))))select.append(new Option((selected.has(i.id)?'✓ ':'')+L(i.label),i.id));
 select.onchange=()=>{const i=items(page).find(v=>v.id===select.value);if(!i)return;street=false;point('map',false);const on=!selected.has(i.id);window.beforeLayerChange(i,on);on?selected.add(i.id):selected.delete(i.id);layers();right()};
 bar.append(map);
 bar.append(select);$('workbench-bar').append(bar);
 $('type-badge').textContent=street?tr('Street map','街道地图'):globeName;
 $('visual-note').textContent=street?'OpenStreetMap':graphicsReset?(child('#earth-engine-status')?.textContent||globeName):tr('Click for elevation, depth and weather','点击查询海拔、水深及天气');
}
const previousRight=right;
right=function(){previousRight();if(active()){state();tools()}};
const previousLayersView=layers;
layers=function(){previousLayersView();if(active()){
 const n=$('left-body').querySelector(':scope > .notice:last-child');if(n)n.textContent=tr('◆ Connected to the map. Other layers are for planning only.','◆ 已接入地图，其余仅用于研究计划。');
}};
function sync(){
 const live=active();document.body.classList.toggle('planet',live);
 $('image-clip').hidden=live;$('background').hidden=live;
 if(!live){focus=null;if(frame)frame.onload=null;frame?.remove();frame=null;ready=false;lastArea='';$('planet-tools')?.remove();return}

 if(currentPage!==page.id){if(ready)frame?.contentWindow.EarthView?.reportPin?.();currentPage=page.id;street=labels().includes('map')}
 document.querySelector('.timeline').hidden=true;
 $('footnote').textContent=tr('◆ Map layer · Check source times and coverage. Other selections are planning tools.','◆ 地图图层 · 请查看来源时间与覆盖范围。其他选项用于研究计划。');
 if(!frame){
  frame=el('iframe');frame.id='planet-frame';frame.title=earthEntryLabels[lang]||earthEntryLabels.en;
  if(graphicsReset)frame.dataset.basic='true';
  else frame.addEventListener('panorae-graphics-reset',replaceLostGlobe,{once:true});
  frame.onload=()=>{ready=true;
 // The place to come back to after a graphics reset: applied now (basic globe) and again when the 3D viewer reports
 // ready, because the frame's load event can come before the 3D viewer exists.
 const back=restorePoint;restorePoint=null;
 const goBack=()=>{if(back&&Number.isFinite(back.lat)&&Number.isFinite(back.lon))frame?.contentWindow?.EarthView?.location(back.lat,back.lon)};
 goBack();
 doc().addEventListener('panorae-view',e=>{street=e.detail==='map';point('map',street);layers();state();tools()});doc().addEventListener('panorae-ready',()=>{goBack();
  for(const selector of ['[data-weathermap-field]','[data-wind-level]'])child(selector)?.dispatchEvent(new frame.contentWindow.Event('change'));
  state()
 });state();tools()};
  frame.src='earth-runtime/index.html';$('illustration').append(frame);
 }
 tools();state();
}
for(const [name,selector,n] of [['plus','[data-zoom-in]',1],['minus','[data-zoom-out]',-1],['reset-view','[data-reset]',0]]){
 const b=$(name),old=b.onclick;
 b.onclick=e=>{if(!active())return old?.call(b,e);if(!ready)return;
 if(street){frame.contentWindow.EarthStreetControl?.(n)}else child(selector)?.click()};
}
const oldScienceView=renderScience;renderScience=function(){window.stopReports?.();oldScienceView();sync()};
const oldPage=render;render=function(){oldPage();const a=$('interactive-earth-link');if(a){a.textContent=earthEntryLabels[lang]||earthEntryLabels.en;a.title=earthEntryCopy[lang]||earthEntryCopy.en}sync()};
setInterval(()=>{if(ready&&active()&&!document.hidden){info();if(focus||(studyBounds&&!lastArea))apply()}},2000);
render();
})();
