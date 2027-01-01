# EARTH-PRO-001 feature ledger: one row per Panorae catalog item (extracted live), engine facts + planned source.
import json,sys
rows=json.load(open('catalog-rows.json',encoding='utf-8'))
gibs=set(open('gibs-layers.txt',encoding='utf-8').read().split())
G='NASA GIBS WMTS (public domain / NASA open data)'
# engine facts for connected layers: source, licence, coverage, resolution, update, accuracy, render, query, time, export
E={
'earthquakes':('USGS FDSN/GeoJSON feed','US public domain','global','event points, M4.5+ 24 h / 30 d','~1 min','USGS catalogue location & magnitude errors','points on globe (horizon-culled)','yes: magnitude, depth, time, USGS link','feed window only','no'),
'volcanoes':('NASA EONET volcanoes','NASA open data','global','event points','EONET ingest (hours)','reported location','points','yes: title, date, source link','30 d window','no'),
'storms':('NASA EONET severe storms + tracks','NASA open data','global','track points','hours','reported track','points + track','yes','30 d','no'),
'floods':('NASA EONET floods','NASA open data','global','event points','hours','reported area centroid','points','yes','30 d','no'),
'wildfires':('NASA EONET wildfires','NASA open data','global','event points','hours','reported','points','yes','30 d','no'),
'landslides':('NASA EONET landslides','NASA open data','global','event points','days','reported','points','yes','30 d','no'),
'lightning':('NOAA GOES GLM + EUMETSAT MTG LI (approved relay)','public domain / EUMETSAT data policy','GOES/MTG disks','flash points','~5 min','GLM ~8 km footprint','points','yes','last 10-30 min','no'),
'labels':('Natural Earth + curated GEBCO/GSI/Swiss/NGU names','public domain / per-source (credits.html)','global','label points','static','name anchor, source listed','labels (horizon-culled P1.1)','yes: nearby feature + source','no','no'),
'wind':('NOAA GFS 0.25/1 deg via approved relay','public domain','global','0.25-1 deg, 10 m + levels','6 h runs','model forecast, not observation','particles/arrows/barbs','yes: speed, direction, level, run','forecast hour','no'),
'buildings':('OSM / PLATEAU / GSI 3D buildings','ODbL / CC BY 4.0','OSM global, PLATEAU Japan','footprints + heights','OSM daily tiles','OSM heights partly estimated (labelled)','3D extrusion / 3D Tiles','yes','no','no'),
'roads':('OpenFreeMap (OSM) vector tiles','ODbL','global','z14 vectors','weekly','OSM','lines + names','yes: road name/class','no','no'),
'depthsource':('GEBCO 2024 TID (WMS)','GEBCO licence (free, attribution)','global ocean','15 arc-second','yearly grid','type-identifier, not value','raster','yes: TID code or honest "not identified"','no','no'),
'seafloor':('GEBCO 2024 + GMRT + NOAA NCEI','GEBCO/GMRT CC BY 4.0','global','15 arc-second (GEBCO), GMRT multibeam where present','yearly','grid vs surveyed distinguished','translucent globe + bathymetry','yes: depth + source','no','no'),
'rain':('NASA IMERG (GIBS) + METAR','public domain','60N-60S','0.1 deg, 30 min','30 min (early run)','satellite estimate','raster','yes','recent only','no'),
'snow':('VIIRS/MODIS snow (GIBS) + METAR','public domain','global land','500 m daily','daily','satellite retrieval','raster','yes','day','no'),
'tides':('NOAA CO-OPS + UHSLC (approved relay)','public domain','tide-gauge stations','station','6 min - hourly','gauge observation vs prediction labelled','station points','yes: level, datum, time','station series','no'),
'waves':('PacIOOS WaveWatch III ERDDAP','public domain','global','0.5 deg','hourly model','model','raster','yes','forecast hour','no'),
'weathermap:temperature':('NOAA GFS 2 m (relay)','public domain','global','0.25 deg','6 h runs','model','raster','yes','forecast hour','no'),
'weathermap:pressure':('NOAA GFS MSLP (relay)','public domain','global','0.25 deg','6 h','model','raster + isobars','yes','forecast hour','no'),
'weathermap:humidity':('NOAA GFS RH (relay)','public domain','global','0.25 deg','6 h','model','raster','yes','forecast hour','no'),
'clouds':('GOES/Himawari/Meteosat IR (GIBS/EUMETSAT)','public domain / EUMETSAT CC BY 4.0','geostationary disks + polar MODIS','2 km IR','10-15 min','observation','raster','status line','recent','no'),
'daynight':('computed solar terminator','astronomy (computed)','global','exact','continuous','NOAA solar algorithm','shading','no','clock','no'),
'terrain':('Cesium World Terrain / AWS Terrain Tiles + 250 m contours','per source (credits)','global','~30 m land','static','DEM value, not surveyed summit','terrain + contours','yes: elevation + source','no','no'),
'currents':('NOAA AOML drifter climatology (validated vs HF radar, 109 drifters)','public domain','global ocean','0.5 deg','climatology','r(u)=0.55 vs drifters','arrows/particles','yes','no (climatology)','no'),
'ocean':('GHRSST MUR SST + sea ice (GIBS)','public domain','global ocean','1 km','daily','L4 analysis','raster','yes','day','no'),
'map':('OpenStreetMap street map (MapLibre)','ODbL','global','street','continuous','OSM','2D map','yes','no','no'),
'metar':('NOAA AWC METAR (approved relay)','public domain','stations','station','hourly','observation','station points','yes: visibility, weather, time','recent','no'),
}
# plan for items not yet connected: (engine-id, source, licence/access, status)
P={
'Severe weather':('events:severe','EONET severeStorms + NWS CAP (US) alerts','public domain; api.weather.gov needs new CSP host','TODO'),
'Tsunamis':('events:tsunami','NOAA NCEI Global Historical Tsunami DB (gis.ngdc.noaa.gov, already in CSP)','public domain','TODO'),
'Confirmed reports':('events:filter-confirmed','EONET closed/confirmed + USGS reviewed status','public domain','TODO'),
'Official alerts':('events:filter-alerts','USGS PAGER alert level, GDACS alerts (new host) ','public domain / GDACS terms','TODO'),
'Forecasts / risk outlooks':('events:filter-outlook','GFS/ WW3 model fields already connected; NHC outlooks (new host)','public domain','TODO'),
'Archived events':('events:filter-archive','USGS FDSN query by date, EONET by date range','public domain','TODO'),
'Plate boundaries':('geo:plates','Bird (2003) PB2002 boundaries, bundled GeoJSON','ODC-BY 1.0 (fraxen/tectonicplates)','TODO'),
'Air quality (PM2.5, ozone)':('gibs:MERRA2_Dust_Surface_Mass_Concentration_PM25_Monthly + OMPS_Ozone_Total_Column',G,'TODO'),
'Wind gusts':('gfs:gust','NOAA GFS GUST surface via approved GFS relay (same relay, new field)','public domain','TODO'),
'Weather fronts':('fronts','NOAA WPC coded surface bulletin (new host) or GFS-derived thermal front parameter (computed, labelled)','public domain','TODO'),
'Salinity':('gibs:SMAP_L3_Sea_Surface_Salinity_CAP_Monthly',G,'TODO'),
'Deep currents':('ocean:deep','HYCOM/ Argo ANDRO deep velocity (needs relay)','Owner decision (new relay)','BLOCKED'),
'Temperature at depth':('ocean:argo-t','Argo gridded (RG climatology, bundled coarse) ','Argo data free, cite','TODO'),
'Chlorophyll':('gibs:MODIS_Aqua_L2_Chlorophyll_A / OCI_PACE_Chlorophyll_a',G,'TODO'),
'Marine heatwaves':('gibs:GHRSST_L4_MUR_Sea_Surface_Temperature_Anomalies (anomaly; MHW class computed & labelled)',G,'TODO'),
'Ocean pH / acidification':('ocean:ph','NOAA OCADS / Copernicus (needs account) ','Owner decision if account needed','TODO'),
'Dissolved oxygen':('ocean:o2','World Ocean Atlas 2023 (NCEI, bundled coarse climatology)','public domain','TODO'),
'Plate velocity (mm/yr)':('geo:velocity','computed from published MORVEL56 NNR Euler poles (Argus et al. 2011)','published model parameters','TODO'),
'Fault lines':('geo:faults','GEM Global Active Faults, bundled simplified','CC BY-SA 4.0','TODO'),
'Crustal deformation':('geo:strain','Global Strain Rate Model v2.1 (Kreemer 2014) bundled coarse','CC BY (check)','TODO'),
'Earthquake depth':('earthquakes:depth','USGS feed depth field (already loaded) coloured by depth','public domain','TODO'),
'Tsunami reports':('events:tsunami','NOAA NCEI tsunami events (in CSP)','public domain','TODO'),
'Interior cross-section':('geo:interior','PREM (Dziewonski & Anderson 1981) 1-D model, rendered as labelled section','published model','TODO'),
'Gravity field':('gibs?/ geo:gravity','EGM2008 free-air anomaly coarse grid (NGA, bundled)','public domain (NGA)','TODO'),
'Forest cover':('bio:forest','Hansen GFC tree cover 2000 (tiles need new host) / GIBS IGBP forest classes','CC BY 4.0 / GIBS','TODO'),
'Wetlands':('gibs:MODIS_Combined_L3_IGBP_Land_Cover_Type_Annual (class 11 permanent wetlands)',G,'TODO'),
'Vegetation index (NDVI)':('gibs:MODIS_Aqua_L3_NDVI_16Day',G,'TODO'),
'Land cover change':('gibs:MODIS_Combined_L3_IGBP_Land_Cover_Type_Annual (year A vs year B)',G,'TODO'),
'Species observations':('bio:gbif','GBIF occurrence density tiles (api.gbif.org, new CSP host)','CC0/CC BY per dataset','TODO'),
'Habitat range':('bio:range','IUCN ranges need licence/account','Owner decision','BLOCKED'),
'Migration routes':('bio:migration','Movebank open studies (account for most)','Owner decision','BLOCKED'),
'Biodiversity richness':('bio:richness','GBIF species-count hex aggregation (computed, labelled sampling bias)','CC BY','TODO'),
'Coral reefs':('bio:coral','UNEP-WCMC warm-water coral reefs (licence: non-commercial?)','check licence; else Allen Coral Atlas (CC BY 4.0)','TODO'),
'Temperature anomaly':('gibs:GHRSST_L4_MUR_Sea_Surface_Temperature_Anomalies / MERRA2 monthly',G,'TODO'),
'Atmospheric CO₂':('co2','NOAA GML Mauna Loa + global monthly (gml.noaa.gov, new host; bundled series)','public domain','TODO'),
'Methane':('gibs:AIRS_L3_Methane_400hPa_Volume_Mixing_Ratio_Monthly_Day',G,'TODO'),
'Precipitation anomaly':('gibs:GLDAS_Surface_Total_Precipitation_Rate_Monthly (vs climatology computed)',G,'TODO'),
'Drought':('gibs:NDH_Drought_Hazard_Frequency_Distribution_1980-2000 (hazard, labelled historical)',G,'TODO'),
'Sea level change':('gibs:JPL_MEaSUREs_L4_Sea_Surface_Height_Anomalies',G,'TODO'),
'Sea ice extent':('gibs:AMSRU2_Sea_Ice_Concentration_12km (15 % extent contour)',G,'TODO'),
'Snow cover':('gibs:MODIS_Terra_L3_Snow_Cover_Monthly_Average_Pct',G,'TODO'),
'Glaciers':('cryo:rgi','RGI 7.0 outlines (CC BY 4.0), simplified bundle','CC BY 4.0','TODO'),
'Ice sheet mass':('gibs:GRACE_Tellus_Liquid_Water_Equivalent_Thickness_Mascon_CRI',G,'TODO'),
'Permafrost':('cryo:permafrost','ESA CCI permafrost / NSIDC Brown et al. map (bundled)','CC BY 4.0 / public','TODO'),
'Soil moisture':('gibs:LPRM_AMSR2_Surface_Soil_Moisture_C1_Band_Day_Daily',G,'TODO'),
'Surface runoff':('gibs:GLDAS (runoff layer if listed) / MERRA2',G,'TODO'),
'Groundwater':('gibs:GRACE_Tellus_Liquid_Water_Equivalent_Thickness_Mascon_CRI (total water storage, labelled)',G,'TODO'),
'Land cover':('gibs:MODIS_Combined_L3_IGBP_Land_Cover_Type_Annual',G,'TODO'),
'Erosion risk':('land:erosion','JRC GloSEM (licence check)','check licence','TODO'),
'Flood extent':('gibs:MODIS_Combined_Flood_2-Day',G,'TODO'),
'Water resource change':('gibs:GRACE_Tellus ... trend (computed)',G,'TODO'),
'SSP1-1.9 (very low)':('future:ssp','IPCC AR6 WGI Atlas CMIP6 ensemble (bundled coarse grids) / NASA NEX-GDDP (AWS S3 open)','CC BY 4.0','TODO'),
'Plate motion':('future:plates','MORVEL Euler-pole forward model (computed, conditional)','published','TODO'),
'Future continents':('future:continents','published scenario (Pangaea Proxima etc.) as teaching schematic, labelled','cite; schematic','TODO'),
'Ocean basins':('future:basins','computed from plate model; schematic','computed','TODO'),
'Solar evolution':('future:sun','standard solar model luminosity curve (Bahcall 2001)','published','TODO'),
'Habitability':('future:habitability','published estimates (Kasting; Wolf & Toon) as labelled ranges','published','TODO'),
'Uncertainty':('future:uncertainty','CMIP6 ensemble spread (5-95 %)','CC BY 4.0','TODO'),
'Solar X-rays':('swpc:xrays','NOAA SWPC GOES X-ray JSON (services.swpc.noaa.gov, new exact CSP host)','public domain','TODO'),
'Sunspots':('swpc:sunspots','SWPC observed solar cycle JSON / SILSO','public domain / CC BY-NC (SILSO) -> use SWPC','TODO'),
'Coronal mass ejections':('swpc:cme','NASA DONKI CME (api.nasa.gov needs key) -> SWPC WSA-Enlil products','public domain','TODO'),
'Solar flares':('swpc:flares','SWPC GOES flare events JSON','public domain','TODO'),
'Solar wind':('swpc:wind','SWPC RTSW plasma/mag JSON','public domain','TODO'),
'Magnetosphere':('swpc:magnetosphere','Shue et al. 1998 magnetopause from live solar wind (computed, labelled model)','published model','TODO'),
'Geomagnetic activity (Kp)':('swpc:kp','SWPC planetary K-index JSON','public domain','TODO'),
'Radiation belts':('swpc:belts','SWPC GOES electron flux + AE8/AP8 schematic (labelled)','public domain','TODO'),
'Ionosphere':('swpc:tec','SWPC US-TEC / GloTEC products','public domain','TODO'),
'Auroral oval':('swpc:ovation','SWPC OVATION aurora JSON','public domain','TODO'),
'Visibility outlook':('swpc:ovation-outlook','SWPC OVATION + cloud cover (computed, labelled)','public domain','TODO'),
'Spatial measurement':('lab:measure','computed (geodesic distance/area, WGS84)','—','TODO'),
'Time series':('lab:timeseries','from connected layers (station series, GIBS time)','—','TODO'),
'Dataset comparison':('lab:compare','swipe / difference of two connected layers','—','TODO'),
'Vertical cross-section':('lab:section','GFS levels (relay) + terrain/bathymetry profile','—','TODO'),
}
EH={'Hadean':'4.6-4.0 Ga','Archean':'4.0-2.5 Ga','Proterozoic':'2.5 Ga-539 Ma','Phanerozoic':'539 Ma-present','Paleozoic':'539-252 Ma','Mesozoic':'252-66 Ma','Cenozoic':'66 Ma-present'}
out=[];seen={}
for r in rows:
  lab=r['label'][0]
  e=r.get('key')
  rec={'id':r['id'],'page':r['page'],'pageZh':r['pageName'][1],'section':r['section'][1],'name':r['label'][1]+' / '+lab,'connected':r['connected'],'engine':e}
  if r['connected']:
    f=E.get(e,('?',)*10);rec.update(zip(['source','licence','coverage','resolution','update','accuracy','render','query','timeline','export'],f));rec['status']='CONNECTED (re-verify P2)'
  else:
    if lab in EH: rec.update(engine='history:gts',source='ICS International Chronostratigraphic Chart 2024/12 (time span '+EH[lab]+') + GPlates/EarthByte paleogeography (CC BY 4.0)',licence='CC BY 4.0',status='TODO')
    elif r['page']=='earth-history': rec.update(engine='history:'+lab,source='EarthByte GPlates models (Müller 2022, Merdith 2021) rasters/GeoJSON via gws.gplates.org (new host) or bundled',licence='CC BY 4.0',status='TODO')
    elif r['page']=='future-earth' and lab.startswith('SSP'): rec.update(engine='future:ssp',source=P['SSP1-1.9 (very low)'][1],licence='CC BY 4.0',status='TODO')
    elif r['page']=='future-earth' and lab in('Temperature anomaly','Sea level change','Ice extent'): rec.update(engine='future:'+lab,source='IPCC AR6 / CMIP6 (temperature, precipitation), AR6 sea-level projections (NASA tool, CC BY 4.0)',licence='CC BY 4.0',status='TODO')
    elif lab=='Uncertainty' and r['page']=='research-lab': rec.update(engine='lab:uncertainty',source='per-layer stated uncertainty + ensemble spread',licence='—',status='TODO')
    elif lab in P:
      t=P[lab]; eng,src,lic,st=(t if len(t)==4 else (t[0],'NASA GIBS '+t[0][5:],t[1],t[2])); rec.update(engine=eng,source=src,licence=lic,status=st)
    else: rec.update(engine='?',source='to research',licence='?',status='TODO')
    for k in ['coverage','resolution','update','accuracy','render','query','timeline','export']: rec.setdefault(k,'record on connection')
    g=[x for x in (rec['engine'].replace('gibs:','').split(' ')[0],) if rec['engine'].startswith('gibs:')]
    if g: rec['gibsVerified']=g[0] in gibs
  rec['test']='pending'
  out.append(rec)
