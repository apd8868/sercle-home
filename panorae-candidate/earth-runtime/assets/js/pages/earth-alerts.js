/* Official alerts. 'nwsalerts': US National Weather Service active alerts (api.weather.gov, CAP, open, CORS *, US public
   domain); alerts issued with a polygon are drawn coloured by CAP severity; zone-based alerts (no polygon in the feed)
   are counted but not drawn. 'gdacs': Global Disaster Alert and Coordination System current events (gdacs.org
   EVENTS4APP, EC JRC / UN OCHA, free reuse with attribution) as points coloured by GDACS alert level. A click reports
   the NWS alerts covering the point and the nearest GDACS event within 300 km. Refreshed every 5 minutes while on. */
(function(){
'use strict';
const NWS='https://api.weather.gov/alerts/active?status=actual&message_type=alert,update';
const GD='https://www.gdacs.org/gdacsapi/api/events/geteventlist/EVENTS4APP';
const opt=()=>({credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(30000)});
const SEV={Extreme:'#d11aff',Severe:'#ff3b3b',Moderate:'#ff9d2e',Minor:'#ffd84a',Unknown:'#bbbbbb'};
const LVL={Red:'#ff2e2e',Orange:'#ff9d2e',Green:'#48d66b'};
const GTYPE={EQ:'earthquake',TC:'tropical cyclone',FL:'flood',VO:'volcano',DR:'drought',WF:'wildfire',TS:'tsunami'};
const hm=t=>new Date(t).toISOString().slice(0,16).replace('T',' ')+' UTC';
const st={nwsalerts:{},gdacs:{}};
async function fetchNws(){const j=await fetch(NWS,{...opt(),headers:{Accept:'application/geo+json'}}).then(r=>r.ok?r.json():Promise.reject(Error('HTTP '+r.status)));return {features:j.features,at:new Date(),updated:j.updated};}
async function fetchGd(){const j=await fetch(GD,opt()).then(r=>r.ok?r.json():Promise.reject(Error('HTTP '+r.status)));return {features:j.features,at:new Date()};}
function drawNws(C,d){
 const col=new C.PrimitiveCollection();let n=0;
 for(const f of d.features){const g=f.geometry;if(!g)continue;const polys=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
  const c=C.Color.fromCssColorString(SEV[f.properties.severity]||SEV.Unknown);
  for(const p of polys){const ring=p[0];if(!ring||ring.length<4)continue;n++;
   col.add(new C.GroundPrimitive({geometryInstances:new C.GeometryInstance({geometry:new C.PolygonGeometry({polygonHierarchy:new C.PolygonHierarchy(C.Cartesian3.fromDegreesArray(ring.flat()))}),attributes:{color:C.ColorGeometryInstanceAttribute.fromColor(c.withAlpha(.35))}}),asynchronous:true}));
   col.add(new C.GroundPolylinePrimitive({geometryInstances:new C.GeometryInstance({geometry:new C.GroundPolylineGeometry({positions:C.Cartesian3.fromDegreesArray(ring.flat()),width:2}),attributes:{color:C.ColorGeometryInstanceAttribute.fromColor(c)}}),appearance:new C.PolylineColorAppearance(),asynchronous:true}));}}
 return {col,drawn:n};
}
function drawGd(C,d){
 const pc=new C.PointPrimitiveCollection();
 for(const f of d.features){const [lo,la]=f.geometry.coordinates,p=f.properties;pc.add({position:C.Cartesian3.fromDegrees(lo,la,2000),pixelSize:p.alertlevel==='Red'?15:p.alertlevel==='Orange'?12:8,color:C.Color.fromCssColorString(LVL[p.alertlevel]||'#bbb'),outlineColor:C.Color.BLACK,outlineWidth:1});}
 return {col:pc};
}
function text(k,d,r){
 if(k==='nwsalerts'){const c={};for(const f of d.features)c[f.properties.severity]=(c[f.properties.severity]||0)+1;
  return 'US weather alerts (NWS, api.weather.gov): '+d.features.length+' active · '+['Extreme','Severe','Moderate','Minor'].map(s=>(c[s]||0)+' '+s.toLowerCase()).join(', ')+' · '+r.drawn+' polygons drawn, '+d.features.filter(f=>!f.geometry).length+' zone-based alerts listed only · United States only · checked '+hm(d.at);}
 const c={};for(const f of d.features)c[f.properties.alertlevel]=(c[f.properties.alertlevel]||0)+1;
 return 'GDACS current events (EC JRC / UN OCHA): '+d.features.length+' · '+['Red','Orange','Green'].map(l=>(c[l]||0)+' '+l.toLowerCase()).join(', ')+' alert · earthquakes, cyclones, floods, volcanoes, droughts, wildfires · checked '+hm(d.at);
}
async function one(C,viewer,k,want){
 const s=st[k],stat=m=>window.EarthStatus?.set(k+'-status',m);
 const drop=()=>{if(s.col){viewer.scene.primitives.remove(s.col);s.col=null;viewer.scene.requestRender();}};
 if(!want){drop();clearInterval(s.timer);s.timer=null;s.data=null;stat('');return;}
 if(s.busy||(s.col&&Date.now()-s.data.at<300000))return;s.busy=true;
 try{const d=k==='nwsalerts'?await fetchNws():await fetchGd();if(!window.EarthLayerControl?.isOn(k))return;
  const r=k==='nwsalerts'?drawNws(C,d):drawGd(C,d);drop();s.col=viewer.scene.primitives.add(r.col);s.data=d;stat(text(k,d,r));viewer.scene.requestRender();
  if(!s.timer)s.timer=setInterval(()=>void one(C,viewer,k,window.EarthLayerControl?.isOn(k)),300000);
 }catch(e){window.EarthStatus?.fail(k+'-status',k==='nwsalerts'?'US weather alerts':'GDACS alerts',k==='nwsalerts'?'NWS api.weather.gov':'GDACS',e);}
 finally{s.busy=false;}
}
const inRing=(x,y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [xi,yi]=r[i],[xj,yj]=r[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;};
const km=(a,b,c,d)=>{const r=Math.PI/180,x=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 12742*Math.asin(Math.sqrt(x));};
function query(lat,lon){
 const out={};
 const n=st.nwsalerts.data;if(n)out.nws=n.features.filter(f=>{const g=f.geometry;if(!g)return false;const P=g.type==='Polygon'?[g.coordinates]:g.coordinates;return P.some(p=>inRing(lon,lat,p[0]));}).map(f=>({event:f.properties.event,severity:f.properties.severity,expires:f.properties.expires,sender:f.properties.senderName}));
 const g=st.gdacs.data;if(g){let best=null,bd=300;for(const f of g.features){const [lo,la]=f.geometry.coordinates,d=km(lat,lon,la,lo);if(d<bd){bd=d;best=f;}}
  if(best){const p=best.properties;out.gdacs={name:p.name,type:GTYPE[p.eventtype]||p.eventtype,level:p.alertlevel,severity:p.severitydata?.severitytext||'',from:p.fromdate,id:p.eventid,km:bd};}}
 return out;
}
window.EarthAlerts={sync(C,viewer,on){void one(C,viewer,'nwsalerts',on('nwsalerts'));void one(C,viewer,'gdacs',on('gdacs'));},query,shown:k=>!!st[k].col};
})();
