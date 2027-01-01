/* Building volumes from OpenStreetMap footprints (OpenFreeMap z14 tiles),
   extruded by the OSM/OpenMapTiles render heights on the open terrain.
   These are schematic blocks: real outlines and mapped heights, no invented
   façades or roof shapes. Walls and roofs use separate neutral tones. */
(function(){
'use strict';
const Z=14,MAX_ALT=4500,IDLE_MS=180000;
window.EarthBuildings=function(C,viewer,heightAt,isOn){
 const VT=window.EarthVectorTiles,loaded=new Map(),coarse=matchMedia('(pointer:coarse)').matches,MAX_TILES=coarse?12:24;
 let failed=false;
 const walls=['#b5aea2','#a4abb2','#bdb3a2','#9da2a8','#aea396','#b9bcbd'].map(c=>C.Color.fromCssColorString(c));
 const roof=C.Color.fromCssColorString('#d9d6cf');
 // OSM colour tags vary (names, bad values, near-black): blend valid ones toward the
 // neutral palette so they hint at the material without overpowering the scene.
 function tone(tag,neutral){
  const c=tag&&C.Color.fromCssColorString(String(tag));
  return c?C.Color.lerp(neutral,c,.45,new C.Color()):neutral;
 }
 function ring(coords){
  const flat=[];let px,py;
  for(const [x,y] of coords){if(x===px&&y===py)continue;flat.push(x,y);px=x;py=y;}
  if(flat.length>2&&flat[0]===flat.at(-2)&&flat[1]===flat.at(-1))flat.length-=2;
  return flat.length>=6?flat:null;
 }
 async function load(x,y,key){
  const entry={primitive:null};loaded.set(key,entry);
  try{
   const tile=await VT.get(Z,x,y),layer=tile?.layers.building;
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
     const hierarchy=new C.PolygonHierarchy(C.Cartesian3.fromDegreesArray(outer),holes);
     const wall=tone(props.colour,walls[(i*7+Math.round(top))%walls.length]);
     const vf=C.PerInstanceColorAppearance.VERTEX_FORMAT;
     instances.push(new C.GeometryInstance({geometry:new C.PolygonGeometry({polygonHierarchy:hierarchy,height:base+bottom,extrudedHeight:base+top,closeTop:false,closeBottom:false,vertexFormat:vf}),attributes:{color:C.ColorGeometryInstanceAttribute.fromColor(wall)}}));
     instances.push(new C.GeometryInstance({geometry:new C.PolygonGeometry({polygonHierarchy:hierarchy,height:base+top,vertexFormat:vf}),attributes:{color:C.ColorGeometryInstanceAttribute.fromColor(C.Color.lerp(roof,wall,.25,new C.Color()))}}));
    }
   }
   if(!instances.length||loaded.get(key)!==entry)return;
   entry.primitive=viewer.scene.primitives.add(new C.Primitive({geometryInstances:instances,appearance:new C.PerInstanceColorAppearance({translucent:false,closed:false}),asynchronous:true,releaseGeometryInstances:true,allowPicking:false}));
   entry.primitive.show=isOn();
   viewer.scene.requestRender();
  }catch(e){if(loaded.get(key)===entry){entry.error=true;window.EarthStatus?.fail('buildings-status','3D buildings (tile '+key+')','OpenFreeMap vector tiles',e,'that tile has no buildings drawn');}}
 }
 let idleSince=0,idleTimer=0;
 function release(){
  if(!idleSince||!loaded.size||Date.now()-idleSince<=IDLE_MS)return;
  for(const entry of loaded.values())if(entry.primitive)viewer.scene.primitives.remove(entry.primitive);
  loaded.clear();viewer.scene.requestRender();
 }
 function update(lat,lon,alt){
  const want=!failed&&isOn()&&alt<MAX_ALT&&!!window.EarthMVT&&Math.abs(lat)<85;
  // Nothing drawn for 3 minutes (globe view, or the layer off): free every cached tile. Their GPU
  // buffers stay allocated while hidden (about 200 MB after a few city visits); tiles load again
  // on the next street-level visit. The scene renders on demand, so a still globe calls update()
  // no more: a timer makes the release happen without a new frame.
  if(want){idleSince=0;clearTimeout(idleTimer);}
  else if(!idleSince){idleSince=Date.now();clearTimeout(idleTimer);idleTimer=setTimeout(release,IDLE_MS+1000);}
  release();
  const keep=new Set();
  if(want)for(const [x,y] of VT.around(lat,lon,Z,1)){
   const key=x+'/'+y;keep.add(key);
   const entry=loaded.get(key);
   if(entry){loaded.delete(key);loaded.set(key,entry);}else void load(x,y,key);
  }
  for(const [key,entry] of loaded)if(entry.primitive)entry.primitive.show=want&&keep.has(key);
  for(const [key,entry] of [...loaded]){
   if(loaded.size<=MAX_TILES)break;
   if(keep.has(key))continue;
   if(entry.primitive)viewer.scene.primitives.remove(entry.primitive);
   loaded.delete(key);
  }
 }
 function disable(){
  failed=true;
  for(const entry of loaded.values())if(entry.primitive)viewer.scene.primitives.remove(entry.primitive);
  loaded.clear();
 }
 return {update,disable,active:()=>[...loaded.values()].some(e=>e.primitive?.show)};
};
})();