json.dump(out,open(sys.argv[1]+'/ledger.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
n=len(out);c=sum(x['connected'] for x in out);b=sum(x['status']=='BLOCKED' for x in out)
L=['# EARTH-PRO-001 功能台账 / Feature ledger','',f'生成时间 2026-12-31 PT；来源：正式站 Panorae 目录（无头读取）。共 {n} 项（Owner 基线 205；差异见下），已接入 {c}，待接入 {n-c}，其中 BLOCKED {b}。','',
 '差异：全球自然事件页的 4 个"事件筛选"按钮和"海啸"在正式站都未接入，本台账计 6 项待接入（Owner 表为 1）。若按 Owner 口径不计筛选按钮，则为 206/205，相差 1 项待 Owner 确认。','',
 '## 共用同一底层图层的按钮（P2 必须拆分为独立控制）','','- 海洋：海表温度 / 海冰 → 同一个 ocean 图层','- 海洋：潮汐 / 海平面异常 → 同一个 tides 图层','- 陆地与水文：河流网络名称 / 湖泊与水库名称 → 同一个 labels 图层（并与"地理标注"相同）','- 地球全景：海温、海冰（ocean）；雨雪在各页拆成 rain / snow 已独立','',
 '| 编号 | 页面 | 分组 | 功能 | 状态 | 引擎 | 数据来源 | 授权 | 覆盖 | 分辨率 | 更新 | 精度/不确定性 | 渲染 | 点击查询 | 时间轴 | 导出 | 测试 |','|'+'---|'*17]
for x in out:
  L.append('| '+' | '.join(str(x.get(k,'')).replace('|','/') for k in ['id','pageZh','section','name','status','engine','source','licence','coverage','resolution','update','accuracy','render','query','timeline','export','test'])+' |')
open(sys.argv[1]+'/FEATURE-LEDGER.md','w',encoding='utf-8').write('\n'.join(L)+'\n')
print(n,c,b,sum(1 for x in out if x.get('gibsVerified') is False),[x['engine'] for x in out if x.get('gibsVerified') is False])
