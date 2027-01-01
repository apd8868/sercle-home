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
 timer=setTimeout(()=>{if(ctx)for(const k of ['paleocoast','paleoplates'])if(window.EarthLayerControl?.isOn(k))void draw(ctx.C,ctx.viewer,k);},150);void refresh();}
let lastIcs='';
async function sync(C,viewer,on){
 ctx={C,viewer};
 const icsKeys=['ics:hadean','ics:archean','ics:proterozoic','ics:phanerozoic','ics:paleozoic','ics:mesozoic','ics:cenozoic'].filter(on);
 const any=on('paleocoast')||on('paleoplates')||icsKeys.length;
 showPanel(!!any);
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
 const c=r.coordinates?.[0];return {ma,label:await label(ma),then:c?[+c[1].toFixed(2),+c[0].toFixed(2)]:null};
}
window.EarthHistory={sync,setTime,time:()=>ma,query,shown:k=>!!prims[k],intervals};
})();
