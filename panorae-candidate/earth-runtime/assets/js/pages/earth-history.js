/* Earth history: plate reconstructions and the geological time scale.
   - Reconstructions from the GPlates Web Service (gws.gplates.org, EarthByte, CORS *), plate model MERDITH2021
     (Merdith et al. 2021, 1000 Ma to present, CC BY 4.0): 'paleocoast' reconstructed coastlines (painted land and
     ocean image layer covering the present-day imagery), 'paleoplates' reconstructed plate boundaries by type.
   - Time scale: ICS intervals (Macrostrat snapshot, CC BY 4.0, assets/data/earth/ics.json). The eon and era items
     ('ics:<name>') show the interval (boundaries, duration, subdivisions) and move the reconstruction into it when it
     lies within 1000 Ma.
   A panel sets the time in Ma (0-1000, 5 Myr steps) and names the ICS period/epoch at that time. Reconstructions
   are model output; uncertainty grows with age, most of all before about 250 Ma. */
(function(){
'use strict';
const GWS='https://gws.gplates.org/',MODEL='MERDITH2021',MAX=1000;
let ma=200,icsP=null,panel=null,ctx=null,timer=null;
const cache={},prims={},busy={};
const get=(u,ms=60000)=>fetch(u,{signal:AbortSignal.timeout(ms)}).then(r=>{if(!r.ok)throw Error('GPlates '+r.status);return r.json();});
const ics=()=>icsP||(icsP=fetch('assets/data/earth/ics.json',{signal:AbortSignal.timeout(20000)}).then(r=>{if(!r.ok)throw Error('ics '+r.status);return r.json();}).catch(e=>{icsP=null;throw e;}));
const at=(list,t,type)=>list.find(x=>x.type===type&&x.base>=t&&x.top<=t&&(t>0||x.top===0));
const fmt=t=>t>=1000?(t/1000).toFixed(t%1000?3:0).replace(/\.?0+$/,'')+' Ga':(+t.toFixed(3))+' Ma';
async function label(t){const j=await ics();const L=j.intervals;return ['eon','era','period','epoch'].map(k=>at(L,t,k)).filter(Boolean).map(x=>x.name).join(' › ');}
const BCOL={SubductionZone:'#4aa8ff',MidOceanRidge:'#ff5a5a',Transform:'#48d07a',FractureZone:'#48d07a'};
function drop(viewer,k){if(prims[k]){if(prims[k]._imagery)viewer.imageryLayers.remove(prims[k],true);else viewer.scene.primitives.remove(prims[k]);prims[k]=null;}}
async function draw(C,viewer,k){
 const stat=m=>window.EarthStatus?.set(k+'-status',m);
 if(busy[k]){busy[k]='again';return;}busy[k]=true;
 const t=ma;
 try{
  const url=k==='paleocoast'?GWS+'reconstruct/coastlines/?time='+t+'&model='+MODEL:GWS+'topology/plate_boundaries/?time='+t+'&model='+MODEL;
  const ck=k+t,j=cache[ck]||(cache[ck]=await get(url));
  if(!window.EarthLayerControl?.isOn(k))return;
  drop(viewer,k);const inst=[];
  if(k==='paleocoast'){
   // Painted on an equirectangular canvas and shown as one image layer: Cesium polygon geometry fails on some
   // reconstructed polygons (poles, antimeridian) and then stops the globe rendering. Ocean is painted too, so the
   // present-day imagery underneath is fully covered.
   const W=4096,Hh=2048,cv=document.createElement('canvas');cv.width=W;cv.height=Hh;const g2=cv.getContext('2d');
   g2.fillStyle='#173a5e';g2.fillRect(0,0,W,Hh);g2.fillStyle='#c8b48a';g2.strokeStyle='#8a7550';g2.lineWidth=1;
   const X=lon=>(lon+180)/360*W,Y=lat=>(90-lat)/180*Hh;
   for(const f of j.features){const g=f.geometry;const P=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
    for(const p of P){g2.beginPath();for(const r of p){r.forEach(([x,y],q)=>q?g2.lineTo(X(x),Y(y)):g2.moveTo(X(x),Y(y)));g2.closePath();}g2.fill('evenodd');g2.stroke();}}
   prims[k]=viewer.imageryLayers.addImageryProvider(new C.SingleTileImageryProvider({url:cv.toDataURL('image/png'),tileWidth:W,tileHeight:Hh,rectangle:C.Rectangle.fromDegrees(-180,-90,180,90)}));
   prims[k]._imagery=true;
  }else{
   const n={};
   for(const f of j.features){const g=f.geometry,ty=f.properties?.type||'Other';const L=g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[];
    for(const l of L){if(l.length<2)continue;n[ty]=(n[ty]||0)+1;inst.push(new C.GeometryInstance({geometry:new C.PolylineGeometry({positions:C.Cartesian3.fromDegreesArray(l.flat()),width:2,arcType:C.ArcType.GEODESIC}),attributes:{color:C.ColorGeometryInstanceAttribute.fromColor(C.Color.fromCssColorString(BCOL[ty]||'#e0e0e0'))}}));}}
   prims[k]=viewer.scene.primitives.add(new C.Primitive({geometryInstances:inst,appearance:new C.PolylineColorAppearance({translucent:false}),asynchronous:true}));
   j._n=n;
  }
  const lab=await label(t);
  stat(k==='paleocoast'?'Ancient continents at '+fmt(t)+' ('+lab+'): '+j.features.length+' reconstructed coastline polygons, painted over the present-day imagery (ocean blue, land sand) · plate model MERDITH2021 (Merdith et al. 2021) via GPlates Web Service · model reconstruction, uncertainty grows with age'
   :'Plate boundaries at '+fmt(t)+' ('+lab+'): '+Object.entries(j._n||{}).map(([a,b])=>a.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase()+' '+b).join(', ')+' · blue subduction, red ridge, green transform · MERDITH2021 topologies via GPlates Web Service');
  viewer.scene.requestRender();}
 catch(e){window.EarthStatus?.fail(k+'-status',k==='paleocoast'?'Ancient continents':'Plate boundaries (reconstructed)','GPlates Web Service',e);}
 finally{const again=busy[k]==='again';busy[k]=false;if(again||(t!==ma&&window.EarthLayerControl?.isOn(k)))void draw(C,viewer,k);}
}
// Fossils: PBDB collection clusters (colls/summary level 2, CC BY 4.0) of animal and plant fossils whose age falls
// mostly within ±5 Myr of the time, placed by reconstructing their present-day coordinates with the same MERDITH2021
// model, so they sit on the drawn continents. Sized by occurrence count. The diversity panel charts marine animal genera per stage (PBDB snapshot) with the
// big five mass extinctions at their ICS boundaries and a marker at the current time.
const PBDB='https://paleobiodb.org/data1.2/';
async function fossils(C,viewer){
 const k='fossils',stat=m=>window.EarthStatus?.set('fossils-status',m);
 if(busy[k]){busy[k]='again';return;}busy[k]=true;const t=ma;
 try{
  const ck='f'+t;let d=cache[ck];
  if(!d){const cs=await get(PBDB+'colls/summary.json?level=2&base_name=Metazoa,Plantae&max_ma='+(t+5)+'&min_ma='+Math.max(0,t-5)+'&timerule=major',45000);
   const rec=(cs.records||[]).filter(o=>Number.isFinite(+o.lng)&&Number.isFinite(+o.lat));
   let pos=[];if(rec.length){const body=new URLSearchParams({points:rec.map(o=>(+o.lng).toFixed(3)+','+(+o.lat).toFixed(3)).join(','),time:String(t),model:MODEL});
    const r=await fetch(GWS+'reconstruct/reconstruct_points/',{method:'POST',body,signal:AbortSignal.timeout(45000)}).then(r=>{if(!r.ok)throw Error('GPlates '+r.status);return r.json();});pos=r.coordinates||[];}
   d=cache[ck]={rec,pos};}
  if(!window.EarthLayerControl?.isOn(k))return;
  drop(viewer,k);const pc=new C.PointPrimitiveCollection();let n=0,off=0,occ=0,col=0;
  d.rec.forEach((o,q)=>{const c=d.pos[q];if(!c||Math.abs(c[0])>180||Math.abs(c[1])>90){off++;return;}n++;occ+=+o.noc||0;col+=+o.nco||0;
   const v=+o.noc||1;pc.add({position:C.Cartesian3.fromDegrees(c[0],c[1]),pixelSize:Math.min(16,4+2.2*Math.log10(v+1)*2),color:C.Color.fromCssColorString(v>=500?'#ff7a45':v>=50?'#ffb347':'#ffe08a').withAlpha(.9),outlineColor:C.Color.BLACK,outlineWidth:1});});
  prims[k]=viewer.scene.primitives.add(pc);
  const lab=await label(t);
  stat('Fossils at '+fmt(t)+' (±5 Myr, '+lab+'): '+n+' PBDB collection clusters ('+col.toLocaleString('en')+' collections, '+occ.toLocaleString('en')+' animal and plant occurrences)'+(off?', '+off+' clusters not on a reconstructed plate':'')+' · size and colour by occurrence count · positions reconstructed with MERDITH2021 · Paleobiology Database, CC BY 4.0 · sampling is uneven (where people collected), not a census');
  drawDiversity();viewer.scene.requestRender();}
 catch(e){window.EarthStatus?.fail('fossils-status','Fossils and extinction events','Paleobiology Database / GPlates',e);}
 finally{const again=busy[k]==='again';busy[k]=false;if(again||(t!==ma&&window.EarthLayerControl?.isOn(k)))void fossils(C,viewer);}
}
let divP=null,divPanel=null;
const div=()=>divP||(divP=fetch('assets/data/earth/pbdb-diversity.json',{signal:AbortSignal.timeout(20000)}).then(r=>{if(!r.ok)throw Error('diversity '+r.status);return r.json();}).catch(e=>{divP=null;throw e;}));
async function drawDiversity(){
 if(!window.EarthLayerControl?.isOn('fossils')){divPanel?.remove();divPanel=null;return;}
 const j=await div();const stages=[...j.stages].sort((a,b)=>b[1]-a[1]);const NS='http://www.w3.org/2000/svg',W=420,H=170,L=40,R=10,T=14,B=24,X=a=>L+(541-a)/541*(W-L-R),max=Math.max(...stages.map(s=>s[3])),Y=v=>T+(1-v/max)*(H-T-B);
 if(!divPanel){divPanel=document.createElement('section');divPanel.className='prem-panel co2-panel div-panel';const h=document.createElement('strong');h.textContent='Marine animal genera and mass extinctions (PBDB)';divPanel.appendChild(h);document.body.appendChild(divPanel);}
 divPanel.querySelector('svg')?.remove();divPanel.querySelector('p')?.remove();
 const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 '+W+' '+H);s.setAttribute('width',String(W));s.setAttribute('height',String(H));
 const el=(n,a,txt)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(txt)e.textContent=txt;s.appendChild(e);return e;};
 for(const a of [500,400,300,200,100,0]){el('line',{x1:X(a),x2:X(a),y1:T,y2:H-B,stroke:'#2a3342'});el('text',{x:X(a),y:H-8,fill:'#9aa4b2','font-size':10,'text-anchor':'middle'},a+' Ma');}
 el('text',{x:4,y:T+8,fill:'#9aa4b2','font-size':10},String(max));
 el('polyline',{points:stages.flatMap(st=>[X(st[1])+','+Y(st[3]),X(st[2])+','+Y(st[3])]).join(' '),fill:'none',stroke:'#5ac8fa','stroke-width':1.6});
 for(const [name,a] of j.extinctions){const ln=el('line',{x1:X(a),x2:X(a),y1:T,y2:H-B,stroke:'#ff5a5a','stroke-dasharray':'3 2'});const tt=document.createElementNS(NS,'title');tt.textContent=name+' · '+a+' Ma';ln.appendChild(tt);}
 if(ma<=541)el('line',{x1:X(ma),x2:X(ma),y1:T,y2:H-B,stroke:'#ffd166','stroke-width':2});
 divPanel.appendChild(s);
 const near=j.extinctions.find(e=>Math.abs(e[1]-ma)<=5),st=stages.find(x=>x[1]>=ma&&x[2]<=ma);
 const p=document.createElement('p');p.textContent=(st?'At '+fmt(ma)+': '+st[0]+' stage, '+st[3]+' genera sampled. ':'Before the Phanerozoic record charted here. ')+(near?'Mass extinction: '+near[0]+' ('+near[2]+', '+near[1]+' Ma). ':'')+'Red lines: big five extinctions; yellow: current time. Snapshot '+j.retrieved+'.';divPanel.appendChild(p);
}
// Paleoclimate: Scotese et al. 2021 global mean surface temperature for 100 stage-level maps (0-540 Ma, Zenodo
// 8238875, CC BY 4.0), means computed from the maps (assets/data/earth/paleoclimate.json). The maps use Scotese's
// PALEOMAP geography, not MERDITH2021, so only the global curve and the zonal profile at the nearest map are shown.
let pcP=null,pcPanel=null;
const pcData=()=>pcP||(pcP=fetch('assets/data/earth/paleoclimate.json',{signal:AbortSignal.timeout(20000)}).then(r=>{if(!r.ok)throw Error('paleoclimate '+r.status);return r.json();}).catch(e=>{pcP=null;throw e;}));
async function paleoclimate(){
 const stat=m=>window.EarthStatus?.set('paleoclimate-status',m);
 if(!window.EarthLayerControl?.isOn('paleoclimate')){pcPanel?.remove();pcPanel=null;stat('');return;}
 try{const j=await pcData(),S=j.series;if(!window.EarthLayerControl?.isOn('paleoclimate'))return;
  const near=S.reduce((b,x)=>Math.abs(x[0]-ma)<Math.abs(b[0]-ma)?x:b,S[0]);
  const NS='http://www.w3.org/2000/svg',W=420,H=150,L=34,R=10,T=12,B=22,X=a=>L+(540-a)/540*(W-L-R),lo=5,hi=40,Y=v=>T+(1-(v-lo)/(hi-lo))*(H-T-B);
  if(!pcPanel){pcPanel=document.createElement('section');pcPanel.className='prem-panel pc-panel';const h=document.createElement('strong');h.textContent='Global mean surface temperature (Scotese et al. 2021)';pcPanel.appendChild(h);document.body.appendChild(pcPanel);}
  pcPanel.querySelectorAll('svg,p').forEach(e=>e.remove());
  const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 '+W+' '+H);s.setAttribute('width',String(W));s.setAttribute('height',String(H));
  const el=(n,a,t)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(t)e.textContent=t;s.appendChild(e);return e;};
  for(const v of [10,20,30,40]){el('line',{x1:L,x2:W-R,y1:Y(v),y2:Y(v),stroke:'#2a3342'});el('text',{x:4,y:Y(v)+3,fill:'#9aa4b2','font-size':10},v+' °C');}
  for(const a of [500,400,300,200,100,0])el('text',{x:X(a),y:H-6,fill:'#9aa4b2','font-size':10,'text-anchor':'middle'},a+' Ma');
  el('line',{x1:L,x2:W-R,y1:Y(14.31),y2:Y(14.31),stroke:'#5a6b80','stroke-dasharray':'2 3'});
  el('polyline',{points:S.map(x=>X(x[0])+','+Y(x[1])).join(' '),fill:'none',stroke:'#ff9f43','stroke-width':1.8});
  if(ma<=540)el('line',{x1:X(ma),x2:X(ma),y1:T,y2:H-B,stroke:'#ffd166','stroke-width':2});
  pcPanel.appendChild(s);
  const z=document.createElementNS(NS,'svg');z.setAttribute('viewBox','0 0 420 60');z.setAttribute('width','420');z.setAttribute('height','60');
  near[2].forEach((v,q)=>{const x=10+q*22,hgt=Math.max(1,(v+50)/90*44),r=document.createElementNS(NS,'rect');r.setAttribute('x',x);r.setAttribute('y',50-hgt);r.setAttribute('width','18');r.setAttribute('height',String(hgt));r.setAttribute('fill',v>=20?'#ff7a45':v>=0?'#ffd166':'#5ac8fa');const tt=document.createElementNS(NS,'title');tt.textContent=(-90+q*10)+'° to '+(-80+q*10)+'°: '+v+' °C';r.appendChild(tt);z.appendChild(r);});
  const zl=document.createElementNS(NS,'text');zl.setAttribute('x','10');zl.setAttribute('y','59');zl.setAttribute('fill','#9aa4b2');zl.setAttribute('font-size','9');zl.textContent='90°S · zonal mean by 10° band · 90°N';z.appendChild(zl);pcPanel.appendChild(z);
  const odd=near[0]===65;
  const p=document.createElement('p');p.textContent='Nearest map '+near[0]+' Ma: global mean '+near[1]+' °C (today\'s map 14.3 °C, dashed), equator band '+near[2][9]+' °C, poles '+near[2][0]+' / '+near[2][17]+' °C.'+(odd?' This dataset\'s 65 Ma map is far colder than 60 and 70 Ma (22.2, 20.8 °C); shown as published.':'')+' Model (HadCM3L) adjusted to δ¹⁸O proxies and climate-sensitive rocks.';pcPanel.appendChild(p);
  stat('Paleoclimate at '+fmt(ma)+': global mean surface temperature '+near[1]+' °C (nearest map '+near[0]+' Ma; today 14.3 °C) · Scotese et al. 2021, Zenodo 8238875, CC BY 4.0 · means computed from the 1° maps · model constrained by proxies, uncertainty several °C');}
 catch(e){window.EarthStatus?.fail('paleoclimate-status','Paleoclimate','paleoclimate.json (Scotese et al. 2021)',e);}
}
// Paleo sea level: Franziskakis et al. 2025 PANALESIS eustatic sea level (Zenodo 15396265, CC BY 4.0), model-derived
// from synthetic palaeotopography; v0 0-545 Ma, v1 330-550 Ma. Linear interpolation between published ages.
let slP=null,slPanel=null;
const slData=()=>slP||(slP=fetch('assets/data/earth/paleosealevel.json',{signal:AbortSignal.timeout(20000)}).then(r=>{if(!r.ok)throw Error('paleosealevel '+r.status);return r.json();}).catch(e=>{slP=null;throw e;}));
const interp=(S,a)=>{if(a<S[0][0]||a>S[S.length-1][0])return null;for(let i=1;i<S.length;i++)if(a<=S[i][0]){const [a0,v0]=S[i-1],[a1,v1]=S[i];return a1===a0?v0:v0+(v1-v0)*(a-a0)/(a1-a0);}return null;};
async function sealevel(){
 const stat=m=>window.EarthStatus?.set('paleosealevel-status',m);
 if(!window.EarthLayerControl?.isOn('paleosealevel')){slPanel?.remove();slPanel=null;stat('');return;}
 try{const j=await slData();if(!window.EarthLayerControl?.isOn('paleosealevel'))return;
  const NS='http://www.w3.org/2000/svg',W=420,H=140,L=40,R=10,T=10,B=22,X=a=>L+(550-a)/550*(W-L-R),lo=-100,hi=400,Y=v=>T+(1-(v-lo)/(hi-lo))*(H-T-B);
  if(!slPanel){slPanel=document.createElement('section');slPanel.className='prem-panel sl-panel';const h=document.createElement('strong');h.textContent='Eustatic sea level (PANALESIS, Franziskakis et al. 2025)';slPanel.appendChild(h);document.body.appendChild(slPanel);}
  slPanel.querySelectorAll('svg,p').forEach(e=>e.remove());
  const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 '+W+' '+H);s.setAttribute('width',String(W));s.setAttribute('height',String(H));
  const el=(n,a,t)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(t)e.textContent=t;s.appendChild(e);return e;};
  for(const v of [0,100,200,300,400])el('text',{x:2,y:Y(v)+3,fill:'#9aa4b2','font-size':10},v+' m');
  el('line',{x1:L,x2:W-R,y1:Y(0),y2:Y(0),stroke:'#5a6b80','stroke-dasharray':'2 3'});
  for(const a of [500,400,300,200,100,0])el('text',{x:X(a),y:H-6,fill:'#9aa4b2','font-size':10,'text-anchor':'middle'},a+' Ma');
  el('polyline',{points:j.v1.map(x=>X(x[0])+','+Y(x[1])).join(' '),fill:'none',stroke:'#c39bff','stroke-width':1.2,'stroke-dasharray':'4 2'});
  el('polyline',{points:j.v0.map(x=>X(x[0])+','+Y(x[1])).join(' '),fill:'none',stroke:'#5ac8fa','stroke-width':1.8});
  if(ma<=550)el('line',{x1:X(ma),x2:X(ma),y1:T,y2:H-B,stroke:'#ffd166','stroke-width':2});
  slPanel.appendChild(s);
  const a=interp(j.v0,ma),b=interp(j.v1,ma),f=v=>v==null?'unavailable':(v>=0?'+':'')+v.toFixed(0)+' m';
  const p=document.createElement('p');p.textContent='At '+fmt(ma)+': v0 (blue) '+f(a)+', v1 (purple, 330–550 Ma) '+f(b)+' relative to today\'s level. Model-derived from reconstructed topography and ocean volume, not a proxy record; the model gives −12 m at 0 Ma.';slPanel.appendChild(p);
  stat('Paleo sea level at '+fmt(ma)+': '+f(a)+(b!=null?' (v1 '+f(b)+')':'')+' eustatic, relative to present · PANALESIS model, Franziskakis et al. 2025, Zenodo 15396265, CC BY 4.0 · interpolated between published ages · model output, not observation');}
 catch(e){window.EarthStatus?.fail('paleosealevel-status','Paleo sea level','paleosealevel.json (Franziskakis et al. 2025)',e);}
}
async function intervals(keys){
 const j=await ics(),L=j.intervals;
 return keys.map(k=>{const name=k.slice(4);const x=L.find(i=>i.name.toLowerCase()===name&&(i.type==='eon'||i.type==='era'));if(!x)return null;
  const kids=L.filter(i=>i.type===(x.type==='eon'?'era':'period')&&i.base<=x.base&&i.top>=x.top&&i!==x).map(i=>i.name);
  return {...x,duration:+(x.base-x.top).toFixed(3),subdivisions:kids};}).filter(Boolean);
}
function showPanel(on){
 if(!on){panel?.remove();panel=null;return;}
 if(panel)return;
 const p=document.createElement('section');p.className='ev-panel history-panel';
 const h=document.createElement('strong');h.textContent='Geological time';p.appendChild(h);
 const row=document.createElement('div');row.className='ev-row';
 const s=document.createElement('input');s.type='range';s.min='0';s.max=String(MAX);s.step='5';s.value=String(ma);s.setAttribute('aria-label','Millions of years ago');
 const out=document.createElement('output');out.textContent=fmt(ma);
 s.oninput=()=>{out.textContent=fmt(Number(s.value));};
 s.onchange=()=>{setTime(Number(s.value));};
 row.append(s,out);p.appendChild(row);
 const info=document.createElement('div');info.className='history-info';p.appendChild(info);
 const cards=document.createElement('div');cards.className='history-cards';p.appendChild(cards);
 document.body.appendChild(p);panel=p;
}
async function refresh(){
 if(!panel)return;const lab=await label(ma).catch(()=>'');
 const pn=panel;if(!pn)return;   // the panel may have closed while the label loaded
 pn.querySelector('output').textContent=fmt(ma);pn.querySelector('input').value=String(ma);
 pn.querySelector('.history-info').textContent=(lab||'')+' · reconstructions: MERDITH2021, 0–1000 Ma';
}
function setTime(t){ma=Math.max(0,Math.min(MAX,Math.round(t/5)*5));clearTimeout(timer);
 timer=setTimeout(()=>{if(!ctx)return;for(const k of ['paleocoast','paleoplates'])if(window.EarthLayerControl?.isOn(k))void draw(ctx.C,ctx.viewer,k);if(window.EarthLayerControl?.isOn('fossils'))void fossils(ctx.C,ctx.viewer);void paleoclimate();void sealevel();for(const k of ['earthmoon','origin'])if(window.EarthLayerControl?.isOn(k))void early(ctx.C,ctx.viewer,k);},150);void refresh();}
