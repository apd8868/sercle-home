/* Species observations from GBIF occurrence search (api.gbif.org, CORS *), restricted to records licensed CC0 1.0 or
   CC BY 4.0: records under CC BY-NC are excluded (commercial use required). GBIF's density map tiles cannot filter
   by licence, so they are not used. Draws up to 300 recent georeferenced records inside the current view (reloaded
   when the camera stops moving) coloured by kingdom; a click lists the species most recorded within 10 km.
   Observation records as published by each dataset; not a complete census. Cite GBIF.org and the datasets. */
(function(){
'use strict';
const API='https://api.gbif.org/v1/';
const LIC='&license=CC0_1_0&license=CC_BY_4_0';
let pts=null,busy=false,again=false,hooked=false,last=null;
const COL={Animalia:'#ff9f43',Plantae:'#4cd964',Fungi:'#c39bff',Chromista:'#5ac8fa',Bacteria:'#ff6b6b'};
const get=u=>fetch(u,{signal:AbortSignal.timeout(20000)}).then(r=>{if(!r.ok)throw Error('GBIF '+r.status);return r.json();});
function box(C,viewer){
 const r=viewer.camera.computeViewRectangle(viewer.scene.globe.ellipsoid);if(!r)return null;
 const d=C.Math.toDegrees;let w=d(r.west),e=d(r.east),s=d(r.south),n=d(r.north);
 if(e<w)e+=360;if(e-w>60||n-s>40){const cx=(w+e)/2,cy=(s+n)/2;w=cx-30;e=cx+30;s=Math.max(-90,cy-20);n=Math.min(90,cy+20);}
 const f=x=>((x+540)%360-180).toFixed(3);
 return {w,e,s,n,q:'&decimalLatitude='+s.toFixed(3)+','+n.toFixed(3)+(e>180&&w<180?'':'&decimalLongitude='+f(w)+','+f(e))};
}
async function load(C,viewer){
 const stat=m=>window.EarthStatus?.set('gbif-status',m);
 if(busy){again=true;return;}busy=true;
 try{const b=box(C,viewer);if(!b)return;
  const j=await get(API+'occurrence/search?hasCoordinate=true&hasGeospatialIssue=false&occurrenceStatus=PRESENT&limit=300'+LIC+b.q);
  if(!window.EarthLayerControl?.isOn('gbif'))return;
  if(pts){viewer.scene.primitives.remove(pts);}
  pts=viewer.scene.primitives.add(new C.PointPrimitiveCollection());const k={};
  for(const o of j.results){if(!Number.isFinite(o.decimalLatitude))continue;k[o.kingdom]=(k[o.kingdom]||0)+1;
   pts.add({position:C.Cartesian3.fromDegrees(o.decimalLongitude,o.decimalLatitude),pixelSize:5,color:C.Color.fromCssColorString(COL[o.kingdom]||'#dddddd'),outlineColor:C.Color.BLACK,outlineWidth:1});}
  last={count:j.count,shown:j.results.length,kingdoms:k,box:[b.s,b.n,b.w,b.e].map(x=>+x.toFixed(2))};
  stat('Species observations: '+j.results.length+' of '+j.count.toLocaleString('en')+' CC0 / CC BY records in view ('+Object.entries(k).sort((a,b)=>b[1]-a[1]).map(([n,c])=>n+' '+c).join(', ')+') · GBIF.org occurrence search · CC BY-NC records excluded · published observations, not a census');
  viewer.scene.requestRender();}
 catch(e){window.EarthStatus?.fail('gbif-status','Species observations','GBIF occurrence search',e);}
 finally{busy=false;if(again){again=false;void load(C,viewer);}}
}
function sync(C,viewer,want){
 if(!want){if(pts){viewer.scene.primitives.remove(pts);pts=null;viewer.scene.requestRender();}window.EarthStatus?.set('gbif-status','');return;}
 if(!hooked){hooked=true;viewer.camera.moveEnd.addEventListener(()=>{if(window.EarthLayerControl?.isOn('gbif'))void load(C,viewer);});}
 if(!pts)void load(C,viewer);
}
async function at(lat,lon){
 const j=await get(API+'occurrence/search?hasCoordinate=true&hasGeospatialIssue=false&occurrenceStatus=PRESENT&limit=0&facet=speciesKey&facetLimit=5&geoDistance='+lat.toFixed(4)+','+lon.toFixed(4)+',10km'+LIC);
 const f=(j.facets?.[0]?.counts||[]);
 const names=await Promise.all(f.map(c=>get(API+'species/'+c.name).then(s=>s.scientificName+(s.vernacularName?' ('+s.vernacularName+')':'')).catch(()=>'species '+c.name)));
 return {records:j.count,top:f.map((c,i)=>[names[i],c.count])};
}
window.EarthGbif={sync,at,shown:()=>!!pts,last:()=>last};
})();
