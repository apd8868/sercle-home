'use strict';
// Presentation modes share the same scientific plan. Advanced tools remain in Research.
const allowedViews={explore:['map','events'],learn:['map','events','4d'],research:views.map(v=>v[0]).concat('events')};
function openGuide(){
 const wrap=el('div');wrap.className='guide-grid';
 const choices=[['explore','Explore','探索','Observe the planet, browse natural events and choose layers. Map layers show their source and availability.','观察地球、浏览自然事件并选择图层。地图图层会标明来源与可用状态。'],['learn','Learn','学习','Read scientific concepts, examine timelines and study reference visualizations.','学习科学原理、观察时间线与参考图。'],['research','Research','科研','Define study areas, measure distances and areas, import CSV and run reproducible local analyses.','定义研究区、测量距离和面积、导入 CSV 并开展可复现的本地分析。']];
 for(const [id,en,zh,a,b] of choices){const c=el('section','guide-card');c.append(el('h3','',tr(en,zh)),el('p','muted',tr(a,b)),btn(tr('Open ','进入')+tr(en,zh),()=>{$('dialog').close();setMode(id)}));wrap.append(c)}
 if(!['en','zh'].includes(lang))wrap.append(el('p','muted',tr('Some specialized scientific explanations and reference image labels are currently available in English.','部分专业科学说明及参考图中文字目前仍以英文提供。')));wrap.append(el('p','notice',tr('Preview status: Earth reference imagery and selected layer settings are not live scientific observations. Local computations use only your data.','预览状态：参考图与图层设置不是实时科学观测；本地计算只使用您提供的数据。')));modal(tr('Explore space and time','探索空间与时间'),wrap)
}
function areaTool(){
 const w=el('div');w.append(el('p','muted',tr('Approximate area of a latitude/longitude rectangle on a sphere (R = 6,371 km). Perimeter follows its two meridians and two parallels, not a surveyed boundary.','估算球面经纬度矩形面积（半径 6371 km）。周长沿两条经线和两条纬线计算，并非测绘边界。')));
 const box=grid('science-form'),keys=['south','west','north','east'],inputs=[];
 for(const [i,t] of [['South latitude','南纬界'],['West longitude','西经界'],['North latitude','北纬界'],['East longitude','东经界']].entries()){const n=el('input');n.type='number';n.step='any';n.value=studyBounds?.[keys[i]]??'';inputs.push(n);box.append(field(tr(...t),n))}
 const result=el('div','science-result');w.append(box,btn(tr('Calculate area and perimeter','计算面积和周长'),()=>{result.replaceChildren();const b=PanoraeAnalysis.bounds(...inputs.map(i=>i.value));if(!b){result.append(el('p','notice',tr('Enter valid geographic bounds.','请输入有效经纬度边界。')));return}const m=PanoraeAnalysis.regionMetrics(b);result.append(row(tr('Approximate area','近似面积'),formatNumber(m.areaKm2)+' km²'),row(tr('Approximate perimeter','近似周长'),formatNumber(m.perimeterKm)+' km'),row(tr('Longitude span','经度跨度'),formatNumber(m.longitudeSpan)+'°'),btn(tr('Save as study region','保存为研究区域'),()=>{studyBounds=b;$('dialog').close();render()}),btn(tr('Export measurement','导出测量'),()=>download('panorae-region-measurement.json',JSON.stringify({bounds:b,...m,method:'spherical latitude-longitude rectangle',radiusKm:6371},null,2),'application/json')))}),result);modal(tr('Geographic area and perimeter','地理面积与周长'),w)
}
const uxOldSetMode=setMode;setMode=function(id){if(!allowedViews[id])return;stop();if(!allowedViews[id].includes(scienceView))scienceView='map';uxOldSetMode(id);};
// Event center is a separate view under Global Events. Keep it in browser history.
const uxOldShowScience=showScience;
showScience=function(id){
 if(page.id==='global-events'&&(id==='events'||scienceView==='events'||location.hash==='#event-center')){
  const hash=id==='events'?'#event-center':'#global-events';
  if(location.hash!==hash)history.pushState(null,'',hash);
  stop();
  if(!allowedViews[mode].includes(id))mode='research';
  scienceView=id;
  if(id==='map')window.returnToGlobe?.();
  render();
  return;
 }
 if(!allowedViews[mode].includes(id)){mode='research';scienceView=id;render();return;}
 uxOldShowScience(id);nav();
};
const uxOldRoute=route;route=function(){
 if(location.hash==='#research-lab')mode='research';
 if(location.hash==='#global-events'||!location.hash){
  scienceView='map';window.returnToGlobe?.();
 }
 uxOldRoute();
};
const uxOldNav=nav;nav=function(){uxOldNav();const labels=[['Events','自然事件'],['Earth Systems','地球系统'],['Through Time','时间演化'],['Space Weather','空间天气'],['Research','科研']];Array.from($('tabs').children).forEach((a,i)=>{a.title=a.textContent;if(labels[i])a.textContent=tr(...labels[i]);if(a.hash==='#global-events')a.onclick=e=>{
 if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||page.id!=='global-events')return;
 e.preventDefault();stop();window.returnToGlobe?.();scienceView='map';
 if(location.hash!=='#global-events')history.pushState(null,'','#global-events');
 render();
};if(a.href?.endsWith('#research-lab'))a.onclick=()=>{if(page.id==='research-lab')setMode('research')}});$('subtabs').hidden=true;document.body.dataset.mode=mode;for(const b of $('modes').children)b.title=tr('Switch usage mode','切换使用模式');};
function workbenchV7(){
 const bar=$('workbench-bar');bar.replaceChildren();const crumb=el('div','workspace-switch');
 const all=el('select');all.setAttribute('aria-label',tr('Choose a scientific topic','选择学科主题'));for(const [g,en,zh] of groups){const group=el('optgroup');group.label=tr(en,zh);for(const p of catalog.filter(p=>p.group===g)){const o=el('option','',L(p.name));o.value=p.id;group.append(o)}all.append(group)}all.value=page.id;all.onchange=()=>goPage(all.value);crumb.append(el('span','workbench-label',tr('Topic','主题')),all);bar.append(crumb);
 const actions=el('div','workbench-actions');
 if(page.id==='global-events'&&scienceView==='events'){
  actions.append(btn('← '+tr('Return to Earth','返回地球'),()=>showScience('map')))
 }else if(mode==='research'){
  const tools=[['','Research tools','科研工具'],['area','Area & perimeter','面积与周长'],['distance','Distance','距离'],['region','Study region','研究区域'],['compare','Layer comparison','图层对比'],['reference','Reference comparison','参考图对比'],['export','Export plan','导出方案']];
  const select=makeSelect(tools,'',v=>{select.value='';const fn={area:areaTool,distance:measure,region:regionDialog,compare:compare,reference:compareViews,export:()=>download('panorae-study-plan.json',JSON.stringify(plan(),null,2),'application/json')}[v];fn?.()});select.setAttribute('aria-label',tr('Research tools','科研工具'));actions.append(select)
 }else if(mode==='learn'){actions.append(btn(tr('Scientific concepts','科学原理'),()=>modal(tr('Scientific concepts','科学原理'),el('p','',L(page.learn)))))}else if(page.id==='global-events'){actions.append(btn(tr('Event center','事件中心'),()=>showScience('events')))}
 if(region||studyBounds){const x=el('span','region-chip',region||tr('Coordinate bounds','经纬度范围'));x.title=studyBounds?JSON.stringify(studyBounds):region;actions.append(x)}bar.append(actions)
}
workbench=workbenchV7;
const uxOldLayers=layers;layers=function(){uxOldLayers();if(mode!=='research'){const panel=$('left-body');const params=panel.children[0];if(params?.classList.contains('context-section'))params.hidden=true;const heading=panel.children.find?.(x=>x.className==='layer-heading')||Array.from(panel.children).find(x=>x.className==='layer-heading');if(heading)heading.firstChild&&(heading.firstChild.textContent=tr('Explore layers','探索图层'))}};
const uxOldRight=right;right=function(){
 if(mode==='research'){uxOldRight();return}
 const box=$('right-body');box.replaceChildren();
 const intro=el('section','quick-intro');intro.append(el('h3','',mode==='learn'?tr('Understand the science','理解科学'):tr('Explore this world','探索这个世界')),el('p','muted',mode==='learn'?L(page.learn):page.id==='global-events'?tr('Explore Earth, natural events and scientific knowledge across space and time. Select a topic or enter learning and research modes.','跨越空间与时间，探索地球、自然事件与科学知识。请选择主题，或进入学习和科研模式。'):L(page.desc)));
 if(mode==='explore')intro.append(btn(tr('Learn about this topic','学习这个主题'),()=>setMode('learn')));else intro.append(btn(tr('Explore the timeline','探索时间轴'),()=>showScience('4d')));
 box.append(intro);
 if(page.id==='global-events'){const events=section(tr('Global event categories','全球事件类别'));const g=el('div','event-tabs');for(const [id,en,zh] of evTypes){const b=btn(tr(en,zh),()=>{eventCategory=id;showScience('events')});g.append(b)}events.append(g);box.append(events)}
 const state=section(tr('Data status','数据状态'));state.append(el('p','notice',tr('Reference imagery only. Verified agency feeds are not connected.','仅供设计参考，尚未接入已核实的机构数据。')));if(!document.getElementById('planet-frame')&&!['global-events','living-earth','weather','oceans','geology','land-water','climate-cryosphere','research-lab'].includes(page.id))box.append(state);
 if(mode==='learn'){const sourcesBox=section(tr('Scientific sources','科学资料来源'));for(const id of page.source){const a=el('a','selected',id);a.href=sources[id];a.target='_blank';a.rel='noopener noreferrer';sourcesBox.append(a)}box.append(sourcesBox)}
 const guide=section(tr('Start here','开始探索'));guide.append(btn(tr('Using Panorae','如何使用 Panorae'),openGuide),btn(tr('Open research mode','进入科研模式'),()=>setMode('research')));box.append(guide)
};
function cleanEarth(){
 const clean=['global-events','living-earth'].includes(page.id)&&scienceView==='map';
 const clip=$('image-clip'),art=$('artwork');clip.classList.toggle('clean-earth',clean);
 if(clean){clip.style.setProperty('--crop-ratio','720/840');clip.style.setProperty('--img-width','100%');clip.style.setProperty('--img-left','0%');clip.style.setProperty('--img-top','0%');art.src='assets/earth-observation.webp';art.alt=tr('Archived NASA Blue Marble Earth imagery, not live','NASA Blue Marble 历史地球影像，非实时');$('visual-note').textContent=tr('Archived NASA Blue Marble imagery · no live overlays','NASA Blue Marble 历史影像 · 未叠加实时数据');$('type-badge').textContent=tr('ARCHIVED IMAGERY','历史影像')}
 else if(scienceView==='map'){$('visual-note').textContent=tr('Fixed design reference; no live layers.','固定设计参考；无实时图层。')}
}
const uxOldScience=renderScience;renderScience=function(){
 uxOldScience();
 const n=$('science-tabs'),available=allowedViews[mode];for(const b of Array.from(n.children)){const key=views.find(v=>tr(v[1],v[2])===b.textContent)?.[0]||'events';b.hidden=!available.includes(key)}
 $('unified-toolbar').hidden=mode==='explore'&&page.id!=='global-events';
 if(mode==='learn'){$('unified-toolbar').hidden=false;}
 cleanEarth();fitImage()
};
function fitImage(){
 // Fit the complete illustration inside the available frame, not across the toolbar.
 const box=$('illustration'),clip=$('image-clip');if(!box||!clip||!box.clientWidth||!box.clientHeight)return;
 const w=box.clientWidth,h=box.clientHeight,[x,x2,y,y2]=page.crop,ratio=clip.classList.contains('clean-earth')?720/840:(x2-x)/(y2-y);
 const width=Math.min(w-12,h*ratio);if(width>10)clip.style.width=width+'px';
}
const uxOldRender=render;render=function(){uxOldRender();document.body.dataset.mode=mode;const titles={explore:['Explore','探索'],learn:['Learn','学习'],research:['Research inspector','科研检查器']};$('analysis-title').textContent=tr(...titles[mode]);$('preview-badge').textContent=tr('PREVIEW','预览');const banner=$('opening-banner');if(banner){const copy=tr('Opening Soon','即将推出')+' ◆ '+tr('PREVIEW EDITION','预览版');banner.title=copy;banner.setAttribute('aria-label',copy);}for(const [id,en,zh] of [['language','Language','语言'],['plus','Zoom in','放大'],['minus','Zoom out','缩小'],['hide-left','Collapse layers','收起图层'],['hide-right','Collapse information','收起信息'],['close-dialog','Close','关闭'],['range','Time selection','时间选择'],['panorae-home','Panorae home','Panorae 首页']]){const x=$(id);if(x)x.setAttribute('aria-label',tr(en,zh));}$('help').textContent=tr('Guide','指南');$('help').title=tr('How to use Panorae','如何使用 Panorae');$('help').onclick=openGuide;$('background').textContent=tr('Background','背景');$('fullscreen').textContent=tr('Full screen','全屏');$('reference').textContent=tr('Design reference','设计参考');$('reference').title=tr('Open original annotated design illustration','查看完整带注释设计图');cleanEarth();fitImage()};
$('help').onclick=openGuide;const actions=document.querySelector('.header-actions');if(actions)actions.append($('help'));
if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(()=>fitImage());observer.observe($('illustration'))}
if(window.addEventListener)window.addEventListener('resize',fitImage);
// Data quality and grouped comparison are an independent, local analysis supplement.
const oldAnalysisWorkspace=analysisWorkspace;analysisWorkspace=function(w){
 oldAnalysisWorkspace(w);if(!userData)return;
 const q=block(tr('Data quality and completeness','数据质量与完整性'),tr('Inspect every column before selecting an analysis. Counts are based on imported rows.','分析前检查每个数据列；统计仅基于导入数据。'));
 const quality=PanoraeAnalysis.quality(userData);q.append(simpleTable([tr('Column','数据列'),tr('Rows','行数'),tr('Blank','空白'),tr('Numeric','数值'),tr('ISO date','ISO日期'),tr('Distinct','唯一值')],quality.map(x=>[x.column,x.rows,x.blank,x.numeric,x.isoDates,x.distinct])),btn(tr('Export quality report','导出数据质量报告'),()=>download('panorae-data-quality.json',JSON.stringify({dataset:userData.name,quality},null,2),'application/json')));w.append(q);
 const c=block(tr('Compare groups','分组对比'),tr('Compare the same measured variable across categories (e.g. regions or stations). Values must use the same units.','按地区、站点等类别对比同一测量变量，必须使用相同单位。'));let y=userData.headers[1],g=userData.headers[0];const opts=userData.headers.map(v=>[v,v]),f=grid('science-form');f.append(field(tr('Measured variable','测量变量'),makeSelect(opts,y,v=>y=v)),field(tr('Group by','分组依据'),makeSelect(opts,g,v=>g=v)));const result=el('div','science-result');c.append(f,btn(tr('Compare group statistics','对比分组统计'),()=>{result.replaceChildren();try{const data=PanoraeAnalysis.groupStats(userData,y,g);if(!data.groups.length)throw Error('No numeric data');result.append(simpleTable([tr('Group','分组'),tr('Valid','有效'),tr('Mean','均值'),tr('Median','中位数'),tr('Sample SD','样本标准差'),tr('Min','最小'),tr('Max','最大')],data.groups.map(x=>[x.group||tr('(empty)','（空白）'),x.n,formatNumber(x.mean),formatNumber(x.median),formatNumber(x.sd),formatNumber(x.min),formatNumber(x.max)])),el('p','muted',tr('Rows with missing or invalid values: ','缺失或无效数值：')+data.missing),btn(tr('Export group comparison','导出分组对比'),()=>download('panorae-group-comparison.json',JSON.stringify({method:'unweighted group descriptive statistics',dataset:{name:userData.name,metadata:userData.metadata},variable:y,groupBy:g,...data},null,2),'application/json')))}catch{result.append(el('p','notice',tr('Choose distinct columns, numeric observations and no more than 100 groups.','请选择不同的列、有效数值且分组数不超过100。')))}}),result);w.append(c)
};
render();
