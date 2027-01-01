/* Glaciers and ice sheets: Natural Earth 10m glaciated areas and Antarctic ice shelves (public domain, derived from
   mapped glacier extents; bundled in assets/data/earth/glaciers.json, 0.01 deg). Drawn on the terrain: glaciated areas
   pale blue-white, ice shelves cyan outline. A click reports the glacier or ice shelf containing the point, if named.
   Coarser than the Randolph Glacier Inventory (RGI 7.0 downloads need an NSIDC Earthdata account, not used). */
(function(){
'use strict';
let dataP=null,prim=null,busy=false;
const load=()=>dataP||(dataP=fetch('assets/data/earth/glaciers.json',{signal:AbortSignal.timeout(60000)}).then(r=>{if(!r.ok)throw Error('glaciers '+r.status);return r.json();}).catch(e=>{dataP=null;throw e;}));
function build(C,j){
 const ice=C.Color.fromCssColorString('#eaf6ff').withAlpha(.75),shelf=C.Color.fromCssColorString('#9fe6ff').withAlpha(.6),inst=[];
 for(const [kind,name,outer,holes] of j.polys){
  try{inst.push(new C.GeometryInstance({geometry:new C.PolygonGeometry({polygonHierarchy:new C.PolygonHierarchy(C.Cartesian3.fromDegreesArray(outer),holes.map(h=>new C.PolygonHierarchy(C.Cartesian3.fromDegreesArray(h))))}),attributes:{color:C.ColorGeometryInstanceAttribute.fromColor(kind?shelf:ice)}}));}catch(_){}
 }
 return new C.GroundPrimitive({geometryInstances:inst,appearance:new C.PerInstanceColorAppearance({flat:true,translucent:true}),asynchronous:true,classificationType:C.ClassificationType.TERRAIN});
}
async function sync(C,viewer,want){
 const stat=m=>window.EarthStatus?.set('glaciers-status',m);
 if(!want){if(prim){viewer.scene.primitives.remove(prim);prim=null;viewer.scene.requestRender();}stat('');return;}
 if(prim||busy)return;busy=true;
 try{const j=await load();if(prim||!window.EarthLayerControl?.isOn('glaciers'))return;prim=viewer.scene.primitives.add(build(C,j));
  const shelves=j.polys.filter(p=>p[0]===1).length;
  stat('Glaciers and ice sheets: Natural Earth 10m glaciated areas ('+(j.polys.length-shelves)+' polygons) and Antarctic ice shelves ('+shelves+') · mapped extents, public domain · coarser than the Randolph Glacier Inventory; not a current-year survey');
  viewer.scene.requestRender();}
 catch(e){window.EarthStatus?.fail('glaciers-status','Glaciers','glaciers.json (Natural Earth)',e);}
 finally{busy=false;}
}
const inRing=(x,y,r)=>{let c=false;for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){const xi=r[i],yi=r[i+1],xj=r[j],yj=r[j+1];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;};
async function at(lat,lon){const j=await load();
 for(const [kind,name,outer,holes] of j.polys)if(inRing(lon,lat,outer)&&!holes.some(h=>inRing(lon,lat,h)))return {kind:kind?'ice shelf':'glaciated area',name:name||null};
 return null;}
window.EarthGlaciers={sync,at,shown:()=>!!prim};
})();
