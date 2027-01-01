/* Reefs: Natural Earth 10m reef lines (public domain; 1,043 lines, all between 30S and 28N, i.e. the tropical
   coral-reef belt), bundled in assets/data/earth/reefs.json. Natural Earth does not classify reef type, so the layer
   says "mapped reefs", not a coral survey. UNEP-WCMC coral reef data (non-commercial) and the Allen Coral Atlas
   (download needs an account) are not used. A click reports the distance to the nearest mapped reef. */
(function(){
'use strict';
let dataP=null,prim=null,busy=false;
const load=()=>dataP||(dataP=fetch('assets/data/earth/reefs.json',{signal:AbortSignal.timeout(30000)}).then(r=>{if(!r.ok)throw Error('reefs '+r.status);return r.json();}).catch(e=>{dataP=null;throw e;}));
async function sync(C,viewer,want){
 const stat=m=>window.EarthStatus?.set('reefs-status',m);
 if(!want){if(prim){viewer.scene.primitives.remove(prim);prim=null;viewer.scene.requestRender();}stat('');return;}
 if(prim||busy)return;busy=true;
 try{const j=await load();if(prim||!window.EarthLayerControl?.isOn('reefs'))return;
  const col=C.ColorGeometryInstanceAttribute.fromColor(C.Color.fromCssColorString('#ff7eb6'));
  const inst=j.lines.filter(l=>l.length>=4).map(l=>new C.GeometryInstance({geometry:new C.PolylineGeometry({positions:C.Cartesian3.fromDegreesArray(l),width:2.5,arcType:C.ArcType.GEODESIC}),attributes:{color:col}}));
  prim=viewer.scene.primitives.add(new C.Primitive({geometryInstances:inst,appearance:new C.PolylineColorAppearance({translucent:false}),asynchronous:true}));
  stat('Reefs: '+j.lines.length+' mapped reef lines (Natural Earth 10m), all within 30°S–28°N · public domain · reef type not classified; not a coral health or cover survey');
  viewer.scene.requestRender();}
 catch(e){window.EarthStatus?.fail('reefs-status','Reefs','reefs.json (Natural Earth)',e);}
 finally{busy=false;}
}
const R=6371.0088,rad=Math.PI/180;
const dist=(a,b,c,d)=>{const x=Math.sin((c-a)*rad/2)**2+Math.cos(a*rad)*Math.cos(c*rad)*Math.sin((d-b)*rad/2)**2;return 2*R*Math.asin(Math.min(1,Math.sqrt(x)));};
async function nearest(lat,lon){const j=await load();let best=Infinity,at=null;
 for(const l of j.lines)for(let i=0;i<l.length;i+=2){const d=dist(lat,lon,l[i+1],l[i]);if(d<best){best=d;at=[l[i+1],l[i]];}}
 return {km:+best.toFixed(1),at};}
window.EarthReefs={sync,nearest,shown:()=>!!prim};
})();
