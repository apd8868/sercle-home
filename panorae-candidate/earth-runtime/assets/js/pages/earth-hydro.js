/* Rivers and lakes: Natural Earth 10m river centerlines and lakes / reservoirs (public domain, thinned to about 1 km,
   see assets/data/earth/rivers.json, lakes.json). Two independent layers: 'rivers' draws the river network on the
   ground, width by Natural Earth scale rank; 'lakes' fills lakes (blue), reservoirs (teal) and alkaline lakes (ochre)
   with an outline. Reference data: positions are cartographic generalisations, not surveyed shorelines. */
(function(){
'use strict';
const files={rivers:'assets/data/earth/rivers.json',lakes:'assets/data/earth/lakes.json'};
const data={},prims={},busy={};
const status=(k,m)=>window.EarthStatus?.set(k+'-status',m);
function load(k){return data[k]||(data[k]=fetch(files[k],{signal:AbortSignal.timeout(30000)}).then(r=>{if(!r.ok)throw new Error(k+' '+r.status);return r.json();}).catch(e=>{data[k]=null;throw e;}));}
const flat=pts=>pts.flat();
function riverPrim(C,j){
 const inst=[];
 const colour=C.ColorGeometryInstanceAttribute.fromColor(C.Color.fromCssColorString('#4aa3ff').withAlpha(.9));
 for(const [,rank,lakeLine,lines] of j.rivers){
  if(lakeLine)continue;
  const width=rank<=3?3:rank<=6?2:1.3;
  for(const l of lines)if(l.length>1)inst.push(new C.GeometryInstance({geometry:new C.GroundPolylineGeometry({positions:C.Cartesian3.fromDegreesArray(flat(l)),width}),attributes:{color:colour}}));
 }
 return new C.GroundPolylinePrimitive({geometryInstances:inst,appearance:new C.PolylineColorAppearance(),asynchronous:true});
}
function lakePrim(C,j){
 const inst=[],cols=['#3d8fe0','#2fb5a8','#c9a552'].map(c=>C.ColorGeometryInstanceAttribute.fromColor(C.Color.fromCssColorString(c).withAlpha(.55)));
 // Each lake is a list of polygons, each [outer ring, island holes...].
 for(const [,,,kind,polys] of j.lakes)for(const [outer,...holes] of polys){
  if(!outer||outer.length<4)continue;
  const hier=new C.PolygonHierarchy(C.Cartesian3.fromDegreesArray(flat(outer)),holes.map(h=>new C.PolygonHierarchy(C.Cartesian3.fromDegreesArray(flat(h)))));
  inst.push(new C.GeometryInstance({geometry:new C.PolygonGeometry({polygonHierarchy:hier,granularity:C.Math.toRadians(.5)}),attributes:{color:cols[kind]||cols[0]}}));
 }
 return new C.GroundPrimitive({geometryInstances:inst,appearance:new C.PerInstanceColorAppearance({flat:true,translucent:true}),asynchronous:true,classificationType:C.ClassificationType.TERRAIN});
}
async function one(C,viewer,k,want){
 if(!want){if(prims[k]){viewer.scene.groundPrimitives.remove(prims[k]);prims[k]=null;viewer.scene.requestRender();}status(k,'');return;}
 if(prims[k]||busy[k])return;
 busy[k]=true;
 try{
  const j=await load(k);
  if(prims[k]||!window.EarthLayerControl?.isOn(k))return;
  prims[k]=viewer.scene.groundPrimitives.add(k==='rivers'?riverPrim(C,j):lakePrim(C,j));
  const n=k==='rivers'?j.rivers.filter(r=>!r[2]).length:j.lakes.length;
  status(k,(k==='rivers'?'Rivers: ':'Lakes & reservoirs: ')+'Natural Earth 10m (public domain) · '+n+' features · generalised to about 1 km, reference data');
  viewer.scene.requestRender();
 }catch(e){window.EarthStatus?.fail(k+'-status',k==='rivers'?'Rivers':'Lakes & reservoirs','Natural Earth file ('+files[k].split('/').pop()+')',e);}
 finally{busy[k]=false;}
}
window.EarthHydro={sync(C,viewer,on){void one(C,viewer,'rivers',on('rivers'));void one(C,viewer,'lakes',on('lakes'));},shown:k=>!!prims[k]};
})();
