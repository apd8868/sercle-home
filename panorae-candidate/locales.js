// Sercle Earth Explorer locale family: en, zh-CN, zh-TW, es, fr, ja, ko.
// Native-language core navigation, scientific vocabulary and controls.
// Untranslated specialized prose is deliberately retained in English.
(function(){
'use strict';
const langs=[['en','English'],['zh','简体中文'],['zh-TW','繁體中文'],['es','Español'],['fr','Français'],['ja','日本語'],['ko','한국어']];
const dict=Object.create(null);
const rows=`
Computed|Calculado|Calculé|計算値|계산값
Daily analysis|Análisis diario|Analyse quotidienne|日次解析|일일 분석
Depth sources|Fuentes de profundidad|Sources de profondeur|水深データの出典|수심 자료 출처
Model forecast|Pronóstico de modelo|Prévision de modèle|モデル予報|모델 예보
Not connected · design reference|No conectado · referencia de diseño|Non connecté · référence de conception|未接続 · デザイン参考|미연결 · 디자인 참고
Observed + tide prediction|Observado + predicción de marea|Observé + prédiction de marée|実測値と天文潮予測|실측 및 조석 예측
Observed · near real time|Observado · casi en tiempo real|Observé · quasi temps réel|観測 · ほぼリアルタイム|관측 · 준실시간
Precipitation (satellite estimate)|Precipitación (estimación satelital)|Précipitations (estimation satellitaire)|降水量（衛星推定）|강수량(위성 추정)
Reference data (static)|Datos de referencia (estáticos)|Données de référence (statiques)|参照データ（静的）|참조 자료(정적)
Satellite estimate|Estimación satelital|Estimation satellitaire|衛星推定|위성 추정
Satellite observation|Observación satelital|Observation satellitaire|衛星観測|위성 관측
Scenario|Escenario|Scénario|シナリオ|시나리오
Scenario reference|Referencia de escenarios|Référence des scénarios|シナリオ参考値|시나리오 참고값
Seafloor|Fondo marino|Fond marin|海底地形|해저 지형
Snow cover (satellite)|Cobertura de nieve (satélite)|Couverture neigeuse (satellite)|積雪域（衛星）|적설 범위(위성)
Snow cover (satellite) · not snowfall|Cobertura de nieve (satélite) · no nevada|Couverture neigeuse (satellite) · pas les chutes de neige|積雪域（衛星）· 降雪ではありません|적설 범위(위성) · 강설 아님
assessed best estimate|mejor estimación evaluada|meilleure estimation évaluée|評価された最良推定値|평가된 최적 추정치
lower bound of the very likely range (5 %)|límite inferior del rango muy probable (5 %)|borne inférieure de la fourchette très probable (5 %)|可能性が非常に高い範囲の下限（5 %）|가능성이 매우 높은 범위의 하한(5 %)
upper bound of the very likely range (95 %)|límite superior del rango muy probable (95 %)|borne supérieure de la fourchette très probable (95 %)|可能性が非常に高い範囲の上限（95 %）|가능성이 매우 높은 범위의 상한(95 %)
Source: IPCC AR6 WGI Summary for Policymakers, Table SPM.1 (2021). °C relative to 1850–1900, best estimate (very likely range). Assessed from CMIP6 models and observational constraints; scenario projections, not a live or single-year forecast.|Fuente: IPCC AR6 GTI, Resumen para responsables de políticas, tabla SPM.1 (2021). °C respecto a 1850–1900, mejor estimación (rango muy probable). Evaluado a partir de modelos CMIP6 y restricciones observacionales; proyecciones de escenarios, no un pronóstico en tiempo real ni de un solo año.|Source : GIEC AR6 GTI, Résumé à l'intention des décideurs, tableau SPM.1 (2021). °C par rapport à 1850–1900, meilleure estimation (fourchette très probable). Évalué à partir des modèles CMIP6 et de contraintes observationnelles ; projections de scénarios, pas une prévision en temps réel ni pour une seule année.|出典：IPCC AR6 WG1 政策決定者向け要約 表 SPM.1（2021）。1850–1900 年比の °C、最良推定値（可能性が非常に高い範囲）。CMIP6 モデルと観測による制約から評価したシナリオ予測であり、リアルタイムや単年の予報ではありません。|출처: IPCC AR6 WG1 정책결정자를 위한 요약 표 SPM.1(2021). 1850–1900년 대비 °C, 최적 추정치(가능성이 매우 높은 범위). CMIP6 모델과 관측 제약으로 평가한 시나리오 전망이며, 실시간 또는 단일 연도 예보가 아닙니다.
Global Events|Eventos mundiales|Événements mondiaux|世界の自然現象|전 세계 자연재해
Events|Eventos|Événements|イベント|이벤트
Earth Systems|Sistemas terrestres|Systèmes terrestres|地球システム|지구 시스템
Earth Through Time|La Tierra en el tiempo|La Terre à travers le temps|地球の時間変遷|시간 속 지구
Through Time|En el tiempo|À travers le temps|時代をたどる|시간 여행
Space Weather|Clima espacial|Météo spatiale|宇宙天気|우주 기상
Research Lab|Laboratorio científico|Laboratoire scientifique|研究ラボ|연구실
Research|Investigación|Recherche|研究|연구
Explore|Explorar|Explorer|探索|탐색
Learn|Aprender|Apprendre|学ぶ|학습
Living Earth|Tierra viva|Terre vivante|生きた地球|살아 있는 지구
Weather|Meteorología|Météo|気象|기상
Oceans|Océanos|Océans|海洋|해양
Geology|Geología|Géologie|地質|지질
Biosphere|Biosfera|Biosphère|生物圏|생물권
Climate & Cryosphere|Clima y criosfera|Climat et cryosphère|気候と雪氷圏|기후 및 빙권
Land & Water|Tierra y agua|Terres et eaux|陸地と水|육지와 물
Earth History|Historia de la Tierra|Histoire de la Terre|地球の歴史|지구의 역사
Future Earth|Tierra futura|Terre future|未来の地球|미래 지구
Topic|Tema|Thème|テーマ|주제
Workspace|Espacio de trabajo|Espace de travail|ワークスペース|작업 공간
Choose a scientific topic|Elegir tema científico|Choisir un thème scientifique|科学テーマを選択|과학 주제 선택
Earth view|Vista de la Tierra|Vue terrestre|地球ビュー|지구 보기
4D Earth|Tierra 4D|Terre 4D|4D地球|4D 지구
Cross-section|Corte transversal|Coupe transversale|断面図|단면도
Coupled systems|Sistemas acoplados|Systèmes couplés|連成システム|결합 시스템
Data analysis|Análisis de datos|Analyse de données|データ分析|데이터 분석
Data center|Centro de datos|Centre de données|データセンター|데이터 센터
Research projects|Proyectos de investigación|Projets de recherche|研究プロジェクト|연구 프로젝트
Event center|Centro de eventos|Centre des événements|イベントセンター|이벤트 센터
Global event center|Centro mundial de eventos|Centre mondial des événements|世界イベントセンター|세계 이벤트 센터
Event types|Tipos de eventos|Types d’événements|現象の種類|이벤트 유형
Event filters|Filtros de eventos|Filtres d’événements|イベントフィルター|이벤트 필터
Global event categories|Categorías de eventos mundiales|Catégories d’événements mondiaux|世界の現象分類|전 세계 이벤트 분류
Confirmed reports|Informes confirmados|Rapports confirmés|確認済み報告|확인된 보고
Official alerts|Alertas oficiales|Alertes officielles|公式警報|공식 경보
Forecasts / risk outlooks|Pronósticos y perspectivas de riesgo|Prévisions et perspectives de risque|予測・リスク見通し|예보 및 위험 전망
Forecasts|Pronósticos|Prévisions|予報|예보
Risk assessment|Evaluación de riesgos|Évaluation des risques|リスク評価|위험 평가
Archived events|Eventos archivados|Événements archivés|過去の現象|보관된 이벤트
Historical events|Eventos históricos|Événements historiques|歴史的現象|과거 이벤트
Live events|Eventos actuales|Événements en cours|現在の現象|현재 이벤트
Earthquakes|Terremotos|Séismes|地震|지진
Volcanoes|Volcanes|Volcans|火山|화산
Tropical cyclones|Ciclones tropicales|Cyclones tropicaux|熱帯低気圧|열대 저기압
Severe weather|Tiempo extremo|Phénomènes météo extrêmes|激しい気象|극한 기상
Floods|Inundaciones|Inondations|洪水|홍수
Wildfires|Incendios forestales|Feux de forêt|山火事|산불
Tsunamis|Tsunamis|Tsunamis|津波|쓰나미
Landslides|Deslizamientos|Glissements de terrain|地滑り|산사태
Atmosphere|Atmósfera|Atmosphère|大気|대기
Satellite clouds|Nubes por satélite|Nuages satellitaires|衛星雲画像|위성 구름 영상
Wind|Viento|Vent|風|바람
Rain and snow|Lluvia y nieve|Pluie et neige|雨と雪|비와 눈
Storms|Tormentas|Tempêtes|嵐|폭풍
Day and night|Día y noche|Jour et nuit|昼と夜|낮과 밤
Surface and oceans|Superficie y océanos|Surface et océans|地表と海洋|지표 및 해양
Topography|Topografía|Topographie|地形|지형
Ocean currents|Corrientes oceánicas|Courants océaniques|海流|해류
Sea temperature|Temperatura del mar|Température marine|海水温|해수 온도
Geographic labels|Etiquetas geográficas|Noms géographiques|地名|지명
Street map|Mapa de calles|Carte des rues|道路地図|도로 지도
Observation stations|Estaciones de observación|Stations d’observation|観測所|관측소
Natural activity|Actividad natural|Activité naturelle|自然活動|자연 활동
Plate boundaries|Límites de placas|Limites de plaques|プレート境界|판 경계
Wind speed and direction|Velocidad y dirección del viento|Vitesse et direction du vent|風速と風向|풍속 및 풍향
Rain|Lluvia|Pluie|雨|비
Snow|Nieve|Neige|雪|눈
Temperature|Temperatura|Température|気温|기온
Surface pressure|Presión superficial|Pression de surface|地上気圧|지상 기압
Humidity|Humedad|Humidité|湿度|습도
Visibility|Visibilidad|Visibilité|視程|가시거리
Severe weather & air|Tiempo extremo y aire|Météo extrême et air|悪天候と大気|극한 기상 및 대기
Lightning|Rayos|Foudre|雷|번개
Air quality (PM2.5, ozone)|Calidad del aire (PM2.5, ozono)|Qualité de l’air (PM2,5, ozone)|大気質（PM2.5、オゾン）|대기질(PM2.5, 오존)
Wind gusts|Ráfagas de viento|Rafales|突風|돌풍
Weather fronts|Frentes meteorológicos|Fronts météorologiques|気象前線|기상 전선
Ocean dynamics|Dinámica oceánica|Dynamique océanique|海洋力学|해양 역학
Surface currents|Corrientes superficiales|Courants de surface|表層海流|표층 해류
Sea surface temperature|Temperatura superficial del mar|Température de surface de la mer|海面水温|해수면 온도
Wave height|Altura de olas|Hauteur des vagues|波高|파고
Tides|Mareas|Marées|潮汐|조석
Sea level anomaly|Anomalía del nivel del mar|Anomalie du niveau marin|海面水位偏差|해수면 편차
Ocean structure|Estructura oceánica|Structure océanique|海洋構造|해양 구조
Salinity|Salinidad|Salinité|塩分|염분
Deep currents|Corrientes profundas|Courants profonds|深層海流|심층 해류
Temperature at depth|Temperatura en profundidad|Température en profondeur|深層水温|수심별 온도
Seafloor bathymetry|Batimetría del fondo marino|Bathymétrie des fonds marins|海底地形|해저 지형
Marine environment|Medio marino|Milieu marin|海洋環境|해양 환경
Sea ice|Hielo marino|Glace de mer|海氷|해빙
Chlorophyll|Clorofila|Chlorophylle|クロロフィル|엽록소
Marine heatwaves|Olas de calor marinas|Vagues de chaleur marines|海洋熱波|해양 폭염
Ocean pH / acidification|pH y acidificación oceánica|pH et acidification océanique|海洋pH・酸性化|해양 pH 및 산성화
Dissolved oxygen|Oxígeno disuelto|Oxygène dissous|溶存酸素|용존 산소
Tectonics|Tectónica|Tectonique|テクトニクス|판 구조론
Plate velocity (mm/yr)|Velocidad de placas (mm/año)|Vitesse des plaques (mm/an)|プレート速度（mm/年）|판 이동 속도(mm/년)
Fault lines|Fallas|Failles|断層|단층
Crustal deformation|Deformación cortical|Déformation crustale|地殻変動|지각 변형
Geological events|Eventos geológicos|Événements géologiques|地質現象|지질 현상
Earthquake depth|Profundidad sísmica|Profondeur sismique|震源の深さ|진원 깊이
Tsunami reports|Informes de tsunamis|Rapports de tsunami|津波報告|쓰나미 보고
Earth structure|Estructura terrestre|Structure terrestre|地球内部構造|지구 구조
Bathymetry|Batimetría|Bathymétrie|水深地形|수심 지형
Interior cross-section|Corte del interior|Coupe interne|内部断面|내부 단면
Gravity field|Campo gravitatorio|Champ gravitationnel|重力場|중력장
Vegetation|Vegetación|Végétation|植生|식생
Forest cover|Cubierta forestal|Couvert forestier|森林被覆|산림 피복
Wetlands|Humedales|Zones humides|湿地|습지
Vegetation index (NDVI)|Índice de vegetación (NDVI)|Indice de végétation (NDVI)|植生指数（NDVI）|식생 지수(NDVI)
Land cover change|Cambio de cobertura terrestre|Changement d’occupation du sol|土地被覆変化|토지 피복 변화
Biodiversity|Biodiversidad|Biodiversité|生物多様性|생물 다양성
Species observations|Observaciones de especies|Observations d’espèces|種の観測|종 관측
Habitat range|Área de hábitat|Aire d’habitat|生息域|서식 범위
Migration routes|Rutas migratorias|Routes migratoires|移動経路|이동 경로
Biodiversity richness|Riqueza de biodiversidad|Richesse biologique|生物多様性の豊富さ|생물 다양성 풍부도
Marine ecosystems|Ecosistemas marinos|Écosystèmes marins|海洋生態系|해양 생태계
Coral reefs|Arrecifes de coral|Récifs coralliens|サンゴ礁|산호초
Climate indicators|Indicadores climáticos|Indicateurs climatiques|気候指標|기후 지표
Temperature anomaly|Anomalía de temperatura|Anomalie thermique|気温偏差|기온 편차
Atmospheric CO₂|CO₂ atmosférico|CO₂ atmosphérique|大気中CO₂|대기 CO₂
Methane|Metano|Méthane|メタン|메탄
Precipitation anomaly|Anomalía de precipitación|Anomalie des précipitations|降水偏差|강수 편차
Drought|Sequía|Sécheresse|干ばつ|가뭄
Sea level change|Cambio del nivel del mar|Variation du niveau marin|海面水位変化|해수면 변화
Cryosphere|Criosfera|Cryosphère|雪氷圏|빙권
Sea ice extent|Extensión del hielo marino|Étendue de la glace de mer|海氷面積|해빙 면적
Snow cover|Cubierta nival|Couverture neigeuse|積雪域|적설 범위
Glaciers|Glaciares|Glaciers|氷河|빙하
Ice sheet mass|Masa de la capa de hielo|Masse de la calotte glaciaire|氷床質量|빙상 질량
Permafrost|Permafrost|Pergélisol|永久凍土|영구동토
Hydrology|Hidrología|Hydrologie|水文学|수문학
River networks|Redes fluviales|Réseaux fluviaux|河川網|하천망
Lakes and reservoirs|Lagos y embalses|Lacs et réservoirs|湖沼と貯水池|호수 및 저수지
Soil moisture|Humedad del suelo|Humidité du sol|土壌水分|토양 수분
Surface runoff|Escorrentía superficial|Ruissellement de surface|地表流出|지표 유출
Groundwater|Aguas subterráneas|Eaux souterraines|地下水|지하수
Land surface|Superficie terrestre|Surface terrestre|陸地表面|육지 표면
Elevation|Elevación|Altitude|標高|고도
Land cover|Cobertura terrestre|Occupation du sol|土地被覆|토지 피복
Erosion risk|Riesgo de erosión|Risque d’érosion|侵食リスク|침식 위험
Flood extent|Extensión de la inundación|Étendue des inondations|浸水範囲|홍수 범위
Water resource change|Cambio de recursos hídricos|Évolution des ressources en eau|水資源変化|수자원 변화
Eons (major divisions)|Eones (divisiones principales)|Éons (divisions majeures)|累代（主要区分）|누대(주요 구분)
Hadean|Hádico|Hadéen|冥王代|명왕누대
Archean|Arcaico|Archéen|太古代|시생누대
Proterozoic|Proterozoico|Protérozoïque|原生代|원생누대
Phanerozoic|Fanerozoico|Phanérozoïque|顕生代|현생누대
Eras within Phanerozoic|Eras del Fanerozoico|Ères du Phanérozoïque|顕生代の地質代|현생누대의 대
Paleozoic|Paleozoico|Paléozoïque|古生代|고생대
Mesozoic|Mesozoico|Mésozoïque|中生代|중생대
Cenozoic|Cenozoico|Cénozoïque|新生代|신생대
Reconstruction layers|Capas de reconstrucción|Couches de reconstruction|復元レイヤー|복원 레이어
Earth & Moon formation|Formación de la Tierra y la Luna|Formation de la Terre et de la Lune|地球と月の形成|지구와 달의 형성
Ancient continents|Continentes antiguos|Continents anciens|古大陸|고대 대륙
Paleo sea level|Nivel marino antiguo|Paléoniveau marin|古海水準|고대 해수면
Paleoclimate|Paleoclima|Paléoclimat|古気候|고기후
Fossils and extinction events|Fósiles y extinciones|Fossiles et extinctions|化石と絶滅イベント|화석 및 멸종 사건
Origin of life|Origen de la vida|Origine de la vie|生命の起源|생명의 기원
Climate scenarios|Escenarios climáticos|Scénarios climatiques|気候シナリオ|기후 시나리오
Geological & planetary future|Futuro geológico y planetario|Avenir géologique et planétaire|地質・惑星の未来|지질 및 행성의 미래
Plate motion|Movimiento de placas|Mouvement des plaques|プレート運動|판 운동
Future continents|Continentes futuros|Continents futurs|未来の大陸|미래 대륙
Ocean basins|Cuencas oceánicas|Bassins océaniques|海盆|해양 분지
Solar evolution|Evolución solar|Évolution solaire|太陽の進化|태양 진화
Habitability|Habitabilidad|Habitabilité|居住可能性|거주 가능성
Scenario outputs|Resultados del escenario|Résultats du scénario|シナリオ出力|시나리오 결과
Ice extent|Extensión del hielo|Étendue des glaces|氷の範囲|빙하 범위
Uncertainty|Incertidumbre|Incertitude|不確実性|불확실성
Solar activity|Actividad solar|Activité solaire|太陽活動|태양 활동
Solar X-rays|Rayos X solares|Rayons X solaires|太陽X線|태양 X선
Sunspots|Manchas solares|Taches solaires|太陽黒点|태양 흑점
Coronal mass ejections|Eyecciones de masa coronal|Éjections de masse coronale|コロナ質量放出|코로나 질량 방출
Solar flares|Erupciones solares|Éruptions solaires|太陽フレア|태양 플레어
Near-Earth environment|Entorno cercano a la Tierra|Environnement proche de la Terre|地球近傍環境|지구 근접 환경
Solar wind|Viento solar|Vent solaire|太陽風|태양풍
Magnetosphere|Magnetosfera|Magnétosphère|磁気圏|자기권
Geomagnetic activity (Kp)|Actividad geomagnética (Kp)|Activité géomagnétique (Kp)|地磁気活動（Kp）|지자기 활동(Kp)
Radiation belts|Cinturones de radiación|Ceintures de radiation|放射線帯|방사선대
Ionosphere|Ionosfera|Ionosphère|電離圏|전리권
Aurora|Aurora|Aurore|オーロラ|오로라
Auroral oval|Óvalo auroral|Ovale auroral|オーロラオーバル|오로라 타원
Visibility outlook|Perspectiva de visibilidad|Prévision de visibilité|視認性予測|가시성 전망
Analysis|Análisis|Analyse|分析|분석
Spatial measurement|Medición espacial|Mesure spatiale|空間測定|공간 측정
Time series|Serie temporal|Série temporelle|時系列|시계열
Dataset comparison|Comparación de conjuntos de datos|Comparaison des données|データセット比較|데이터셋 비교
Vertical cross-section|Corte vertical|Coupe verticale|鉛直断面|수직 단면
Research tools|Herramientas de investigación|Outils de recherche|研究ツール|연구 도구
Area & perimeter|Área y perímetro|Surface et périmètre|面積と周囲長|면적 및 둘레
Distance|Distancia|Distance|距離|거리
Study region|Región de estudio|Région d’étude|研究領域|연구 지역
Layer comparison|Comparación de capas|Comparaison des couches|レイヤー比較|레이어 비교
Reference comparison|Comparación de referencias|Comparaison des références|参考画像比較|참조 비교
Export plan|Exportar plan|Exporter le plan|計画をエクスポート|계획 내보내기
Scientific concepts|Conceptos científicos|Concepts scientifiques|科学的概念|과학 개념
Explore layers|Explorar capas|Explorer les couches|レイヤーを探索|레이어 탐색
Layer selection|Selección de capas|Sélection de couches|レイヤー選択|레이어 선택
Filter variables…|Filtrar variables…|Filtrer les variables…|変数を絞り込む…|변수 필터링…
Select visible|Seleccionar visibles|Sélectionner visibles|表示項目を選択|표시 항목 선택
Clear page|Limpiar página|Effacer la page|選択を解除|페이지 선택 해제
Understand the science|Comprender la ciencia|Comprendre la science|科学を理解する|과학 이해
Explore this world|Explorar este mundo|Explorer ce monde|この世界を探索|이 세계 탐색
Learn about this topic|Aprender sobre este tema|Découvrir ce thème|このテーマを学ぶ|이 주제 학습
Explore the timeline|Explorar la cronología|Explorer la chronologie|時間軸を探索|시간축 탐색
Data status|Estado de los datos|État des données|データ状態|데이터 상태
Scientific sources|Fuentes científicas|Sources scientifiques|科学資料|과학 자료
Start here|Comenzar aquí|Commencer ici|ここから開始|여기에서 시작
Using Panorae|Usar Panorae|Utiliser Panorae|Panoraeの使い方|Panorae 사용법
Open research mode|Abrir modo de investigación|Ouvrir le mode recherche|研究モードを開く|연구 모드 열기
ARCHIVED IMAGERY|IMÁGENES DE ARCHIVO|IMAGERIE D’ARCHIVE|アーカイブ画像|보관 영상
PREVIEW|VISTA PREVIA|APERÇU|プレビュー|미리보기
PREVIEW · NO AGENCY DATA|VISTA PREVIA · SIN DATOS OFICIALES|APERÇU · DONNÉES NON CONNECTÉES|プレビュー・機関データなし|미리보기 · 기관 데이터 없음
DESIGN REFERENCE · NOT LIVE|REFERENCIA DE DISEÑO · NO EN DIRECTO|RÉFÉRENCE DE CONCEPTION · NON DIRECT|デザイン参考・非リアルタイム|디자인 참고 · 실시간 아님
Guide|Guía|Guide|ガイド|안내
Background|Fondo|Arrière-plan|背景|배경
Full screen|Pantalla completa|Plein écran|全画面|전체 화면
Design reference|Referencia de diseño|Référence de conception|デザイン参考|디자인 참고
Full reference|Referencia completa|Référence complète|全体参考図|전체 참조
Reset view|Restablecer vista|Réinitialiser la vue|表示をリセット|보기 초기화
Historical|Histórico|Historique|過去|과거
Present|Presente|Présent|現在|현재
Forecast|Pronóstico|Prévision|予報|예보
Deep time|Tiempo geológico|Temps géologique|地質年代|지질 시대
Future scenario|Escenario futuro|Scénario futur|未来シナリオ|미래 시나리오
Past|Pasado|Passé|過去|과거
Future|Futuro|Futur|未来|미래
Now|Ahora|Maintenant|現在|현재
selection|selección|sélection|選択|선택
Study parameters|Parámetros de estudio|Paramètres d’étude|研究パラメータ|연구 매개변수
Severity|Gravedad|Gravité|重大度|심각도
Reporting network|Red informante|Réseau de signalement|報告ネットワーク|보고 기관
All|Todos|Tout|すべて|전체
Advisory|Aviso|Avis|注意情報|주의 안내
Watch|Vigilancia|Vigilance|注意|주의보
Warning|Advertencia|Avertissement|警報|경보
Emergency|Emergencia|Urgence|緊急|긴급
Other official agency|Otra agencia oficial|Autre organisme officiel|その他の公的機関|기타 공식 기관
Set study region|Definir región de estudio|Définir la région d’étude|研究領域を設定|연구 지역 설정
Study region name|Nombre de la región|Nom de la région|研究地域名|연구 지역 이름
Apply study region|Aplicar región|Appliquer la région|研究領域を適用|연구 지역 적용
Clear region|Borrar región|Effacer la région|領域を消去|지역 지우기
Coordinate bounds|Límites de coordenadas|Limites de coordonnées|座標範囲|좌표 범위
Study scope|Alcance del estudio|Périmètre de l’étude|研究範囲|연구 범위
Region|Región|Région|地域|지역
Global / unspecified|Global / sin especificar|Mondial / non précisé|全世界・未指定|전 세계 / 미지정
Coordinates|Coordenadas|Coordonnées|座標|좌표
Research inspector|Inspector de investigación|Inspecteur de recherche|研究インスペクター|연구 검사기
Selected layers|Capas seleccionadas|Couches sélectionnées|選択レイヤー|선택 레이어
Data provenance|Procedencia de datos|Provenance des données|データ出所|데이터 출처
Dataset|Conjunto de datos|Jeu de données|データセット|데이터셋
Not connected|Sin conexión|Non connecté|未接続|연결되지 않음
Observation time|Hora de observación|Heure d’observation|観測時刻|관측 시각
Model / version|Modelo / versión|Modèle / version|モデル・バージョン|모델 / 버전
Resolution|Resolución|Résolution|解像度|해상도
Units / baseline|Unidades / referencia|Unités / référence|単位・基準|단위 / 기준
Coverage / uncertainty|Cobertura e incertidumbre|Couverture et incertitude|範囲・不確実性|범위 / 불확실성
Candidate scientific sources|Fuentes científicas candidatas|Sources scientifiques envisagées|候補科学資料|후보 과학 자료
Event reports|Informes de eventos|Rapports d’événements|イベント報告|이벤트 보고
Research workspace|Espacio de investigación|Espace de recherche|研究ワークスペース|연구 작업 공간
Project name|Nombre del proyecto|Nom du projet|プロジェクト名|프로젝트 이름
Local project|Proyecto local|Projet local|ローカルプロジェクト|로컬 프로젝트
Region or coordinates|Región o coordenadas|Région ou coordonnées|地域または座標|지역 또는 좌표
Study area (plan)|Área de estudio (plan)|Zone d’étude (plan)|研究領域（計画）|연구 영역(계획)
Save plan|Guardar plan|Enregistrer le plan|計画を保存|계획 저장
Open plan|Abrir plan|Ouvrir le plan|計画を開く|계획 열기
Export JSON|Exportar JSON|Exporter JSON|JSONを出力|JSON 내보내기
Export CSV|Exportar CSV|Exporter CSV|CSVを出力|CSV 내보내기
Compare layers|Comparar capas|Comparer les couches|レイヤー比較|레이어 비교
Measure distance|Medir distancia|Mesurer la distance|距離測定|거리 측정
Data catalog|Catálogo de datos|Catalogue de données|データカタログ|데이터 카탈로그
Compare views|Comparar vistas|Comparer les vues|ビュー比較|보기 비교
Layer|Capa|Couche|レイヤー|레이어
Module|Módulo|Module|モジュール|모듈
Unavailable|No disponible|Indisponible|利用不可|사용 불가
Calculate|Calcular|Calculer|計算|계산
Geographic measurement|Medición geográfica|Mesure géographique|地理的測定|지리 측정
Geographic area and perimeter|Área y perímetro geográficos|Surface et périmètre géographiques|地理的面積と周囲長|지리 면적 및 둘레
Calculate area and perimeter|Calcular área y perímetro|Calculer surface et périmètre|面積と周囲長を計算|면적 및 둘레 계산
Approximate area|Área aproximada|Surface approximative|概算面積|근사 면적
Approximate perimeter|Perímetro aproximado|Périmètre approximatif|概算周囲長|근사 둘레
Longitude span|Extensión longitudinal|Étendue longitudinale|経度範囲|경도 범위
Save as study region|Guardar como región de estudio|Enregistrer comme région d’étude|研究領域として保存|연구 지역으로 저장
Export measurement|Exportar medición|Exporter la mesure|測定値を出力|측정값 내보내기
Explore space and time|Explorar espacio y tiempo|Explorer l’espace et le temps|空間と時間を探索|공간과 시간 탐색
Open |Abrir |Ouvrir |開く：|열기: 
Return to Earth|Volver a la Tierra|Retour à la Terre|地球に戻る|지구로 돌아가기
Time scale|Escala temporal|Échelle de temps|時間スケール|시간 척도
Shared study time|Tiempo de estudio compartido|Temps d’étude partagé|共通研究時刻|공통 연구 시간
Spacetime study|Estudio espacio-temporal|Étude spatio-temporelle|時空間研究|시공간 연구
Scientific model readiness|Disponibilidad de modelos científicos|Disponibilité des modèles scientifiques|科学モデルの準備状況|과학 모델 준비 상태
Define transect|Definir transecto|Définir un transect|測線を定義|측선 정의
Profile domain|Dominio del perfil|Domaine du profil|断面の領域|단면 영역
Sample positions (2–500)|Posiciones de muestra (2–500)|Positions d’échantillonnage (2–500)|サンプル位置（2–500）|샘플 위치(2–500)
Calculate transect|Calcular transecto|Calculer le transect|測線を計算|측선 계산
Length|Longitud|Longueur|長さ|길이
Positions|Posiciones|Positions|位置|위치
Measured values|Valores medidos|Valeurs mesurées|測定値|측정값
Profile plot|Gráfico de perfil|Graphique de profil|断面グラフ|단면 그래프
Import local CSV (up to 5 MB)|Importar CSV local (hasta 5 MB)|Importer CSV local (jusqu’à 5 Mo)|ローカルCSVを読み込む（最大5 MB）|로컬 CSV 가져오기(최대 5MB)
Loaded file|Archivo cargado|Fichier chargé|読み込んだファイル|불러온 파일
Clear imported file|Borrar archivo importado|Effacer le fichier importé|読み込んだファイルを消去|가져온 파일 지우기
X variable|Variable X|Variable X|X変数|X 변수
Y variable|Variable Y|Variable Y|Y変数|Y 변수
Plot valid numeric pairs|Graficar pares numéricos válidos|Tracer les paires numériques valides|有効な数値ペアを描画|유효한 수치 쌍 그리기
Valid pairs|Pares válidos|Paires valides|有効ペア|유효한 쌍
Joint study design|Diseño de estudio conjunto|Conception d’étude conjointe|共同研究設計|공동 연구 설계
Study template|Plantilla de estudio|Modèle d’étude|研究テンプレート|연구 템플릿
Shared study region|Región de estudio compartida|Région d’étude partagée|共通研究領域|공통 연구 지역
Paired-variable analysis|Análisis de variables emparejadas|Analyse de variables appariées|対応変数分析|쌍변수 분석
Scientific data catalog|Catálogo científico de datos|Catalogue scientifique de données|科学データカタログ|과학 데이터 카탈로그
Search variables…|Buscar variables…|Rechercher des variables…|変数を検索…|변수 검색…
Export selected catalog|Exportar catálogo seleccionado|Exporter le catalogue sélectionné|選択カタログを出力|선택 카탈로그 내보내기
Data provenance & standards|Procedencia y estándares de datos|Provenance et normes des données|データ出所と標準|데이터 출처 및 표준
Export dataset metadata|Exportar metadatos|Exporter les métadonnées|メタデータを出力|메타데이터 내보내기
Research project library|Biblioteca de proyectos|Bibliothèque de projets|研究プロジェクト一覧|연구 프로젝트 라이브러리
Project title|Título del proyecto|Titre du projet|プロジェクト名|프로젝트 제목
Project|Proyecto|Projet|プロジェクト|프로젝트
Research region|Región de investigación|Région de recherche|研究地域|연구 지역
Study time|Tiempo de estudio|Temps d’étude|研究時刻|연구 시간
Save as new project|Guardar como proyecto nuevo|Enregistrer comme nouveau projet|新規プロジェクトとして保存|새 프로젝트로 저장
Save next version|Guardar siguiente versión|Enregistrer la version suivante|次のバージョンを保存|다음 버전 저장
Export current plan|Exportar plan actual|Exporter le plan actuel|現在の計画を出力|현재 계획 내보내기
Saved projects|Proyectos guardados|Projets enregistrés|保存済みプロジェクト|저장된 프로젝트
Open version|Abrir versión|Ouvrir la version|バージョンを開く|버전 열기
Export|Exportar|Exporter|出力|내보내기
Delete|Eliminar|Supprimer|削除|삭제
Confirm delete|Confirmar eliminación|Confirmer la suppression|削除を確認|삭제 확인
Global hazard monitoring|Monitoreo mundial de amenazas|Surveillance mondiale des risques|世界の災害監視|세계 위험 모니터링
Required event fields|Campos requeridos del evento|Champs d’événement requis|必須イベント項目|필수 이벤트 필드
Candidate agencies|Agencias candidatas|Organismes envisagés|候補機関|후보 기관
Local scientific dataset|Datos científicos locales|Données scientifiques locales|ローカル科学データ|로컬 과학 데이터
Analysis methods|Métodos de análisis|Méthodes d’analyse|分析手法|분석 방법
Import data first|Importar datos primero|Importer d’abord les données|先にデータを読み込む|먼저 데이터 가져오기
Analysis setup|Configuración del análisis|Configuration de l’analyse|分析設定|분석 설정
Method|Método|Méthode|手法|방법
Descriptive statistics|Estadística descriptiva|Statistiques descriptives|記述統計|기술 통계
Distribution / histogram|Distribución / histograma|Distribution / histogramme|分布・ヒストグラム|분포 / 히스토그램
Time series (ISO dates)|Serie temporal (fechas ISO)|Série temporelle (dates ISO)|時系列（ISO日付）|시계열(ISO 날짜)
Linear regression|Regresión lineal|Régression linéaire|線形回帰|선형 회귀
Value variable (Y)|Variable de valor (Y)|Variable de valeur (Y)|値変数（Y）|값 변수(Y)
Predictor variable (X)|Variable predictora (X)|Variable prédictive (X)|説明変数（X）|설명 변수(X)
Results|Resultados|Résultats|結果|결과
Run analysis|Ejecutar análisis|Lancer l’analyse|分析を実行|분석 실행
Valid|Válidos|Valides|有効|유효
Invalid / missing|Inválidos o faltantes|Invalides ou manquants|無効・欠損|무효 / 누락
Filtered out|Filtrados|Exclus par filtre|フィルター除外|필터 제외
Mean|Media|Moyenne|平均|평균
Median|Mediana|Médiane|中央値|중앙값
Sample SD|Desviación estándar muestral|Écart type échantillonnal|標本標準偏差|표본 표준편차
Min|Mín.|Min.|最小|최소
Max|Máx.|Max.|最大|최대
Statistic|Estadístico|Statistique|統計量|통계량
Result|Resultado|Résultat|結果|결과
Source rows|Filas originales|Lignes source|元データ行|원본 행
Lower bound|Límite inferior|Borne inférieure|下限|하한
Upper bound|Límite superior|Borne supérieure|上限|상한
Count|Recuento|Nombre|件数|개수
Value|Valor|Valeur|値|값
Slope|Pendiente|Pente|傾き|기울기
Intercept|Intercepto|Ordonnée à l’origine|切片|절편
Paired observations|Observaciones emparejadas|Observations appariées|対応観測|쌍 관측
Export reproducible result (JSON)|Exportar resultado reproducible (JSON)|Exporter le résultat reproductible (JSON)|再現可能な結果を出力（JSON）|재현 가능 결과 내보내기(JSON)
Export processed values (CSV)|Exportar valores procesados (CSV)|Exporter les valeurs traitées (CSV)|処理値を出力（CSV）|처리 값 내보내기(CSV)
Data quality and completeness|Calidad e integridad de datos|Qualité et complétude des données|データ品質と完全性|데이터 품질 및 완전성
Column|Columna|Colonne|列|열
Rows|Filas|Lignes|行数|행
Blank|Vacío|Vide|空欄|빈 값
Numeric|Numérico|Numérique|数値|수치
ISO date|Fecha ISO|Date ISO|ISO日付|ISO 날짜
Distinct|Distintos|Distincts|一意の値|고유 값
Export quality report|Exportar informe de calidad|Exporter le rapport qualité|品質レポートを出力|품질 보고서 내보내기
Compare groups|Comparar grupos|Comparer les groupes|グループ比較|그룹 비교
Measured variable|Variable medida|Variable mesurée|測定変数|측정 변수
Group by|Agrupar por|Regrouper par|グループ化|그룹 기준
Compare group statistics|Comparar estadísticas de grupos|Comparer les statistiques de groupe|グループ統計を比較|그룹 통계 비교
Group|Grupo|Groupe|グループ|그룹
Export group comparison|Exportar comparación de grupos|Exporter la comparaison des groupes|グループ比較を出力|그룹 비교 내보내기
No filter|Sin filtro|Aucun filtre|フィルターなし|필터 없음
Category value|Valor de categoría|Valeur de catégorie|カテゴリ値|범주 값
Reports, official alerts and risk outlooks|Informes, alertas oficiales y perspectivas de riesgo|Rapports, alertes officielles et perspectives de risque|報告・公式警報・リスク見通し|보고, 공식 경보 및 위험 전망
Explore Earth as a connected system|Explorar la Tierra como sistema conectado|Explorer la Terre comme système interconnecté|相互につながる地球システムを探索|연결된 지구 시스템 탐색
Atmosphere, precipitation and forecast planning|Atmósfera, precipitación y planificación de pronósticos|Atmosphère, précipitations et préparation des prévisions|大気、降水、予報計画|대기, 강수 및 예보 계획
Surface circulation, depth and marine environment|Circulación superficial, profundidad y medio marino|Circulation de surface, profondeur et milieu marin|表層循環、水深、海洋環境|표층 순환, 수심 및 해양 환경
Tectonics, geological activity and Earth structure|Tectónica, actividad geológica y estructura terrestre|Tectonique, activité géologique et structure terrestre|テクトニクス、地質活動、地球構造|판 구조론, 지질 활동 및 지구 구조
Vegetation, biodiversity and ecosystems|Vegetación, biodiversidad y ecosistemas|Végétation, biodiversité et écosystèmes|植生、生物多様性、生態系|식생, 생물 다양성 및 생태계
Climate indicators and frozen Earth|Indicadores climáticos y Tierra helada|Indicateurs climatiques et Terre gelée|気候指標と雪氷圏|기후 지표 및 빙권
Watersheds, resources and the land surface|Cuencas, recursos y superficie terrestre|Bassins versants, ressources et surface terrestre|流域、資源、陸地表面|유역, 자원 및 육지 표면
From formation to modern Earth|Desde la formación hasta la Tierra actual|De la formation à la Terre moderne|地球形成から現在まで|지구 형성부터 현재까지
Multiple climate, geological and solar scenarios|Escenarios climáticos, geológicos y solares|Scénarios climatiques, géologiques et solaires|気候・地質・太陽の複数シナリオ|기후, 지질 및 태양의 여러 시나리오
Solar activity and the near-Earth environment|Actividad solar y entorno terrestre cercano|Activité solaire et environnement proche de la Terre|太陽活動と地球近傍環境|태양 활동 및 지구 근접 환경
Build reproducible analysis plans|Crear planes de análisis reproducibles|Créer des plans d’analyse reproductibles|再現可能な分析計画を作成|재현 가능한 분석 계획 작성
Explore Earth, natural events and scientific knowledge across space and time. Select a topic or enter learning and research modes.|Explora la Tierra, los fenómenos naturales y la ciencia a través del espacio y el tiempo. Elige un tema o un modo de uso.|Explorez la Terre, les phénomènes naturels et la science dans l’espace et le temps. Choisissez un thème ou un mode.|時空を超えて地球、自然現象、科学知識を探索。テーマまたは学習・研究モードを選択してください。|공간과 시간을 넘어 지구, 자연 현상, 과학 지식을 탐색하세요. 주제 또는 학습·연구 모드를 선택하세요.
Reference imagery only. Verified agency feeds are not connected.|Solo imágenes de referencia. Fuentes oficiales verificadas aún no conectadas.|Images de référence uniquement. Flux officiels vérifiés non connectés.|参考画像のみ。検証済み機関データは未接続です。|참고 영상만 제공. 검증된 기관 데이터는 연결되지 않았습니다.
Archived NASA Blue Marble imagery · no live overlays|Imágenes de archivo NASA Blue Marble · sin capas en directo|Images d’archive NASA Blue Marble · sans couches en direct|NASA Blue Marbleアーカイブ画像・リアルタイム表示なし|NASA Blue Marble 보관 영상 · 실시간 레이어 없음
Fixed design reference; no live layers.|Referencia fija; sin capas en directo.|Référence de conception fixe, sans couches en direct.|固定デザイン参考図。リアルタイムレイヤーなし。|고정 디자인 참고 자료이며 실시간 레이어는 없습니다.
Layer selections define a plan. They do not change the fixed reference illustration.|Las capas seleccionadas definen un plan; no modifican la ilustración de referencia.|Les couches sélectionnées définissent un plan sans modifier l’illustration de référence.|レイヤー選択は計画用であり、固定参考図は変化しません。|레이어 선택은 계획을 정의하며 고정 참고 그림을 변경하지 않습니다.
Saved to research plan; no agency data is connected.|Guardado en el plan; no hay datos oficiales conectados.|Enregistré dans le plan ; aucune donnée institutionnelle n’est connectée.|研究計画に保存されます。機関データは未接続です。|연구 계획에 저장됩니다. 기관 데이터는 연결되지 않았습니다.
Unavailable — illustrative design only. No observation, forecast or emergency alert is connected.|No disponible: diseño ilustrativo. No hay observaciones, pronósticos ni alertas de emergencia conectados.|Indisponible : illustration uniquement. Ni observation, ni prévision, ni alerte d’urgence connectée.|デザイン参考のみ。観測、予報、緊急警報は未接続です。|디자인 참고만 가능하며 관측, 예보 및 긴급 경보는 연결되지 않았습니다.
No verified feed connected. No event count displayed.|No hay fuentes verificadas conectadas. No se muestran recuentos.|Aucun flux vérifié connecté. Aucun décompte affiché.|検証済みデータ未接続のため、イベント数は表示しません。|검증된 데이터가 연결되지 않아 사건 수를 표시하지 않습니다.
Preview status: Earth reference imagery and selected layer settings are not live scientific observations. Local computations use only your data.|Vista previa: las imágenes y capas de referencia no son observaciones en directo. Los cálculos locales usan solo tus datos.|Aperçu : images et couches de référence ne sont pas des observations en direct. Les calculs locaux utilisent uniquement vos données.|プレビュー：画像・レイヤー設定はリアルタイム観測ではありません。ローカル計算は入力データのみを使用します。|미리보기: 지구 참고 영상 및 레이어 설정은 실시간 관측이 아닙니다. 로컬 계산은 제공한 데이터만 사용합니다.
Observe the planet, browse natural events and choose layers. No agency feeds are connected yet.|Observa el planeta, consulta fenómenos naturales y elige capas. Aún no hay fuentes oficiales conectadas.|Observez la planète, consultez les phénomènes naturels et choisissez des couches. Aucun flux institutionnel n’est encore connecté.|地球と自然現象を探索し、レイヤーを選択します。機関データはまだ未接続です。|지구와 자연 현상을 탐색하고 레이어를 선택하세요. 기관 데이터는 아직 연결되지 않았습니다.
Read scientific concepts, examine timelines and study reference visualizations.|Lee conceptos científicos, examina cronologías y visualizaciones de referencia.|Découvrez les concepts scientifiques, les chronologies et les visualisations de référence.|科学概念、時間軸、参考図を学びます。|과학 개념, 시간축 및 참고 시각화를 학습합니다.
Define study areas, measure distances and areas, import CSV and run reproducible local analyses.|Define áreas, mide distancias y superficies, importa CSV y realiza análisis locales reproducibles.|Définissez des zones, mesurez distances et surfaces, importez des CSV et réalisez des analyses locales reproductibles.|研究領域を定義し、距離・面積を測定し、CSVを読み込んで再現可能な分析を実行します。|연구 지역을 정의하고 거리·면적을 측정하며 CSV를 가져와 재현 가능한 로컬 분석을 수행합니다.
Files stay in memory in this browser; nothing is uploaded.|Los archivos permanecen en la memoria del navegador; no se sube nada.|Les fichiers restent en mémoire dans ce navigateur ; aucun transfert.|ファイルはブラウザー内に保持され、アップロードされません。|파일은 브라우저 메모리에만 보관되며 업로드되지 않습니다.
Import observations collected from your own instruments or an authorized dataset. No uploaded data leaves the browser.|Importa observaciones propias o datos autorizados. Los datos no salen del navegador.|Importez vos observations ou un jeu autorisé. Les données ne quittent pas le navigateur.|自分の観測または許可されたデータを読み込みます。データはブラウザー外へ送信されません。|자체 관측 또는 승인된 데이터를 가져오세요. 데이터는 브라우저 외부로 전송되지 않습니다.
Ready to analyze imported observations.|Listo para analizar las observaciones importadas.|Prêt à analyser les observations importées.|読み込んだ観測データを分析できます。|가져온 관측 데이터를 분석할 준비가 되었습니다.
No valid observations match this selection.|No hay observaciones válidas para esta selección.|Aucune observation valide pour cette sélection.|有効な観測データがありません。|선택에 맞는 유효 관측이 없습니다.
Planned map representation|Representación cartográfica prevista|Représentation cartographique prévue|予定地図表現|계획 지도 표현
3D globe|Globo 3D|Globe 3D|3D地球儀|3D 지구본
2D map|Mapa 2D|Carte 2D|2D地図|2D 지도
Base layer|Capa base|Fond de carte|ベースレイヤー|기본 레이어
Natural color|Color natural|Couleurs naturelles|自然色|자연색
Terrain|Relieve|Relief|地形|지형
Political boundaries|Límites políticos|Frontières politiques|行政界|행정 경계
Model / observation family|Familia de modelos / observaciones|Famille modèle / observation|モデル・観測種類|모델 / 관측 계열
Satellite|Satélite|Satellite|衛星|위성
Radar|Radar|Radar|レーダー|레이더
Atmospheric level|Nivel atmosférico|Niveau atmosphérique|大気高度|대기 고도
Depth|Profundidad|Profondeur|水深|수심
Study product|Producto de estudio|Produit d’étude|研究対象|연구 대상
Current velocity|Velocidad de corriente|Vitesse du courant|海流速度|해류 속도
Wave / tide|Olas / mareas|Vagues / marées|波・潮汐|파랑 / 조석
Earthquake magnitude filter|Filtro de magnitud sísmica|Filtre de magnitude sismique|地震規模フィルター|지진 규모 필터
Plate motion reference|Referencia del movimiento de placas|Référentiel du mouvement des plaques|プレート運動基準|판 운동 기준계
Unspecified|Sin especificar|Non précisé|未指定|미지정
Relative plate|Placa relativa|Plaque relative|相対プレート|상대 판
Mantle reference frame|Marco de referencia del manto|Référentiel du manteau|マントル基準系|맨틀 기준계
Ecological index|Índice ecológico|Indice écologique|生態指数|생태 지수
Aggregation|Agregación|Agrégation|集計|집계
Monthly|Mensual|Mensuel|月次|월별
Seasonal|Estacional|Saisonnier|季節別|계절별
Annual|Anual|Annuel|年次|연별
Anomaly baseline|Referencia de anomalías|Référence des anomalies|偏差基準|편차 기준
Hydrologic domain|Dominio hidrológico|Domaine hydrologique|水文領域|수문 영역
Watershed|Cuenca|Bassin versant|流域|유역
River reach|Tramo fluvial|Tronçon fluvial|河川区間|하천 구간
Reservoir|Embalse|Réservoir|貯水池|저수지
Grid cell|Celda de malla|Maille|格子セル|격자 셀
Soil / water level|Nivel de suelo / agua|Niveau sol / eau|土壌・水層|토양 / 수층
Surface|Superficie|Surface|表層|표면
Root zone|Zona radicular|Zone racinaire|根域|뿌리 영역
Planned reconstruction|Reconstrucción prevista|Reconstruction prévue|復元計画|복원 계획
Reference frame|Marco de referencia|Référentiel|基準座標系|기준 좌표계
Climate scenario|Escenario climático|Scénario climatique|気候シナリオ|기후 시나리오
Ensemble statistic|Estadístico del conjunto|Statistique d’ensemble|アンサンブル統計|앙상블 통계
Measurement family|Familia de mediciones|Famille de mesures|測定種別|측정 계열
Solar images|Imágenes solares|Images solaires|太陽画像|태양 영상
Geomagnetic indices|Índices geomagnéticos|Indices géomagnétiques|地磁気指数|지자기 지수
Aurora outlook|Perspectiva de auroras|Prévision d’aurores|オーロラ予測|오로라 전망
Sampling target|Objetivo de muestreo|Cible d’échantillonnage|サンプリング間隔|샘플링 간격
Study type|Tipo de estudio|Type d’étude|研究タイプ|연구 유형
Descriptive|Descriptivo|Descriptif|記述的|기술적
Spatial transect|Transecto espacial|Transect spatial|空間測線|공간 측선
Cross-variable|Entre variables|Intervariables|変数間|교차 변수
Language|Idioma|Langue|言語|언어
Zoom in|Acercar|Zoom avant|拡大|확대
Zoom out|Alejar|Zoom arrière|縮小|축소
Collapse layers|Ocultar capas|Réduire les couches|レイヤーを折りたたむ|레이어 접기
Collapse information|Ocultar información|Réduire les informations|情報を折りたたむ|정보 접기
Time selection|Selección temporal|Sélection temporelle|時刻選択|시간 선택
Close|Cerrar|Fermer|閉じる|닫기
Panorae home|Inicio de Panorae|Accueil Panorae|Panoraeホーム|Panorae 홈
Sercle home|Inicio de Sercle|Accueil Sercle|Sercleホーム|Sercle 홈
SSP1-1.9 (very low)|SSP1-1.9 (muy bajas)|SSP1-1.9 (très faibles)|SSP1-1.9（非常に低い）|SSP1-1.9(매우 낮음)
SSP1-2.6 (low)|SSP1-2.6 (bajas)|SSP1-2.6 (faibles)|SSP1-2.6（低い）|SSP1-2.6(낮음)
SSP2-4.5 (intermediate)|SSP2-4.5 (intermedias)|SSP2-4.5 (intermédiaires)|SSP2-4.5（中程度）|SSP2-4.5(중간)
SSP3-7.0 (high)|SSP3-7.0 (altas)|SSP3-7.0 (élevées)|SSP3-7.0（高い）|SSP3-7.0(높음)
SSP5-8.5 (very high)|SSP5-8.5 (muy altas)|SSP5-8.5 (très élevées)|SSP5-8.5（非常に高い）|SSP5-8.5(매우 높음)
Some specialized scientific explanations and reference image labels are currently available in English.|Algunas explicaciones científicas especializadas y etiquetas de imágenes están disponibles por ahora en inglés.|Certaines explications scientifiques spécialisées et légendes d’images sont pour le moment en anglais.|一部の専門的な科学説明と参考画像のラベルは現在英語で表示されます。|일부 전문 과학 설명 및 참고 이미지 라벨은 현재 영어로 제공됩니다.
Opening Soon|Próximamente|Ouverture prochaine|近日公開|곧 공개
PREVIEW EDITION|EDICIÓN PRELIMINAR|ÉDITION APERÇU|プレビュー版|프리뷰 에디션
`;
for(const line of rows.trim().split('\n')){const a=line.split('|');if(a.length===5)dict[a[0]]={es:a[1],fr:a[2],ja:a[3],ko:a[4]}}
const simplified='简体中文地球气象海洋从诞生到现代未来研究学习探索数据层选择导出计划测量范围时间观测报告预警预报风险历史事件类别确认绝对变化温度异常风向风速气压降雨云图雷电活动台风灾害自然录入科学点数值结果实时数据库样本统计标准误差来源质量空间纬度经度参数仪器对比绘制图表显示隐藏清除筛选宽度边界断层资源环境区域图像应用设置移动卫星气候与气体生物种群丰富灭绝演化冰冻圈河流湖泊地表验证连通专业功能状态页面版本当前账号权限开发软件其他目录文件转换类型无法并将输出保存个人导览帮助更多请先使用实际检查发现有无说明计划设置系统服务';
const traditional='簡體中文地球氣象海洋從誕生到現代未來研究學習探索數據層選擇導出計劃測量範圍時間觀測報告預警預報風險歷史事件類別確認絕對變化溫度異常風向風速氣壓降雨雲圖雷電活動颱風災害自然錄入科學點數值結果實時數據庫樣本統計標準誤差來源質量空間緯度經度參數儀器對比繪製圖表顯示隱藏清除篩選寬度邊界斷層資源環境區域圖像應用設置移動衛星氣候與氣體生物種群豐富滅絕演化冰凍圈河流湖泊地表驗證連通專業功能狀態頁面版本當前帳號權限開發軟件其他目錄文件轉換類型無法並將輸出保存個人導覽幫助更多請先使用實際檢查發現有無說明計劃設置系統服務';
// Explicit character mapping avoids external translation calls.
const tmap=Object.create(null);
if(simplified.length===traditional.length)for(let i=0;i<simplified.length;i++)tmap[simplified[i]]=traditional[i];
Object.assign(tmap,Object.fromEntries([...('为為过過开開关關闭閉个個用用选選择擇学學习習经經纬緯测測试試汇匯总總发發现現该該还還与與进進入入来來后後录錄点點击擊设設置置区區图圖书書写寫读讀语語间間历歷时時数數据據实實际際验驗证證标標识識级級识識别別种種类類资資料料质質量量报報告告观觀测測冻凍风風吹吹压壓云雲雾霧层層温溫卫衛星星结結果果权權限限网網站站全全内內时時間間划劃计計劃劃属屬于於环環境境难難极極简簡边邊缘緣远遠近近变變换換转轉态態显顯隐隱缩縮放放开開启啟关關闭閉过過渡渡随隨机機构構体體积積区區块塊联聯合合联聯系係统統计計证證准準确確规規则則严嚴谨謹压壓力力条條件件节節点點获獲取取储儲存存档檔案案览覽数數额額对對称稱对對比比').matchAll(/(..)/gu)].map(x=>[x[1][0],x[1][1]])));
Object.assign(tmap,{轴:'軸',历:'歷',档:'檔',态:'態',预:'預',应:'應',响:'響',隐:'隱',现:'現',气:'氣',值:'值',迁:'遷',课:'課',题:'題',仪:'儀',间:'間',个:'個',检:'檢',索:'索',谱:'譜',压:'壓',释:'釋',随:'隨',负:'負',联:'聯',复:'複',杂:'雜',讯:'訊',视:'視',网:'網',学:'學',关:'關',连:'連',启:'啟',历:'歷',临:'臨',异:'異',统:'統',选:'選',绘:'繪',样:'樣',线:'線',结:'結',钟:'鐘',显:'顯',荡:'蕩',边:'邊',约:'約',缩:'縮',释:'釋',强:'強',较:'較',趋:'趨',标:'標',准:'準',际:'際',质:'質',变:'變',状:'狀',势:'勢',载:'載',频:'頻',错:'錯',丢:'丟',则:'則',组:'組',观:'觀',据:'據',谱:'譜',归:'歸',维:'維',维:'維',剖:'剖',获:'獲',桥:'橋',总:'總',阈:'閾',为:'為',报:'報',节:'節',离:'離',阶:'階',级:'級',扬:'揚',过:'過',难:'難',应:'應',扩:'擴',写:'寫',读:'讀',验:'驗',认:'認',备:'備',馆:'館',馆:'館',细:'細',陆:'陸',与:'與',幅:'幅',旱:'旱',围:'圍'});
function hant(s){return String(s).replace(/[\u3400-\u9fff]/g,c=>tmap[c]||c).replaceAll('數據','資料').replaceAll('軟件','軟體').replaceAll('文件','檔案').replaceAll('實時','即時').replaceAll('研究區域','研究區域');}
function lookup(lang,en,zh){if(lang==='zh')return zh??en;if(lang==='zh-TW')return hant(zh??en);if(lang==='en')return en;return dict[en]?.[lang]??en;}
function initial(){try{const v=localStorage.getItem('panorae-ui-language');if(langs.some(x=>x[0]===v))return v}catch{}return 'en'}
window.PanoraeLocale={langs,lookup,initial,dict,hant};
})();
