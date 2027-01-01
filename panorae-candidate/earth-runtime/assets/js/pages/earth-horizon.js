// Horizon in WGS84 scaled space. Test the ground footprint, even for
// symbols raised above the terrain. The eye is finite, not at infinity.
(function(){
'use strict';
const contexts=new WeakMap();
const LABEL_MARGIN=.04;
function surfaceNormal(ellipsoid,p){
 const inv=ellipsoid.oneOverRadii;
 const x=p.x*inv.x,y=p.y*inv.y,z=p.z*inv.z;
 const length=Math.hypot(x,y,z);
 return {x:x/length,y:y/length,z:z/length};
}
function context(viewer){
 if(contexts.has(viewer))return contexts.get(viewer);
 const scene=viewer.scene,ellipsoid=scene.globe.ellipsoid,inv=ellipsoid.oneOverRadii;
 const batches=new Map(),pins=new Map(),labels=new Map();
 let lastX,lastY,lastZ,dirty=false;
 function update(){
  const p=scene.camera.positionWC;
  if(!dirty&&lastX===p.x&&lastY===p.y&&lastZ===p.z)return;
  dirty=false;lastX=p.x;lastY=p.y;lastZ=p.z;
  const x=p.x*inv.x,y=p.y*inv.y,z=p.z*inv.z;
  // Below sea level, allow a short local view. Never invert the horizon.
  const threshold=Math.min(1,Math.hypot(x,y,z)-1e-7);
  function apply(obj,n){
   const show=x*n.x+y*n.y+z*n.z>threshold;
   if(obj.show!==show)obj.show=show;
  }
  for(const [collection,items] of batches){
   if(collection.isDestroyed()){batches.delete(collection);continue}
   for(let i=0;i<items.length;i++)apply(items[i].point,items[i].normal);
  }
  for(const [entity,n] of pins)apply(entity,n);
  // Labels: the layer keeps entity.show; the horizon drives label.show only.
  // A small margin hides text whose anchor is at the limb, so half-drawn names
  // never hang over the edge of the globe.
  const labelThreshold=Math.min(1,threshold+LABEL_MARGIN*(1-threshold));
  for(const [entity,rec] of labels){
   const show=x*rec.n.x+y*rec.n.y+z*rec.n.z>labelThreshold;
   if(rec.show!==show){rec.show=show;entity.label.show=show;}
  }
 }
 scene.preUpdate.addEventListener(update);
 viewer.entities.collectionChanged.addEventListener((_,added,removed)=>{
  for(const entity of removed){pins.delete(entity);labels.delete(entity);}
 });
 scene.primitives.primitiveRemoved.addEventListener(collection=>batches.delete(collection));
 const value={
  point(collection,options){
   const point=collection.add({...options,disableDepthTestDistance:0,show:false});
   if(!batches.has(collection))batches.set(collection,[]);
   batches.get(collection).push({point,normal:surfaceNormal(ellipsoid,options.position)});
   dirty=true;return point;
  },
  pin(options){
   const entity=viewer.entities.add({...options,show:false});
   pins.set(entity,surfaceNormal(ellipsoid,options.position));dirty=true;
   return entity;
  },
  label(entity){
   const at=entity.position&&entity.position.getValue(viewer.clock.currentTime);
   if(!at||!entity.label)return entity;
   entity.label.show=false;
   labels.set(entity,{n:surfaceNormal(ellipsoid,at),show:false});dirty=true;
   return entity;
  },
  refresh(){dirty=true;}
 };
 contexts.set(viewer,value);
 return value;
}
window.EarthHorizon=context;
})();
