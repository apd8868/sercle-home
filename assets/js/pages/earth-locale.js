/* Explorer-only language preference; local UI and data provenance remain explicit. */
(function(){
'use strict';
const keys='explore living desc atmos cloud archival wind illustrative storm stormNote rain rainNote snow geo quake quakeNote volcano volcanoNote geography labels labelsNote disclaimer attribution credits globe map hint openMap go streets placeLabel placePlaceholder home globeAria zoomIn zoomOut reset auto mapTitle language connectingQuake connectingEvents connectingRain quakeCount stale unavailableQuake eventCount unavailableEvents unavailableRain latitude longitude pano satellite panoNote engineLoading engineReady engineFallback precipLegend mapNames mapFallback windIllustration'.split(' ');
const values={
en:['Explore Earth','Living planet','Discover the forces shaping our world.','Atmosphere','Cloud cover','Archival satellite texture','Wind & air currents','Illustrative animation','Severe storms','NASA reported events · illustrative swirl','Precipitation','NASA IMERG estimates','Snowfall','Geological activity','Earthquakes','USGS feed when available','Volcanoes','NASA reported events; not live alerts','Geography','Geographic labels','Countries, capitals and cities by zoom level','Wind and snow are illustrative. Clouds are archival. Reported natural events are not emergency alerts.','Imagery: NASA/NOAA. Data: USGS, NASA EONET and IMERG.','Credits','3D Earth','Street map','Drag to rotate · Scroll to zoom','Open map separately','Go somewhere','Explore streets','Find a place','Choose location','Sercle home','Drag the Earth to rotate; scroll to zoom','Zoom in','Zoom out','Reset globe','Auto rotate','Interactive OpenStreetMap street map','Language','Earthquakes: connecting to USGS…','Storms & volcanoes: connecting to NASA…','Precipitation: connecting to NASA…','Earthquakes: USGS · {0} events',' · last available','Earthquakes: feed unavailable','NASA EONET · {0} storms, {1} volcano events','NASA EONET unavailable','Precipitation data unavailable','Lat','Lon',"360° street imagery (Google Maps)","Satellite imagery (Google Maps)","External imagery where available; not live video.","Loading Earth engine…","Cesium · 3D Earth","Basic globe · 3D engine unavailable","Rain: green → red · Snow: cyan → purple","Names follow the selected language where map data provides a translation.","Vector map unavailable; fallback map uses local names.","Illustrative wind direction — not live"],
'zh-CN':['探索地球','鲜活星球','探索塑造我们世界的自然力量。','大气','云层','历史卫星纹理','风与气流','示意动画','强风暴','NASA 报告事件 · 示意涡旋','降水','NASA IMERG 估算数据','降雪','地质活动','地震','USGS 数据源（可用时）','火山','NASA 报告事件；非实时警报','地理','地理标签','按缩放级别显示国家、首都和城市','风和雪为示意动画，云层为历史影像。报告的自然事件并非紧急警报。','影像：NASA/NOAA。数据：USGS、NASA EONET 和 IMERG。','资料来源','三维地球','街道地图','拖动旋转 · 滚动缩放','单独打开地图','前往地点','探索街道','查找地点','选择地点','返回 Sercle 首页','拖动地球旋转，滚动缩放','放大','缩小','重置地球','自动旋转','交互式 OpenStreetMap 街道地图','语言','地震：正在连接 USGS…','风暴及火山：正在连接 NASA…','降水：正在连接 NASA…','地震：USGS · {0} 个事件',' · 上次可用数据','地震：数据源不可用','NASA EONET · {0} 个风暴、{1} 个火山事件','NASA EONET 暂不可用','降水数据不可用','纬度','经度',"360° 街景（Google 地图）","卫星影像（Google 地图）","外部影像取决于地区覆盖，并非实时视频。","正在加载地球引擎…","Cesium · 三维地球","基础地球 · 三维引擎暂不可用","雨：绿色至红色 · 雪：青色至紫色","地图数据有对应译名时，地名会随所选语言切换。","矢量地图暂不可用；备用地图使用当地名称。","示意风向 · 非实时"],
'zh-TW':['探索地球','鮮活星球','探索塑造我們世界的自然力量。','大氣','雲層','歷史衛星紋理','風與氣流','示意動畫','強風暴','NASA 回報事件 · 示意渦旋','降水','NASA IMERG 估算資料','降雪','地質活動','地震','USGS 資料來源（可用時）','火山','NASA 回報事件；非即時警報','地理','地理標籤','依縮放程度顯示國家、首都及城市','風和雪為示意動畫，雲層為歷史影像。回報的自然事件並非緊急警報。','影像：NASA/NOAA。資料：USGS、NASA EONET 和 IMERG。','資料來源','三維地球','街道地圖','拖曳旋轉 · 捲動縮放','另開地圖','前往地點','探索街道','尋找地點','選擇地點','返回 Sercle 首頁','拖曳地球旋轉，捲動縮放','放大','縮小','重設地球','自動旋轉','互動式 OpenStreetMap 街道地圖','語言','地震：正在連線 USGS…','風暴及火山：正在連線 NASA…','降水：正在連線 NASA…','地震：USGS · {0} 個事件',' · 上次可用資料','地震：資料來源無法使用','NASA EONET · {0} 個風暴、{1} 個火山事件','NASA EONET 暫時無法使用','降水資料無法使用','緯度','經度',"360° 街景（Google 地圖）","衛星影像（Google 地圖）","外部影像取決於地區覆蓋，並非即時影片。","正在載入地球引擎…","Cesium · 三維地球","基礎地球 · 三維引擎暫無法使用","雨：綠色至紅色 · 雪：青色至紫色","地圖資料有對應譯名時，地名會依所選語言切換。","向量地圖暫不可用；備用地圖使用當地名稱。","示意風向 · 非即時"],
es:['Explorar la Tierra','Planeta vivo','Descubre las fuerzas que modelan nuestro mundo.','Atmósfera','Nubosidad','Textura satelital histórica','Viento y corrientes de aire','Animación ilustrativa','Tormentas intensas','Eventos de NASA · remolino ilustrativo','Precipitación','Estimaciones NASA IMERG','Nevadas','Actividad geológica','Terremotos','Datos USGS cuando estén disponibles','Volcanes','Eventos de NASA; no son alertas en tiempo real','Geografía','Etiquetas geográficas','Países, capitales y ciudades según el zoom','El viento y la nieve son ilustrativos. Las nubes son históricas. Los eventos no son alertas de emergencia.','Imágenes: NASA/NOAA. Datos: USGS, NASA EONET e IMERG.','Créditos','Tierra 3D','Mapa de calles','Arrastra para girar · Desplaza para ampliar','Abrir mapa aparte','Ir a un lugar','Explorar calles','Buscar un lugar','Elegir ubicación','Inicio de Sercle','Arrastra la Tierra para girar; desplaza para ampliar','Acercar','Alejar','Restablecer globo','Rotación automática','Mapa de calles interactivo de OpenStreetMap','Idioma','Terremotos: conectando con USGS…','Tormentas y volcanes: conectando con NASA…','Precipitación: conectando con NASA…','Terremotos: USGS · {0} eventos',' · último dato disponible','Terremotos: datos no disponibles','NASA EONET · {0} tormentas, {1} eventos volcánicos','NASA EONET no disponible','Datos de precipitación no disponibles','Lat','Lon',"Street View 360° (Google Maps)","Imágenes satelitales (Google Maps)","Imágenes externas según disponibilidad; no son vídeos en directo.","Cargando motor terrestre…","Cesium · Tierra 3D","Globo básico · motor 3D no disponible","Lluvia: verde a rojo · Nieve: cian a morado","Los nombres usan el idioma elegido cuando existe una traducción.","Mapa vectorial no disponible; el mapa alternativo usa nombres locales.","Dirección de viento ilustrativa · no en vivo"],
fr:['Explorer la Terre','Planète vivante','Découvrez les forces qui façonnent notre monde.','Atmosphère','Couverture nuageuse','Texture satellite d’archives','Vent et courants d’air','Animation illustrative','Fortes tempêtes','Événements NASA · tourbillon illustratif','Précipitations','Estimations NASA IMERG','Chutes de neige','Activité géologique','Séismes','Données USGS si disponibles','Volcans','Événements NASA ; pas d’alertes en direct','Géographie','Libellés géographiques','Pays, capitales et villes selon le zoom','Le vent et la neige sont illustratifs. Les nuages sont historiques. Les événements ne sont pas des alertes d’urgence.','Images : NASA/NOAA. Données : USGS, NASA EONET et IMERG.','Crédits','Terre 3D','Plan des rues','Faites glisser pour tourner · Défilez pour zoomer','Ouvrir le plan séparément','Aller quelque part','Explorer les rues','Trouver un lieu','Choisir un lieu','Accueil Sercle','Faites glisser la Terre pour tourner ; défilez pour zoomer','Zoom avant','Zoom arrière','Réinitialiser le globe','Rotation automatique','Plan interactif OpenStreetMap','Langue','Séismes : connexion à USGS…','Tempêtes et volcans : connexion à NASA…','Précipitations : connexion à NASA…','Séismes : USGS · {0} événements',' · dernières données disponibles','Séismes : données indisponibles','NASA EONET · {0} tempêtes, {1} événements volcaniques','NASA EONET indisponible','Données de précipitations indisponibles','Lat','Lon',"Vue des rues à 360° (Google Maps)","Images satellite (Google Maps)","Images externes selon disponibilité ; pas de vidéo en direct.","Chargement du moteur terrestre…","Cesium · Terre 3D","Globe de base · moteur 3D indisponible","Pluie : du vert au rouge · Neige : du cyan au violet","Les noms suivent la langue choisie quand une traduction existe.","Carte vectorielle indisponible ; la carte de secours utilise les noms locaux.","Direction du vent illustrative · non en direct"],
ja:['地球を探索','生きた惑星','世界を形づくる自然の力を探る。','大気','雲の分布','過去の衛星画像','風と気流','イメージアニメーション','激しい嵐','NASA の報告イベント・渦はイメージ','降水','NASA IMERG 推定値','降雪','地質活動','地震','USGS データ（取得可能時）','火山','NASA の報告イベント・リアルタイム警報ではありません','地理','地理ラベル','ズームに応じた国・首都・都市','風と雪はイメージです。雲は過去の画像です。報告された自然事象は緊急警報ではありません。','画像：NASA/NOAA。データ：USGS、NASA EONET、IMERG。','出典','3D 地球','街路地図','ドラッグで回転・スクロールで拡大縮小','別画面で地図を開く','場所へ移動','街を探索','場所を探す','場所を選択','Sercle ホーム','地球をドラッグして回転、スクロールで拡大縮小','拡大','縮小','地球をリセット','自動回転','操作可能な OpenStreetMap 街路地図','言語','地震：USGS に接続中…','嵐と火山：NASA に接続中…','降水：NASA に接続中…','地震：USGS · {0} 件',' · 最後に取得したデータ','地震：データ取得不可','NASA EONET · 嵐 {0} 件、火山 {1} 件','NASA EONET 取得不可','降水データ取得不可','緯度','経度',"360° ストリートビュー（Google マップ）","衛星画像（Google マップ）","外部画像は提供地域のみ。ライブ映像ではありません。","地球エンジンを読み込み中…","Cesium · 3D 地球","基本地球 · 3D エンジン取得不可","雨：緑から赤 · 雪：シアンから紫","地図データに翻訳がある名称は選択した言語で表示します。","ベクトル地図は利用できません。代替地図は現地名を使用します。","風向のイメージ · リアルタイムではありません"],
ko:['지구 탐험','살아 있는 행성','세상을 형성하는 자연의 힘을 탐험하세요.','대기','구름 분포','과거 위성 영상','바람과 기류','예시 애니메이션','강한 폭풍','NASA 보고 사건 · 소용돌이는 예시','강수','NASA IMERG 추정치','강설','지질 활동','지진','USGS 데이터(사용 가능 시)','화산','NASA 보고 사건 · 실시간 경보 아님','지리','지리 이름표','확대 수준에 따른 국가, 수도 및 도시','바람과 눈은 예시입니다. 구름은 과거 영상입니다. 보고된 자연 사건은 긴급 경보가 아닙니다.','영상: NASA/NOAA. 데이터: USGS, NASA EONET 및 IMERG.','출처','3D 지구','거리 지도','끌어서 회전 · 스크롤로 확대','지도 별도 열기','장소 이동','거리 탐험','장소 찾기','위치 선택','Sercle 홈','지구를 끌어서 회전하고 스크롤로 확대','확대','축소','지구 초기화','자동 회전','대화형 OpenStreetMap 거리 지도','언어','지진: USGS 연결 중…','폭풍 및 화산: NASA 연결 중…','강수: NASA 연결 중…','지진: USGS · {0}건',' · 마지막 사용 가능 데이터','지진: 데이터 사용 불가','NASA EONET · 폭풍 {0}건, 화산 {1}건','NASA EONET 사용 불가','강수 데이터 사용 불가','위도','경도',"360° 거리뷰(Google 지도)","위성 영상(Google 지도)","외부 영상은 제공 지역에 한하며 실시간 영상이 아닙니다.","지구 엔진 로딩 중…","Cesium · 3D 지구","기본 지구 · 3D 엔진 사용 불가","비: 초록에서 빨강 · 눈: 청록에서 보라","번역이 있는 지명은 선택한 언어로 표시됩니다.","벡터 지도를 사용할 수 없습니다. 대체 지도는 현지 이름을 사용합니다.","예시 풍향 · 실시간 아님"]
};
const select=document.getElementById('earth-language');
const dict=Object.fromEntries(Object.entries(values).map(([lang,arr])=>[lang,Object.fromEntries(keys.map((k,i)=>[k,arr[i]]))]));
let lang='en';
const match=x=>dict[x]?x:x?.toLowerCase().startsWith('zh')?(/tw|hk|hant/i.test(x)?'zh-TW':'zh-CN'):dict[x?.split('-')[0]]?x.split('-')[0]:'en';
try{lang=match(localStorage.getItem('sercle-earth-language')||navigator.language);}catch(_){lang=match(navigator.language);}
function t(key,...args){return (dict[lang]?.[key]||dict.en[key]||key).replace(/\{(\d+)\}/g,(_,i)=>args[i]??'');}
const cityNames={
 'San Francisco':['旧金山','舊金山','San Francisco','San Francisco','サンフランシスコ','샌프란시스코'],
 'New York':['纽约','紐約','Nueva York','New York','ニューヨーク','뉴욕'],
 London:['伦敦','倫敦','Londres','Londres','ロンドン','런던'],
 Tokyo:['东京','東京','Tokio','Tokyo','東京','도쿄'],
 Shanghai:['上海','上海','Shanghái','Shanghai','上海','상하이'],
 Paris:['巴黎','巴黎','París','Paris','パリ','파리'],
 Beijing:['北京','北京','Pekín','Pékin','北京','베이징'],
 'Washington, DC':['华盛顿特区','華盛頓特區','Washington D. C.','Washington','ワシントンD.C.','워싱턴 D.C.'],
 'Washington':['华盛顿','華盛頓','Washington','Washington','ワシントン','워싱턴'],
 'New Delhi':['新德里','新德里','Nueva Delhi','New Delhi','ニューデリー','뉴델리'],
 Moscow:['莫斯科','莫斯科','Moscú','Moscou','モスクワ','모스크바'],
 Cairo:['开罗','開羅','El Cairo','Le Caire','カイロ','카이로'],
 Rome:['罗马','羅馬','Roma','Rome','ローマ','로마'],
 Istanbul:['伊斯坦布尔','伊斯坦堡','Estambul','Istanbul','イスタンブール','이스탄불'],
 'Mount Everest':['珠穆朗玛峰','珠穆朗瑪峰','Everest','Everest','エベレスト','에베레스트'],
 'Mount Fuji':['富士山','富士山','Monte Fuji','Mont Fuji','富士山','후지산'],
 'Yangtze River':['长江','長江','Yangtsé','Yangtsé','長江','양쯔강'],
 'Yellow River':['黄河','黃河','Río Amarillo','Fleuve Jaune','黄河','황허'],
 Mumbai:['孟买','孟買','Bombay','Mumbai','ムンバイ','뭄바이'],
 'Sao Paulo':['圣保罗','聖保羅','São Paulo','São Paulo','サンパウロ','상파울루']
};
const countryCodes={China:'CN','United States':'US',Russia:'RU',India:'IN',Brazil:'BR',Australia:'AU',Egypt:'EG',Japan:'JP','United Kingdom':'GB',France:'FR',Italy:'IT',Turkey:'TR'};
function place(name){const i=['zh-CN','zh-TW','es','fr','ja','ko'].indexOf(lang);if(i<0)return name;if(cityNames[name])return cityNames[name][i];try{if(countryCodes[name])return new Intl.DisplayNames([lang],{type:'region'}).of(countryCodes[name]);}catch(_){}return name;}
const originals=new Map();
function translatedStatus(source){
 if(source==='Earthquakes: connecting to USGS…')return t('connectingQuake');
 if(source==='Storms & volcanoes: connecting to NASA…')return t('connectingEvents');
 if(source==='Precipitation: connecting to NASA…')return t('connectingRain');
 if(source==='Earthquakes: feed unavailable')return t('unavailableQuake');
 if(source==='NASA EONET unavailable')return t('unavailableEvents');
 if(source==='Precipitation data unavailable')return t('unavailableRain');
 let m=source.match(/^Earthquakes: USGS · (\d+) events( · last available)?$/);if(m)return t('quakeCount',m[1])+(m[2]?t('stale'):'');
 m=source.match(/^NASA EONET · (\d+) storms, (\d+) volcano events( · last available)?$/);if(m)return t('eventCount',m[1],m[2])+(m[3]?t('stale'):'');
 return source;
}
function refreshStatus(el){const previous=originals.get(el);const source=previous&&el.textContent===previous.rendered?previous.source:el.textContent;const rendered=translatedStatus(source);originals.set(el,{source,rendered});if(el.textContent!==rendered)el.textContent=rendered;}
const statusElements=[...document.querySelectorAll('.quake-status,.event-status,.rain-status')];
const observer=new MutationObserver(records=>{for(const el of new Set(records.map(r=>r.target.nodeType===3?r.target.parentElement:r.target)))if(statusElements.includes(el))refreshStatus(el);});
statusElements.forEach(el=>observer.observe(el,{childList:true,characterData:true,subtree:true}));
function apply(){
 document.documentElement.lang=lang;select.value=lang;select.setAttribute('aria-label',t('language'));
 document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=t(el.dataset.i18n));
 document.querySelectorAll('[data-i18n-aria]').forEach(el=>el.setAttribute('aria-label',t(el.dataset.i18nAria)));
 document.querySelectorAll('[data-i18n-title]').forEach(el=>el.title=t(el.dataset.i18nTitle));
 document.querySelectorAll('[data-place-name]').forEach(el=>el.textContent=place(el.dataset.placeName));
 statusElements.forEach(refreshStatus);
 document.dispatchEvent(new CustomEvent('earth-language-change'));
}
window.EarthLocale={t,place,apply,language:()=>lang};
select.addEventListener('change',()=>{lang=match(select.value);try{localStorage.setItem('sercle-earth-language',lang);}catch(_){}apply();});
apply();
})();
