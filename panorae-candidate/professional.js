'use strict';
// Professional tools: dataset-independent settings are staged, never represented as live results.
const contextFields={
'global-events':[['severity','Severity','严重程度',['All|全部','Advisory|提示','Watch|警戒','Warning|预警','Emergency|紧急']],['agency','Reporting network','报道机构',['All|全部','USGS','NOAA','NASA','Other official agency|其他官方机构']]],
'living-earth':[['view','Planned map representation','计划地图形式',['3D globe|三维地球','2D map|二维地图','Street map|街道地图']],['basemap','Base layer','底图',['Natural color|自然色','Terrain|地形','Political boundaries|行政区划']]],
'weather':[['model','Model / observation family','模型 / 观测类别',['All|全部','Satellite|卫星','Radar|雷达','GFS','ECMWF']],['level','Atmospheric level','气压 / 高度层',['Surface / 10 m|地表 / 10 米','925 hPa','850 hPa','700 hPa','500 hPa','300 hPa','250 hPa']]],
'oceans':[['level','Depth','深度',['Surface / 0 m|表面 / 0 米','10 m','50 m','100 m','200 m','500 m','1,000 m','2,000 m','4,000 m']],['product','Study product','观测产品',['Current velocity|洋流速度','Temperature|温度','Salinity|盐度','Wave / tide|波浪 / 潮汐']]],
'geology':[['magnitude','Earthquake magnitude filter','地震震级筛选',['All|全部','M 2.5+','M 4.5+','M 6+']],['depth','Earthquake depth','震源深度',['All|全部','0–70 km','70–300 km','300–700 km']],['frame','Plate motion reference','板块运动参考系',['Unspecified|未指定','Relative plate|相对板块','Mantle reference frame|地幔参考系']]],
'biosphere':[['metric','Ecological index','生态指标',['Species observations|物种观测','NDVI','Land-cover change|土地覆盖变化','Habitat range|栖息范围']],['season','Aggregation','汇总周期',['Monthly|月度','Seasonal|季节','Annual|年度']]],
'climate-cryosphere':[['baseline','Anomaly baseline','距平基准期',['1850–1900','1981–2010','1991–2020']],['aggregation','Aggregation','汇总周期',['Monthly|月度','Seasonal|季节','Annual|年度']]],
'land-water':[['domain','Hydrologic domain','水文范围',['Watershed|流域','River reach|河段','Reservoir|水库','Grid cell|网格']],['depth','Soil / water level','土壤 / 水层',['Surface|表面','Root zone|根区','Groundwater|地下水']]],
'earth-history':[['model','Planned reconstruction','计划重建模型',['Unspecified|未指定','Plate rotation model|板块旋转模型','Paleogeographic atlas|古地理图集']],['frame','Reference frame','参考系',['Unspecified|未指定','Relative plates|相对板块','Absolute frame|绝对参考系']]],
'future-earth':[['scenario','Climate scenario','气候情景',['SSP1-1.9','SSP1-2.6','SSP2-4.5','SSP3-7.0','SSP5-8.5']],['ensemble','Ensemble statistic','集合统计',['Median|中位数','5th percentile|第5百分位','95th percentile|第95百分位']]],
'space-weather':[['product','Measurement family','观测类别',['Solar images|太阳影像','Solar wind|太阳风','Geomagnetic indices|地磁指数','Aurora outlook|极光展望']],['cadence','Sampling target','采样周期',['1 minute|1分钟','5 minutes|5分钟','1 hour|1小时']]],
'research-lab':[['workflow','Study type','研究类别',['Descriptive|描述性分析','Time series|时间序列','Spatial transect|空间测线','Cross-variable|跨变量']]]
};
const settings=Object.create(null);
let studyBounds=null,selectedAnalysis='summary',analysisY='',analysisX='',groupCol='',groupValue='',histBins=12,analysisResult=null;
function invalidateAnalysis(){analysisResult=null;analysisX='';analysisY='';groupCol='';groupValue=''}
function optPairs(values){return values.map(x=>{const a=x.split('|');return [a[0],a[0],a[1]||a[0]]})}
function stateFor(id){return settings[id]||(settings[id]={})}
function contextPanel(){
 const s=section(tr('Study parameters','研究参数'));s.classList.add('context-section');
 const st=stateFor(page.id);const desc=el('p','muted',tr('Saved to research plan; no agency data is connected.','参数保存到研究方案；机构数据尚未接入。'));s.append(desc);
 for(const [key,en,zh,options] of contextFields[page.id]||[]){
   if(!st[key])st[key]=options[0].split('|')[0];
   const select=makeSelect(optPairs(options),st[key],v=>{st[key]=v;if(key==='level')vertical[page.id]=v;right()});
   s.append(field(tr(en,zh),select));
 }
 s.append(btn(tr('Set study region','设置研究区域'),regionDialog));return s;
}
function regionDialog(){
 const wrap=el('div');wrap.append(el('p','muted',tr('Define a study area by name or WGS84 latitude/longitude bounds. Coordinate bounds center the 3D map.','用地名或 WGS84 经纬度范围定义研究区；坐标范围可定位三维地图。')));
 const name=el('input');name.value=region;name.placeholder=tr('e.g. North Pacific','例如：北太平洋');wrap.append(field(tr('Study region name','研究区域名称'),name));
 const g=grid('science-form'),keys=['south','west','north','east'],inputs=[];
 for(let i=0;i<keys.length;i++){const k=keys[i],t=[['South latitude','南纬界'],['West longitude','西经界'],['North latitude','北纬界'],['East longitude','东经界']][i];const n=el('input');n.type='number';n.step='any';n.value=studyBounds?.[k]??'';inputs.push(n);g.append(field(tr(...t),n))}
 const feedback=el('p','notice');feedback.hidden=true;wrap.append(g,feedback,btn(tr('Apply study region','应用研究区域'),()=>{
   const values=inputs.map(i=>i.value);const bounds=values.every(v=>v==='')?null:PanoraeAnalysis.bounds(...values);
   if(!bounds&&!values.every(v=>v==='')){feedback.hidden=false;feedback.textContent=tr('Invalid bounds. Use south < north, −90…90 latitude and −180…180 longitude. West > east crosses the antimeridian.','边界无效：南界小于北界，纬度 −90…90，经度 −180…180；西界大于东界表示跨越日期变更线。');return}
   region=name.value.trim();studyBounds=bounds;$('dialog').close();render()
 }),btn(tr('Clear region','清除区域'),()=>{region='';studyBounds=null;$('dialog').close();render()}));modal(tr('Study region','研究区域'),wrap)
}
const previousPlan=plan;plan=function(){return {...previousPlan(),studyBounds,disciplineSettings:JSON.parse(JSON.stringify(settings)),timeSelection:timeInfo().label,timeAnchor}};
function restoreExtra(data){if(Number.isFinite(data?.timeAnchor)&&Math.abs(data.timeAnchor)<8640000000000000)timeAnchor=data.timeAnchor;studyBounds=data?.studyBounds?PanoraeAnalysis.bounds(data.studyBounds.south,data.studyBounds.west,data.studyBounds.north,data.studyBounds.east):null;for(const k of Object.keys(settings))delete settings[k];for(const p of catalog){const src=data?.disciplineSettings?.[p.id];if(!src)continue;const dest=stateFor(p.id);for(const [key,,,options] of contextFields[p.id]||[]){if(options.map(v=>v.split('|')[0]).includes(src[key]))dest[key]=src[key]}}}
const beforeOpen=openPlan;openPlan=function(){try{restoreExtra(JSON.parse(localStorage.getItem('sercle-earth-plan-v3')||'null'))}catch{}beforeOpen()};
const beforeRestore=restoreSnapshot;restoreSnapshot=function(s){restoreExtra(s);invalidateAnalysis();beforeRestore(s)};
function goPage(id){if(page.id===id)showScience('map');else location.hash=id}
function workbench(){
 const bar=$('workbench-bar');bar.replaceChildren();
 const crumb=el('div','workspace-switch');const all=makeSelect(catalog.map(p=>[p.id,...p.name]),page.id,goPage);all.setAttribute('aria-label',tr('Go to scientific module','前往学科页面'));crumb.append(el('span','workbench-label',tr('Workspace','工作区')),all);
 const actions=el('div','workbench-actions');for(const [en,zh,fn] of [['Study region','研究区域',regionDialog],['Distance','距离测量',measure],['Layer comparison','图层对比',compare],['Export plan','导出方案',()=>download('panorae-study-plan.json',JSON.stringify(plan(),null,2),'application/json')]])actions.append(btn(tr(en,zh),fn));
 bar.append(crumb,actions);if(region||studyBounds){const x=el('span','region-chip',region||tr('Coordinate bounds','经纬度范围'));x.title=studyBounds?JSON.stringify(studyBounds):region;bar.append(x)}
}
const previousLayers=layers;layers=function(){
 const panel=$('left-body');panel.replaceChildren();panel.append(contextPanel());
 const header=el('div','layer-heading');header.append(el('h3','',tr('Layer selection','选择图层')),el('span','badge',currentLayers().length+' / '+page.sections.reduce((n,g)=>n+g.items.length,0)));panel.append(header);
 const searchInput=el('input','search');searchInput.type='search';searchInput.placeholder=tr('Filter variables…','筛选变量…');searchInput.value=search;searchInput.setAttribute('aria-label',searchInput.placeholder);panel.append(searchInput);
 const quick=el('div','layer-actions'),box=el('div');quick.append(btn(tr('Select visible','选择可见项'),()=>{window.bulkLayers(page.sections.flatMap(s=>s.items).filter(matches),true);draw();right()}),btn(tr('Clear page','清空本页'),()=>{window.bulkLayers(page.sections.flatMap(s=>s.items),false);draw();right()}));panel.append(quick,box);
 function matches(i){return i.label.join(' ').toLowerCase().includes(search.toLowerCase())}
 function draw(){box.replaceChildren();header.lastChild.textContent=currentLayers().length+' / '+page.sections.reduce((n,g)=>n+g.items.length,0);for(const s of page.sections){const filtered=s.items.filter(matches);if(!filtered.length)continue;const d=el('details','layer-group');d.open=true;const summary=el('summary','',L(s.title));d.append(summary);for(const item of filtered){const l=el('label','layer'),c=el('input');c.type='checkbox';c.dataset.variable=item.id;c.checked=selected.has(item.id);c.onchange=()=>{window.beforeLayerChange?.(item,c.checked);c.checked?selected.add(item.id):selected.delete(item.id);draw();right()};l.append(c,el('span','',L(item.label)));window.markLayer?.(item,l);const wind=window.windLayerRow?.(item,l);if(wind)box.prepend(wind);else d.append(l)}if(d.children.length>1)box.append(d)}if(!box.children.length)box.append(el('p','muted',tr('No matching variables.','没有匹配变量。')))}
 searchInput.oninput=()=>{search=searchInput.value;draw()};draw();
 panel.append(el('p','notice',tr('Layer selections define a plan. They do not change the fixed reference illustration.','图层选项仅定义计划，不会改变固定参考图。')));
};
const priorRight=right;right=function(){priorRight();const p=$('right-body');const s=section(tr('Study scope','研究范围'));s.append(row(tr('Region','地区'),region||tr('Global / unspecified','全球 / 未指定')));if(studyBounds)s.append(row(tr('Coordinates','坐标'),[studyBounds.south,studyBounds.west,studyBounds.north,studyBounds.east].join(', ')));for(const [key,en,zh,options] of contextFields[page.id]||[]){const v=stateFor(page.id)[key];if(v){const raw=options.find(x=>x.split('|')[0]===v);s.append(row(tr(en,zh),raw?L(raw.includes('|')?bilingual(raw):[raw,raw]):v))}}p.prepend(s)};
const timeScope={
'global-events':{m:['archive','present','outlook'],past:24,future:72},
'living-earth':{m:['archive','present','outlook'],past:168,future:240},
'weather':{m:['archive','present','outlook'],past:48,future:240},
'oceans':{m:['archive','present','outlook'],past:168,future:240},
'geology':{m:['archive','present'],past:720},
'biosphere':{m:['archive','present'],years:40},
'climate-cryosphere':{m:['archive','present','future'],years:175},
'land-water':{m:['archive','present','outlook'],past:168,future:168},
'earth-history':{m:['deep','present']},
'future-earth':{m:['present','future'],scales:true},
'space-weather':{m:['archive','present','outlook'],past:72,future:72},
'research-lab':{m:['archive','present','outlook','deep','future'],years:100,scales:true}
};
let timeAnchor=Date.now();
function scope(){return scienceView==='4d'||scienceView==='coupled'||scienceView==='projects'?{m:['archive','present','outlook','deep','future'],years:100,future:240,scales:true}:timeScope[page.id]}
function utc(t){return new Date(t).toISOString().slice(0,16).replace('T',' ')+' UTC'}
const originalTimeInfo=timeInfo;timeInfo=function(){
 const s=scope();if(timeMode==='archive'){
   if(s.years){const y=new Date(timeAnchor).getUTCFullYear(),start=y-s.years,yr=start+Math.round(time/100*s.years);return {label:String(yr),start:String(start),mid:String(Math.round((start+y)/2)),end:String(y)}}
   const h=s.past||24,t=timeAnchor-(1-time/100)*h*3600000;return {label:utc(t),start:'−'+h+' h',mid:'−'+h/2+' h',end:tr('Now','现在')}
 }
 if(timeMode==='outlook'){const h=s.future||240,n=Math.round(time/100*h);return {label:'+'+n+' h · '+utc(timeAnchor+n*3600000),start:'0 h',mid:'+'+h/2+' h',end:'+'+h+' h'}}
 if(timeMode==='present')return {label:utc(timeAnchor)+' · '+tr('selection','时间选择'),start:tr('Past','过去'),mid:tr('Now','现在'),end:tr('Future','未来')};
 return originalTimeInfo();
};
function defaultTime(m){return m==='present'?100:m==='deep'?65:m==='archive'?100:0}
function selectTime(m){stop();timeMode=m;time=defaultTime(m);if(m==='present')timeAnchor=Date.now();drawTime()}
function timeJumpControl(n){
 if(timeMode==='deep'){const jump=makeSelect([['','Jump to eon / milestone','跳转地质年代'],['4540','Formation 4.54 Ga','形成 45.4 亿年前'],['4000','Archean 4 Ga','太古宙 40 亿年前'],['2500','Proterozoic 2.5 Ga','元古宙 25 亿年前'],['539','Phanerozoic 539 Ma','显生宙 5.39 亿年前'],['252','Mesozoic 252 Ma','中生代 2.52 亿年前'],['66','Cenozoic 66 Ma','新生代 6600 万年前'],['0','Present','现代']], '',v=>{if(v!==''){time=100*(1-Number(v)/4540);updateTime()}});jump.setAttribute('aria-label',tr('Geological milestone','地质年代'));n.append(jump)}
 if(timeMode==='future'&&scope().scales){const sel=makeSelect([['climate','Climate to 2100','气候至 2100 年'],['geology','Geology to +250 Ma','地质至未来 2.5 亿年'],['solar','Solar to +5 Ga','太阳演化至未来 50 亿年']],centuryScale,v=>{centuryScale=v;time=0;updateTime()});n.append(sel)}
}
drawTime=function(){
 const s=scope(),n=$('time-modes');if(!s.m.includes(timeMode)){timeMode=s.m[0]==='deep'?'deep':'present';time=defaultTime(timeMode)}if(timeMode==='future'&&!s.scales)centuryScale='climate';
 n.replaceChildren();for(const [id,en,zh] of periods.filter(p=>s.m.includes(p[0]))){const b=btn(tr(en,zh),()=>selectTime(id));b.classList.toggle('active',id===timeMode);b.setAttribute('aria-pressed',String(id===timeMode));n.append(b)}timeJumpControl(n);const range=$('range');range.step=timeMode==='deep'?'0.01':'0.1';$('now').textContent=tr('Now','现在');$('now').disabled=!s.m.includes('present');updateTime()
};
$('now').onclick=()=>selectTime('present');
function formatNumber(v){return v===null||v===undefined?'—':Number(v).toLocaleString(lang==='zh'?'zh-CN':lang,{maximumSignificantDigits:7})}
function simpleTable(headers,rows){const t=el('table','detail-table result-table'),head=el('thead'),hr=el('tr');for(const h of headers)hr.append(el('th','',h));head.append(hr);const body=el('tbody');for(const r of rows){const trr=el('tr');for(const v of r)trr.append(el('td','',String(v)));body.append(trr)}t.append(head,body);const wrap=el('div','table-scroll');wrap.append(t);return wrap}
function drawHistogram(bins){
 const box=el('div','histogram'),max=Math.max(...bins.map(b=>b.count));for(const b of bins){const bar=el('div','hist-column'),x=el('div','hist-bar');x.style.height=(b.count/max*100)+'%';x.title=formatNumber(b.lo)+' – '+formatNumber(b.hi)+': '+b.count;bar.append(el('span','hist-count',String(b.count)),x);box.append(bar)}const axis=el('div','hist-axis');axis.append(el('span','',formatNumber(bins[0].lo)),el('span','',formatNumber(bins.at(-1).hi)));const wrap=el('div','hist-wrap');wrap.append(box,axis);return wrap
}
function visibleResults(result,output){
 output.replaceChildren();const {stats:s,points,bins,reg,kind,valid,excluded,filtered,sourceRows}=result;
 const cards=el('div','stat-grid');for(const [name,v] of [[tr('Valid','有效'),valid],[tr('Invalid / missing','无效 / 缺失'),excluded],[tr('Filtered out','筛除'),filtered],[tr('Mean','均值'),s?.mean],[tr('Median','中位数'),s?.median],[tr('Sample SD','样本标准差'),s?.sd]]){const c=el('div','stat-tile');c.append(el('span','muted',name),el('strong','',formatNumber(v)));cards.append(c)}output.append(cards);
 if(!s){output.append(el('p','notice',tr('No valid observations match this selection.','没有符合当前选择的有效观测。')));return}
 output.append(simpleTable([tr('Statistic','统计指标'),tr('Result','结果')],[[tr('Source rows','原始行数'),String(sourceRows)],[tr('Min','最小值'),formatNumber(s.min)],[tr('Q1','第一四分位'),formatNumber(s.q1)],[tr('Q3','第三四分位'),formatNumber(s.q3)],[tr('Max','最大值'),formatNumber(s.max)]]));
 if(kind==='histogram'&&bins.length){output.append(drawHistogram(bins),simpleTable([tr('Lower bound','下界'),tr('Upper bound','上界'),tr('Count','频数')],bins.map(b=>[formatNumber(b.lo),formatNumber(b.hi),b.count])))}
 if(kind==='series'&&points.length>=2){
  const start=points[0][0];const chart=chartCanvas(points.map(p=>[(p[0]-start)/86400000,p[1]]),tr('Days since ','距日期 ')+new Date(start).toISOString().slice(0,10),result.y,false);output.append(chart,el('p','muted',tr('UTC timestamp range: ','UTC 时间范围：')+new Date(start).toISOString()+' — '+new Date(points.at(-1)[0]).toISOString()));
 }
 if(kind==='regression'&&points.length>=2){output.append(chartCanvas(points,result.x,result.y,true));if(reg)output.append(simpleTable([tr('OLS coefficient','普通最小二乘指标'),tr('Value','数值')],[[tr('Slope','斜率'),formatNumber(reg.slope)],[tr('Intercept','截距'),formatNumber(reg.intercept)],[tr('R²','决定系数'),formatNumber(reg.r2)],[tr('Paired observations','配对观测'),reg.n]]));else output.append(el('p','notice',tr('Regression requires at least three pairs and nonconstant X and Y.','回归至少需要三组观测，且 X、Y 都不能是常数。')))}
 const noteText=tr('Results are unweighted and computed only from imported data. Verify units, sampling and measurement errors before scientific interpretation. No causal or forecast claims are made.','结果仅由导入数据无权重计算。科学解释前需核对单位、采样方式与测量误差；不作因果或预测结论。');output.append(el('p','notice',noteText));
 const exportBar=el('div','project-actions');exportBar.append(btn(tr('Export reproducible result (JSON)','导出可复现结果（JSON）'),()=>download('panorae-analysis-result.json',JSON.stringify(result,null,2),'application/json')),btn(tr('Export processed values (CSV)','导出处理后的数据（CSV）'),()=>{
  const rows=kind==='histogram'?[['lower','upper','count'],...bins.map(b=>[b.lo,b.hi,b.count])]:kind==='series'?[['timestamp_utc','value'],...points.map(p=>[new Date(p[0]).toISOString(),p[1]])]:kind==='regression'?[['x','y'],...points]:[['value'],...result.values.map(v=>[v])];
  download('panorae-analysis-output.csv',rows.map(r=>r.join(',')).join('\n'),'text/csv;charset=utf-8')
 }));output.append(exportBar)
}
function analysisWorkspace(w){
 const source=block(tr('Local scientific dataset','本地科研数据'),tr('Import observations collected from your own instruments or an authorized dataset. No uploaded data leaves the browser.','导入自有仪器或授权数据集的观测记录，数据不离开浏览器。'));source.append(importControl());w.append(source);
 if(!userData){const empty=block(tr('Analysis methods','分析方法'));for(const [a,b] of [['Descriptive statistics · mean, median, quartiles, sample SD','描述统计 · 均值、中位数、四分位数、样本标准差'],['Histogram · configurable bins','频数分布 · 可调分组'],['Time series · ISO timestamp observations','时间序列 · ISO 时间戳观测'],['Linear regression · OLS and R²','线性回归 · 普通最小二乘及决定系数']])empty.append(row(tr(a,b),tr('Import data first','请先导入数据')));w.append(empty);return}
 const options=userData.headers.map(h=>[h,h,h]);if(!userData.headers.includes(analysisY))analysisY=userData.headers[1];if(!userData.headers.includes(analysisX))analysisX=userData.headers[0];
 const a=block(tr('Analysis setup','分析设置'));const g=grid('science-form');const modes=[['summary','Descriptive statistics','描述统计'],['histogram','Distribution / histogram','分布 / 直方图'],['series','Time series (ISO dates)','时间序列（ISO 日期）'],['regression','Linear regression','线性回归']];
 g.append(field(tr('Method','方法'),makeSelect(modes,selectedAnalysis,v=>{selectedAnalysis=v;analysisResult=null;renderScience()})),field(tr('Value variable (Y)','数值变量（Y）'),makeSelect(options,analysisY,v=>{analysisY=v;analysisResult=null;renderScience()})));
 if(['series','regression'].includes(selectedAnalysis))g.append(field(selectedAnalysis==='series'?tr('ISO date / UTC timestamp column','ISO 日期 / UTC 时间戳列'):tr('Predictor variable (X)','解释变量（X）'),makeSelect(options,analysisX,v=>{analysisX=v;analysisResult=null;renderScience()})));
 if(selectedAnalysis==='histogram'){const bins=el('input');bins.type='number';bins.min='2';bins.max='50';bins.step='1';bins.value=histBins;bins.onchange=()=>{histBins=Number(bins.value);analysisResult=null;renderScience()};g.append(field(tr('Bins (2–50)','分组数（2–50）'),bins))}
 g.append(field(tr('Filter by exact category (optional)','按类别精确筛选（可选）'),makeSelect([['',tr('No filter','不筛选')],...options],groupCol,v=>{groupCol=v;groupValue='';analysisResult=null;renderScience()})));
 if(groupCol){const vals=Array.from(new Set(userData.rows.map(r=>r[userData.headers.indexOf(groupCol)]))).sort();if(vals.length<=500){if(!vals.includes(groupValue))groupValue=vals[0];g.append(field(tr('Category value','类别值'),makeSelect(vals.map(v=>[v,v||tr('(empty)','（空值）')]),groupValue,v=>{groupValue=v;analysisResult=null;renderScience()})))}else{const x=el('input');x.value=groupValue;x.onchange=()=>{groupValue=x.value;analysisResult=null;renderScience()};g.append(field(tr('Exact category value','精确类别值'),x))}}
 a.append(g,el('p','muted',tr('Blank and invalid numeric values are excluded and counted. Time series accepts ISO dates or timezone-qualified timestamps only.','空白及无效数值会排除并计数；时间序列仅接受 ISO 日期或含时区的时间戳。')));
 const result=block(tr('Results','分析结果')),output=el('div','analysis-output');result.append(output);const doRun=()=>{
  try{
    const hasX=['series','regression'].includes(selectedAnalysis);if(hasX&&analysisX===analysisY)throw Error('Select different columns');if(selectedAnalysis==='histogram'&&(!Number.isInteger(histBins)||histBins<2||histBins>50))throw Error('Invalid bins');
    const filter=groupCol?{column:groupCol,value:groupValue}:null;
    const data=PanoraeAnalysis.extract(userData,hasX?analysisX:null,analysisY,selectedAnalysis==='series'?'time':'number',filter);if(selectedAnalysis==='series')data.points.sort((a,b)=>a[0]-b[0]);
    analysisResult={kind:selectedAnalysis,methodVersion:'panorae-local-analysis-1',dataset:{name:userData.name,metadata:{...userData.metadata},sourceType:'user-provided',verified:false},scope:{region,bounds:studyBounds},x:hasX?analysisX:null,y:analysisY,filter,valid:data.values.length,excluded:data.excluded,filtered:data.filtered,sourceRows:userData.rows.length,stats:PanoraeAnalysis.stats(data.values),points:data.points,values:hasX?[]:data.values,bins:selectedAnalysis==='histogram'?PanoraeAnalysis.histogram(data.values,histBins):[],reg:selectedAnalysis==='regression'?PanoraeAnalysis.regression(data.points):null,createdAt:new Date().toISOString()};
    visibleResults(analysisResult,output)
  }catch(e){analysisResult=null;output.replaceChildren(el('p','notice',tr('Check columns and numeric range; histogram bins must be 2–50.','请检查数据列和数值范围；直方图分组范围须为 2–50。')))}
 };a.append(btn(tr('Run analysis','运行分析'),doRun));w.append(a,result);if(analysisResult)visibleResults(analysisResult,output);else output.append(el('div','empty-plot',tr('Ready to analyze imported observations.','准备分析导入的观测记录。')))
}
const originalShowScience=showScience;showScience=function(id){if(id!==scienceView)stop();originalShowScience(id)};
const prevScience=renderScience;renderScience=function(){prevScience();const n=$('science-tabs');n.setAttribute('aria-label',tr('Research tools','科研工具'));document.querySelector('.timeline').hidden=!['map','4d','coupled','projects','events'].includes(scienceView);if(!document.querySelector('.timeline').hidden)drawTime();workbench()};
const previousRender=render;render=function(){previousRender();$('type-badge').textContent=tr('DESIGN REFERENCE · NOT LIVE','设计参考 · 非实时');$('visual-note').textContent=tr('Fixed reference image. Embedded controls are illustrative; use the interactive controls outside it.','固定参考图，图内按钮仅为示意；请使用图外的可操作工具。');$('reference').textContent=tr('Full reference','完整设计图');$('page-description').textContent=L(page.desc);$('analysis-title').textContent=tr('Research inspector','科研检查器');workbench()};
$('range').oninput=()=>{time=Number($('range').value);updateTime()};
// Keep slider precision but step buttons to a distinguishable label.
function stepTime(direction){
 stop();
 const start=timeInfo().label,delta=direction*Number($('range').step||1);
 do{time=Math.max(0,Math.min(100,Math.round((time+delta)*100)/100))}
 while(time>0&&time<100&&timeInfo().label===start);
 updateTime()
}
$('prev-time').onclick=()=>stepTime(-1);
$('next-time').onclick=()=>stepTime(1);
render();
