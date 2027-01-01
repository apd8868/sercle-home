/* Global-events filters as globe layers.
   'confirmed': USGS M4.5+ earthquakes of the past 7 days whose catalogue status is "reviewed" (a seismologist checked
     the solution) plus NASA EONET events closed in the past 30 days (the event has ended and is in the record).
   'archive': USGS FDSN event query for a chosen date range and minimum magnitude (default: past 365 days, M6+), up to
     2000 events, plus EONET events closed in that range; set in the small panel over the globe.
   'outlook': NOAA Storm Prediction Center convective outlooks (categorical, day 1, 2 or 3) from the NOAA
     mapservices ArcGIS service; United States only. A click reports the outlook category covering the point. */
(function(){
'use strict';
const USGS='https://earthquake.usgs.gov/',EONET='https://eonet.gsfc.nasa.gov/api/v3/events';
const SPC='https://mapservices.weather.noaa.gov/vector/rest/services/outlooks/SPC_wx_outlks/MapServer/';
const SPC_LAYER={1:1,2:9,3:17};
const opt=()=>({credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(40000)});
const get=(u,ms)=>fetch(u,{...opt(),...(ms?{signal:AbortSignal.timeout(ms)}:{})}).then(r=>r.ok?r.json():Promise.reject(Error('HTTP '+r.status)));
const day=d=>d.toISOString().slice(0,10);
const hm=t=>new Date(t).toISOString().slice(0,16).replace('T',' ')+' UTC';
const st={confirmed:{},archive:{},outlook:{}};
const cfg={from:day(new Date(Date.now()-365*864e5)),to:day(new Date()),minmag:6,spcDay:1};
const EONET_COL={severeStorms:'#42dafa',volcanoes:'#ff4d6d',wildfires:'#ff8a3d',floods:'#4f8cff',landslides:'#b98cff',seaLakeIce:'#e0f4ff',drought:'#d8b35a',dustHaze:'#c9a66b',earthquakes:'#ffb656',manmade:'#bbbbbb',snow:'#ffffff',tempExtremes:'#ff5a4f',waterColor:'#4fd1c5'};
const eonetPoints=j=>j.events.flatMap(e=>{const g=e.geometry[e.geometry.length-1];if(!g)return[];const c=g.type==='Point'?g.coordinates:g.coordinates?.[0]?.[0];if(!c||!Number.isFinite(c[0]))return[];return [{lon:c[0],lat:c[1],title:e.title,cat:e.categories[0]?.id,closed:e.closed,date:g.date,src:'NASA EONET'}];});
async function loadConfirmed(){
 const [q,e]=await Promise.all([get(USGS+'earthquakes/feed/v1.0/summary/4.5_week.geojson'),get(EONET+'?status=closed&days=30')]);
 const quakes=q.features.filter(f=>f.properties.status==='reviewed').map(f=>({lon:f.geometry.coordinates[0],lat:f.geometry.coordinates[1],depth:f.geometry.coordinates[2],mag:f.properties.mag,title:f.properties.title,time:f.properties.time,src:'USGS (reviewed)'}));
 return {quakes,events:eonetPoints(e),all:q.features.length,at:new Date()};
}
async function loadArchive(){
 const u=USGS+'fdsnws/event/1/query?format=geojson&orderby=time&limit=2000&starttime='+cfg.from+'&endtime='+cfg.to+'T23:59:59&minmagnitude='+cfg.minmag;
 const [q,e]=await Promise.all([get(u),get(EONET+'?status=closed&limit=500&start='+cfg.from+'&end='+cfg.to,20000).catch(()=>({events:[],failed:true}))]);
 const quakes=q.features.map(f=>({lon:f.geometry.coordinates[0],lat:f.geometry.coordinates[1],depth:f.geometry.coordinates[2],mag:f.properties.mag,title:f.properties.title,time:f.properties.time,src:'USGS ComCat ('+f.properties.status+')'}));
 return {quakes,events:eonetPoints(e),eonetFailed:!!e.failed,capped:q.features.length>=2000,at:new Date()};
}
async function loadOutlook(){
 const j=await get(SPC+SPC_LAYER[cfg.spcDay]+'/query?where=1%3D1&outFields=label,label2,valid,expire,issue,fill,stroke,dn&orderByFields=dn&f=geojson');
 return {features:j.features.filter(f=>f.geometry),day:cfg.spcDay,at:new Date()};
}
const ts=s=>s?s.slice(0,4)+'-'+s.slice(4,6)+'-'+s.slice(6,8)+' '+s.slice(8,10)+':'+s.slice(10,12)+' UTC':'?';
function drawPoints(C,d){
 const pc=new C.PointPrimitiveCollection();
 for(const q of d.quakes)pc.add({position:C.Cartesian3.fromDegrees(q.lon,q.lat,3000),pixelSize:Math.max(5,(q.mag-3)*3.2),color:C.Color.fromCssColorString('#ffb656').withAlpha(.9),outlineColor:C.Color.BLACK,outlineWidth:1});
 for(const e of d.events)pc.add({position:C.Cartesian3.fromDegrees(e.lon,e.lat,3000),pixelSize:8,color:C.Color.fromCssColorString(EONET_COL[e.cat]||'#ccc').withAlpha(.9),outlineColor:C.Color.BLACK,outlineWidth:1});
 return pc;
}
function drawOutlook(C,d){
 const col=new C.PrimitiveCollection();
 for(const f of d.features){const g=f.geometry,P=g.type==='Polygon'?[g.coordinates]:g.coordinates,p=f.properties;
  for(const poly of P){const outer=poly[0];if(!outer||outer.length<4)continue;
   col.add(new C.GroundPrimitive({geometryInstances:new C.GeometryInstance({geometry:new C.PolygonGeometry({polygonHierarchy:new C.PolygonHierarchy(C.Cartesian3.fromDegreesArray(outer.flat()),poly.slice(1).map(h=>new C.PolygonHierarchy(C.Cartesian3.fromDegreesArray(h.flat()))))}),attributes:{color:C.ColorGeometryInstanceAttribute.fromColor(C.Color.fromCssColorString(p.fill||'#888').withAlpha(.45))}}),asynchronous:true}));
   col.add(new C.GroundPolylinePrimitive({geometryInstances:new C.GeometryInstance({geometry:new C.GroundPolylineGeometry({positions:C.Cartesian3.fromDegreesArray(outer.flat()),width:2}),attributes:{color:C.ColorGeometryInstanceAttribute.fromColor(C.Color.fromCssColorString(p.stroke||'#444'))}}),appearance:new C.PolylineColorAppearance(),asynchronous:true}));}}
 return col;
}
function text(k,d){
 if(k==='confirmed')return 'Confirmed reports: '+d.quakes.length+' of '+d.all+' USGS M4.5+ earthquakes in the past 7 days are reviewed · '+d.events.length+' NASA EONET events closed in the past 30 days · checked '+hm(d.at);
 if(k==='archive')return 'Archived events '+cfg.from+' to '+cfg.to+': '+d.quakes.length+' USGS earthquakes M'+cfg.minmag+'+'+(d.capped?' (first 2000 only)':'')+' · '+(d.eonetFailed?'NASA EONET unavailable for this range':d.events.length+' NASA EONET events closed in the range (up to 500)')+' · USGS ComCat / EONET · checked '+hm(d.at);
 if(!d.features.length)return 'SPC day '+d.day+' convective outlook: no categorical risk areas issued · United States only · checked '+hm(d.at);
 const p=d.features[0].properties;
 return 'SPC day '+d.day+' convective outlook issued '+ts(p.issue)+', valid '+ts(p.valid)+' to '+ts(p.expire)+': '+d.features.map(f=>f.properties.label2||f.properties.label).join(', ')+' · NOAA Storm Prediction Center · United States only · official forecast';
}
const LOAD={confirmed:loadConfirmed,archive:loadArchive,outlook:loadOutlook};
async function one(C,viewer,k,want,force){
 const s=st[k],stat=m=>window.EarthStatus?.set(k+'-status',m);
 const drop=()=>{if(s.col){viewer.scene.primitives.remove(s.col);s.col=null;viewer.scene.requestRender();}};
 if(!want){drop();s.data=null;stat('');panel(k,false);return;}
 panel(k,true);
 if(s.busy){if(force)s.again=true;return;}
 if(!force&&s.col&&Date.now()-s.data.at<600000)return;s.busy=true;
 try{const d=await LOAD[k]();if(!window.EarthLayerControl?.isOn(k))return;
  drop();s.col=viewer.scene.primitives.add(k==='outlook'?drawOutlook(C,d):drawPoints(C,d));s.data=d;stat(text(k,d));viewer.scene.requestRender();}
 catch(e){window.EarthStatus?.fail(k+'-status',{confirmed:'Confirmed reports',archive:'Archived events',outlook:'SPC convective outlook'}[k],{confirmed:'USGS + NASA EONET',archive:'USGS FDSN + NASA EONET',outlook:'NOAA mapservices (SPC)'}[k],e);}
 finally{s.busy=false;if(s.again){s.again=false;return one(C,viewer,k,window.EarthLayerControl?.isOn(k),true);}}
}
// Small control panels (archive range, outlook day) over the globe.
let ctx=null;const panels={};
function panel(k,show){
 if(k==='confirmed')return;
 if(!show){panels[k]?.remove();panels[k]=null;return;}
 if(panels[k])return;
 const p=document.createElement('section');p.className='ev-panel ev-panel-'+k;
 const h=document.createElement('strong');h.textContent=k==='archive'?'Archived events':'SPC convective outlook';p.appendChild(h);
 const row=document.createElement('div');row.className='ev-row';p.appendChild(row);
 const input=(label,type,val,attrs={})=>{const l=document.createElement('label');l.textContent=label+' ';const i=document.createElement('input');i.type=type;i.value=val;for(const a in attrs)i.setAttribute(a,attrs[a]);l.appendChild(i);row.appendChild(l);return i;};
 if(k==='archive'){
  const f=input('From','date',cfg.from,{min:'1900-01-01',max:day(new Date())}),t=input('To','date',cfg.to,{min:'1900-01-01',max:day(new Date())}),m=input('Min M','number',cfg.minmag,{min:'2.5',max:'9.5',step:'0.5'});
  const b=document.createElement('button');b.type='button';b.textContent='Apply';row.appendChild(b);
  const msg=document.createElement('small');p.appendChild(msg);
  b.onclick=()=>{const from=f.value,to=t.value,mm=Number(m.value);
   if(!from||!to||from>to){msg.textContent='Choose a start date before the end date.';return;}
   if(!(mm>=2.5&&mm<=9.5)){msg.textContent='Minimum magnitude must be 2.5 to 9.5.';return;}
   Object.assign(cfg,{from,to,minmag:mm});msg.textContent='';if(ctx)void one(ctx.C,ctx.viewer,'archive',true,true);};
 }else{
  const l=document.createElement('label');l.textContent='Day ';const s=document.createElement('select');for(const d of [1,2,3]){const o=document.createElement('option');o.value=d;o.textContent='Day '+d;if(d===cfg.spcDay)o.selected=true;s.appendChild(o);}
  s.onchange=()=>{cfg.spcDay=Number(s.value);if(ctx)void one(ctx.C,ctx.viewer,'outlook',true,true);};l.appendChild(s);row.appendChild(l);
 }
 document.body.appendChild(p);panels[k]=p;
}
const inRing=(x,y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [xi,yi]=r[i],[xj,yj]=r[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;};
function outlookAt(lat,lon){const d=st.outlook.data;if(!d)return null;let best=null;
 for(const f of d.features){const g=f.geometry,P=g.type==='Polygon'?[g.coordinates]:g.coordinates;if(P.some(p=>inRing(lon,lat,p[0])&&!p.slice(1).some(h=>inRing(lon,lat,h))))if(!best||f.properties.dn>best.properties.dn)best=f;}
 return {day:d.day,category:best?best.properties.label2||best.properties.label:null,valid:best?ts(best.properties.valid)+' to '+ts(best.properties.expire):null};}
window.EarthEventFilters={sync(C,viewer,on){ctx={C,viewer};for(const k of ['confirmed','archive','outlook'])void one(C,viewer,k,on(k));},
 config:cfg,setArchive(o){Object.assign(cfg,o);if(ctx)return one(ctx.C,ctx.viewer,'archive',true,true);},outlookAt,
 shown:k=>!!st[k].col,data:k=>st[k].data&&{quakes:st[k].data.quakes?.length,events:st[k].data.events?.length,features:st[k].data.features?.length}};
})();