let lastIcs='';
// Early Earth (Earth & Moon formation; origin of life): cited event ages on a 4.6 Ga timeline, and the localities that
// have a Wikidata coordinate (CC0) as markers, moved with MERDITH2021 to the slider time (their rocks are older than the
// 1000 Ma model limit, so this is where the site sits at the shown time, not where it formed).
let eeP=null;const eePanels={};
const eeData=()=>eeP||(eeP=fetch('assets/data/earth/early-earth.json',{signal:AbortSignal.timeout(20000)}).then(r=>{if(!r.ok)throw Error('early-earth '+r.status);return r.json();}).catch(e=>{eeP=null;throw e;}));
const EE={earthmoon:['Earth & Moon formation','地球与月球形成','#c39bff'],origin:['Origin of life','生命起源','#7ee081']};
async function early(C,viewer,k){
 const stat=m=>window.EarthStatus?.set(k+'-status',m);
 if(!window.EarthLayerControl?.isOn(k)){drop(viewer,k);eePanels[k]?.remove();delete eePanels[k];stat('');return;}
 try{const j=await eeData(),E=j[k],[en,,col]=EE[k];
  const locs=E.filter(e=>e.loc);let pos=locs.map(e=>[e.loc[1],e.loc[0]]),moved=false;
  try{if(locs.length&&ma>0){const body=new URLSearchParams({points:pos.map(p=>p[0]+','+p[1]).join(','),time:String(ma),model:MODEL});
   const r=await fetch(GWS+'reconstruct/reconstruct_points/',{method:'POST',body,signal:AbortSignal.timeout(30000)}).then(r=>{if(!r.ok)throw Error('GPlates '+r.status);return r.json();});
   const c=r.coordinates||[];if(c.length===pos.length){pos=c.map((p,q)=>Math.abs(p[0])<=180&&Math.abs(p[1])<=90?p:pos[q]);moved=true;}}}catch(e){}
  if(!window.EarthLayerControl?.isOn(k))return;
  drop(viewer,k);const pc=new C.PointPrimitiveCollection(),lc=new C.LabelCollection(),grp=new C.PrimitiveCollection();
  locs.forEach((e,q)=>{const p=C.Cartesian3.fromDegrees(pos[q][0],pos[q][1]);pc.add({position:p,pixelSize:11,color:C.Color.fromCssColorString(col),outlineColor:C.Color.BLACK,outlineWidth:2});
   lc.add({position:p,text:fmt(e.ma)+' · '+e.en.split(':').pop().split(',').pop().trim(),font:'12px sans-serif',fillColor:C.Color.WHITE,outlineColor:C.Color.BLACK,outlineWidth:3,style:C.LabelStyle.FILL_AND_OUTLINE,pixelOffset:new C.Cartesian2(10,-8),disableDepthTestDistance:0});});
  grp.add(pc);grp.add(lc);prims[k]=viewer.scene.primitives.add(grp);
  let pn=eePanels[k];if(!pn){pn=eePanels[k]=document.createElement('section');pn.className='prem-panel early-panel early-'+k;const h=document.createElement('strong');h.textContent=en+' · timeline 4.6 Ga to 0.5 Ga';pn.appendChild(h);document.body.appendChild(pn);}
  pn.querySelectorAll('svg,ol,p').forEach(x=>x.remove());
  const NS='http://www.w3.org/2000/svg',W=380,Ht=46,X=a=>12+(4600-a)/4100*(W-24);
  const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 '+W+' '+Ht);s.setAttribute('width',String(W));s.setAttribute('height',String(Ht));
  const el=(n,a,t)=>{const x=document.createElementNS(NS,n);for(const q in a)x.setAttribute(q,a[q]);if(t)x.textContent=t;s.appendChild(x);return x;};
  el('line',{x1:12,x2:W-12,y1:20,y2:20,stroke:'#3a4556','stroke-width':2});
  for(const g of [4.5,4,3.5,3,2.5,2,1.5,1,0.5])el('text',{x:X(g*1000),y:42,fill:'#9aa4b2','font-size':9,'text-anchor':'middle'},g+' Ga');
  E.forEach((e,q)=>{if(e.range)el('line',{x1:X(e.range[0]),x2:X(e.range[1]),y1:20,y2:20,stroke:col,'stroke-width':6,'stroke-opacity':.45});
   const c=el('circle',{cx:X(e.ma),cy:20,r:3.5,fill:col,stroke:'#000'});const t=document.createElementNS(NS,'title');t.textContent=e.en+' · '+fmt(e.ma);c.appendChild(t);
   el('text',{x:X(e.ma),y:11-(q%2)*0,fill:'#cfd6df','font-size':8,'text-anchor':'middle'},String(q+1));});
  if(ma>=500)el('line',{x1:X(ma),x2:X(ma),y1:6,y2:30,stroke:'#ffd166','stroke-width':2});
  pn.appendChild(s);
  const ol=document.createElement('ol');
  for(const e of E){const li=document.createElement('li');li.textContent=e.en+' — '+fmt(e.ma)+(e.range?' ('+fmt(e.range[0])+'–'+fmt(e.range[1])+')':'')+' · '+e.status+' · '+e.ref+(e.loc?'':' · no open coordinate, not on the map');ol.appendChild(li);}
  pn.appendChild(ol);
  const n=locs.length,dis=E.filter(e=>/disputed|debated/.test(e.status)).length;
  stat(en+': '+E.length+' dated events ('+dis+' disputed or debated, labelled), '+n+' localities on the globe'+(moved?' moved to '+fmt(ma)+' with MERDITH2021 (rocks predate the 1000 Ma model limit)':' at present-day positions')+' · ages from cited literature · coordinates Wikidata (CC0)');}
 catch(e){window.EarthStatus?.fail(k+'-status',EE[k][0],'early-earth.json',e);}
}
async function sync(C,viewer,on){
 ctx={C,viewer};
 const icsKeys=['ics:hadean','ics:archean','ics:proterozoic','ics:phanerozoic','ics:paleozoic','ics:mesozoic','ics:cenozoic'].filter(on);
 const any=on('paleocoast')||on('paleoplates')||on('fossils')||on('paleoclimate')||on('paleosealevel')||on('earthmoon')||on('origin')||icsKeys.length;
 showPanel(!!any);
 void paleoclimate();void sealevel();
 for(const k of ['earthmoon','origin'])if(!on(k)||!prims[k])void early(C,viewer,k);
 if(!on('fossils')){drop(viewer,'fossils');divPanel?.remove();divPanel=null;window.EarthStatus?.set('fossils-status','');}else if(!prims.fossils)void fossils(C,viewer);
 for(const k of ['paleocoast','paleoplates']){
  if(!on(k)){drop(viewer,k);window.EarthStatus?.set(k+'-status','');}
  else if(!prims[k])void draw(C,viewer,k);
 }
 const sig=icsKeys.join(',');
 if(sig!==lastIcs){const added=icsKeys.find(k=>!lastIcs.split(',').includes(k));lastIcs=sig;
  try{const list=await intervals(icsKeys);
   {const c=panel?.querySelector('.history-cards');if(c)c.replaceChildren(...list.map(x=>{const d=document.createElement('p');d.textContent=x.name+' ('+x.type+'): '+fmt(x.base)+(x.informal_base?' (informal base)':'')+' – '+fmt(x.top)+', '+fmt(x.duration).replace(' Ma',' Myr').replace(' Ga',' Gyr')+(x.subdivisions.length?' · '+x.subdivisions.join(', '):'');return d;}));}
   for(const x of list)window.EarthStatus?.set('ics-'+x.name.toLowerCase()+'-status',x.name+' '+x.type+': '+fmt(x.base)+(x.informal_base?' (informal base, age of the Solar System)':'')+' to '+fmt(x.top)+(x.base>MAX?' · older than the 1000 Ma reconstruction limit, globe keeps its time':'')+' · ICS chart ages via Macrostrat (CC BY 4.0)');
   for(const k of ['ics:hadean','ics:archean','ics:proterozoic','ics:phanerozoic','ics:paleozoic','ics:mesozoic','ics:cenozoic'])if(!icsKeys.includes(k))window.EarthStatus?.set('ics-'+k.slice(4)+'-status','');
   const x=added&&list.find(i=>'ics:'+i.name.toLowerCase()===added);
   if(x&&x.top<MAX)setTime(Math.min(MAX,(Math.min(x.base,MAX)+x.top)/2));
  }catch(e){window.EarthStatus?.fail('ics-status','Geological time scale','ics.json',e);}
 }
 void refresh();
}
async function query(lat,lon){
 const r=await get(GWS+'reconstruct/reconstruct_points/?points='+lon.toFixed(4)+','+lat.toFixed(4)+'&time='+ma+'&model='+MODEL,20000);
 const c=r.coordinates?.[0];const ok=c&&Math.abs(c[0])<=180&&Math.abs(c[1])<=90;   // 999.99 = not on a reconstructed plate
 return {ma,label:await label(ma),then:ok?[+c[1].toFixed(2),+c[0].toFixed(2)]:null};
}
window.EarthHistory={sync,setTime,time:()=>ma,query,shown:k=>!!prims[k],intervals};
})();
