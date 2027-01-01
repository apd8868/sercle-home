/* Roads and street names drawn inside the globe and clamped to the terrain,
   from OpenStreetMap data (OpenMapTiles transportation layers). Because they
   are draped on the same terrain as the imagery they stay registered on hills
   and in tilted views. */
(function(){
'use strict';
const STYLE={motorway:[11,'#ffc76b',.62],trunk:[10,'#ffd88f',.6],primary:[12,'#fff1c9',.75],secondary:[10,'#fff6dc',.7],tertiary:[8,'#ffffff',.62],minor:[6,'#ffffff',.5],service:[4,'#ffffff',.4],track:[3,'#f2eee6',.35],path:[2,'#f2eee6',.35]};
// Visible classes and width scale per tile zoom.
const LEVELS={12:{classes:['motorway','trunk','primary','secondary'],scale:3.2},13:{classes:['motorway','trunk','primary','secondary','tertiary'],scale:1.7},14:{classes:Object.keys(STYLE),scale:1}};
const RANK=Object.fromEntries(Object.keys(STYLE).map((k,i)=>[k,i]));
window.EarthRoads=function(C,viewer,isOn){
 const VT=window.EarthVectorTiles,loaded=new Map(),labelsFor=new Map();
 const colors=Object.fromEntries(Object.entries(STYLE).map(([k,[,c,a]])=>[k,C.Color.fromCssColorString(c).withAlpha(a)]));
 let want=new Set(),idleSince=0,idleTimer=0;
 const IDLE_MS=180000;
 function release(){
  if(!idleSince||!loaded.size||Date.now()-idleSince<=IDLE_MS)return;
  for(const key of [...loaded.keys()])drop(key);
  viewer.scene.requestRender();
 }
 const nameKeys=()=>{const l=window.EarthLocale?.language()||'en';return ({'zh-CN':['name:zh-Hans','name:zh','name_zh'],'zh-TW':['name:zh-Hant','name:zh','name_zh'],ja:['name:ja'],ko:['name:ko'],es:['name:es'],fr:['name:fr'],en:['name:en','name_en']}[l]||[]).concat(['name','name_en']);};
 const pick=p=>{for(const k of nameKeys())if(p[k])return String(p[k]);return '';};
 async function load(z,x,y,key){
  const entry={primitive:null,labels:null};loaded.set(key,entry);
  const tile=await VT.get(z,x,y);
  if(!tile||loaded.get(key)!==entry)return;
  const {classes,scale}=LEVELS[z],layer=tile.layers.transportation,instances=[];
  if(layer)for(let i=0;i<layer.length;i++){
   const f=layer.feature(i),cls=f.properties.class,brunnel=f.properties.brunnel;
   if(!classes.includes(cls)||brunnel==='tunnel')continue;
   const g=f.toGeoJSON(x,y,z).geometry,lines=g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[];
   for(const line of lines){
    if(line.length<2)continue;
    instances.push(new C.GeometryInstance({geometry:new C.GroundPolylineGeometry({positions:C.Cartesian3.fromDegreesArray(line.flat()),width:STYLE[cls][0]*scale}),attributes:{color:C.ColorGeometryInstanceAttribute.fromColor(colors[cls])}}));
   }
  }
  if(instances.length){
   entry.primitive=viewer.scene.groundPrimitives.add(new C.GroundPolylinePrimitive({geometryInstances:instances,appearance:new C.PolylineColorAppearance(),asynchronous:true,allowPicking:false,releaseGeometryInstances:true}));
  }
  // Street names at z14: one label per name, at the middle of its longest segment.
  const names=z===14&&tile.layers.transportation_name;
  if(names){
   const best=new Map();
   for(let i=0;i<names.length;i++){
    const f=names.feature(i),p=f.properties;if(!p.name||!(p.class in RANK))continue;
    const g=f.toGeoJSON(x,y,z).geometry,lines=g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[];
    for(const line of lines){
     let len=0;for(let k=1;k<line.length;k++)len+=Math.hypot(line[k][0]-line[k-1][0],line[k][1]-line[k-1][1]);
     const prev=best.get(p.name);
     if(!prev||len>prev.len)best.set(p.name,{len,props:p,at:line[Math.floor(line.length/2)],rank:RANK[p.class]});
    }
   }
   const chosen=[...best.values()].sort((a,b)=>a.rank-b.rank||b.len-a.len).slice(0,36);
   if(chosen.length){
    entry.labels=viewer.scene.primitives.add(new C.LabelCollection({scene:viewer.scene}));
    for(const c of chosen){
     const label=entry.labels.add({position:C.Cartesian3.fromDegrees(c.at[0],c.at[1]),text:pick(c.props),font:'600 13px system-ui,sans-serif',fillColor:C.Color.WHITE,outlineColor:C.Color.fromCssColorString('#0b1218'),outlineWidth:3,style:C.LabelStyle.FILL_AND_OUTLINE,heightReference:C.HeightReference.CLAMP_TO_GROUND,verticalOrigin:C.VerticalOrigin.BOTTOM,pixelOffset:new C.Cartesian2(0,-4),distanceDisplayCondition:new C.DistanceDisplayCondition(0,c.rank<=2?4200:2600),disableDepthTestDistance:1500});
     labelsFor.set(label,c.props);
    }
   }
  }
  show();viewer.scene.requestRender();
 }
 function show(){
  const on=isOn();
  for(const [key,e] of loaded){const v=on&&want.has(key);if(e.primitive)e.primitive.show=v;if(e.labels)e.labels.show=v;}
 }
 function drop(key){
  const e=loaded.get(key);if(!e)return;
  if(e.primitive)viewer.scene.groundPrimitives.remove(e.primitive);
  if(e.labels){for(let i=0;i<e.labels.length;i++)labelsFor.delete(e.labels.get(i));viewer.scene.primitives.remove(e.labels);}
  loaded.delete(key);
 }
 function update(lat,lon,alt){
  const z=alt>26000||Math.abs(lat)>84?0:alt>8500?12:alt>2600?13:14;
  want=new Set();
  if(z&&isOn()&&window.EarthMVT){
   for(const [x,y] of VT.around(lat,lon,z,z===14?1:1)){const key=z+'/'+x+'/'+y;want.add(key);if(!loaded.has(key))void load(z,x,y,key);}
  }
  show();
  // Nothing drawn for 3 minutes (zoomed out past street level, or the layer off): free every
  // cached tile, as for buildings; they load again when the view returns to street level. A timer
  // does it on a still globe, where the on-demand renderer calls update() no more.
  if(want.size&&isOn()){idleSince=0;clearTimeout(idleTimer);}
  else if(!idleSince){idleSince=Date.now();clearTimeout(idleTimer);idleTimer=setTimeout(release,IDLE_MS+1000);}
  release();
  // Keep the wanted tiles and a few recent ones; free the rest.
  const max=matchMedia('(pointer:coarse)').matches?12:24;
  for(const key of [...loaded.keys()]){if(loaded.size<=max)break;if(!want.has(key))drop(key);}
 }
 function relabel(){for(const [label,props] of labelsFor)label.text=pick(props);viewer.scene.requestRender();}
 document.addEventListener('earth-language-change',relabel);
 return {update,show,active:()=>[...loaded.values()].some(e=>e.primitive?.show)};
};
})();
