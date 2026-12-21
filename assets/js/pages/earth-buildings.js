/* 3D buildings from OpenStreetMap footprints (OpenFreeMap vector tiles, z14),
   extruded by OSM/OpenMapTiles render heights on top of the open terrain. */
(function(){
'use strict';
const TILEJSON='https://tiles.openfreemap.org/planet',Z=14,MAX_TILES=24,MAX_HEIGHT=4500;
window.EarthBuildings=function(C,viewer,heightAt,isOn){
 let template=null,failed=false;
 const loaded=new Map();
 const tpl=()=>template||(template=fetch(TILEJSON,{credentials:'omit'}).then(r=>r.json()).then(j=>j.tiles[0]));
 const palette=['#b9b1a3','#a7aeb5','#c4baa8','#9fa4aa','#b3a89a','#c0c4c6'].map(c=>C.Color.fromCssColorString(c));
 function ring(coords){
  const flat=[];let px,py;
  for(const [x,y] of coords){if(x===px&&y===py)continue;flat.push(x,y);px=x;py=y;}
  if(flat.length>2&&flat[0]===flat.at(-2)&&flat[1]===flat.at(-1))flat.length-=2;
  return flat.length>=6?flat:null;
 }
 async function load(x,y,key){
  const entry={primitive:null};loaded.set(key,entry);
  try{
   const url=(await tpl()).replace('{z}',Z).replace('{x}',x).replace('{y}',y);
   const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)throw Error('tile '+r.status);
   const layer=new window.EarthMVT.VectorTile(new window.EarthMVT.Pbf(await r.arrayBuffer())).layers.building;
   if(!layer||loaded.get(key)!==entry)return;
   const instances=[];
   for(let i=0;i<layer.length;i++){
    const f=layer.feature(i),props=f.properties;if(props.hide_3d)continue;
    const g=f.toGeoJSON(x,y,Z).geometry,polys=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
    const top=Math.max(3,+props.render_height||+props.height||8),bottom=Math.max(0,+props.render_min_height||+props.min_height||0);
    if(bottom>=top)continue;
    for(const poly of polys){
     const outer=ring(poly[0]);if(!outer)continue;
     let lon=0,lat=0;for(let k=0;k<outer.length;k+=2){lon+=outer[k];lat+=outer[k+1];}
     const base=await heightAt(lat/(outer.length/2),lon/(outer.length/2),15);
     const holes=poly.slice(1).map(ring).filter(Boolean).map(h=>new C.PolygonHierarchy(C.Cartesian3.fromDegreesArray(h)));
     const color=props.colour?C.Color.fromCssColorString(props.colour):palette[(i*7+Math.round(top))%palette.length];
     instances.push(new C.GeometryInstance({geometry:new C.PolygonGeometry({polygonHierarchy:new C.PolygonHierarchy(C.Cartesian3.fromDegreesArray(outer),holes),height:base+bottom,extrudedHeight:base+top,vertexFormat:C.PerInstanceColorAppearance.VERTEX_FORMAT}),attributes:{color:C.ColorGeometryInstanceAttribute.fromColor(color)}}));
    }
   }
   if(!instances.length||loaded.get(key)!==entry)return;
   entry.primitive=viewer.scene.primitives.add(new C.Primitive({geometryInstances:instances,appearance:new C.PerInstanceColorAppearance({closed:true,translucent:false}),asynchronous:true,releaseGeometryInstances:true,allowPicking:false}));
   entry.primitive.show=isOn();
   viewer.scene.requestRender();
  }catch(e){if(loaded.get(key)===entry)entry.error=true;}
 }
 function evict(keep){
  for(const [key,entry] of loaded){
   if(loaded.size<=MAX_TILES)break;
   if(keep.has(key))continue;
   if(entry.primitive)viewer.scene.primitives.remove(entry.primitive);
   loaded.delete(key);
  }
 }
 function update(lat,lon,height){
  const want=!failed&&isOn()&&height<MAX_HEIGHT&&!!window.EarthMVT&&Math.abs(lat)<85;
  const keep=new Set();
  if(want){
   const n=2**Z,la=lat*Math.PI/180,x=Math.floor((lon+180)/360*n),y=Math.floor((1-Math.log(Math.tan(la)+1/Math.cos(la))/Math.PI)/2*n);
   for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
    const tx=(x+dx+n)%n,ty=y+dy;if(ty<0||ty>=n)continue;
    const key=tx+'/'+ty;keep.add(key);
    const entry=loaded.get(key);
    if(entry){loaded.delete(key);loaded.set(key,entry);}else void load(tx,ty,key);
   }
  }
  for(const [key,entry] of loaded)if(entry.primitive)entry.primitive.show=want&&keep.has(key);
  evict(keep);
 }
 function disable(){
  failed=true;
  for(const entry of loaded.values())if(entry.primitive)viewer.scene.primitives.remove(entry.primitive);
  loaded.clear();
 }
 return {update,disable,active:()=>[...loaded.values()].some(e=>e.primitive?.show)};
};
})();
