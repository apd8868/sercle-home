/* Tectonics: Bird (2003) PB2002 plate-boundary steps (assets/data/earth/plates.json). 'plates' draws the boundaries by
   type (ridge / rift red, transform green, subduction blue, convergent orange); 'platevel' draws the same steps coloured
   by the relative plate velocity across the boundary (PB2002 Euler poles, mm/a). A click reports the nearest step
   within 150 km. Reference data: a model of present-day boundaries, not measured GNSS motion at that place. */
(function(){
'use strict';
const URL='assets/data/earth/plates.json';
let dataP=null;const prims={},busy={};
const load=()=>dataP||(dataP=fetch(URL,{signal:AbortSignal.timeout(30000)}).then(r=>{if(!r.ok)throw Error('plates '+r.status);return r.json();}).catch(e=>{dataP=null;throw e;}));
const CLASS_COL=['#ff5a4f','#5fe08a','#4f8cff','#ff7a6e','#3fc07a','#ffa64f','#ffb86b'];
const velCol=v=>{const t=Math.max(0,Math.min(1,v/150));return `hsl(${Math.round(220-220*t)},90%,${Math.round(55+10*t)}%)`;};
function build(C,j,byVel){
 const col=new C.PolylineCollection();
 for(const s of j.steps){
  if(Math.abs(s[2]-s[0])>180)continue; // a step crossing the antimeridian is skipped rather than drawn round the globe
  col.add({positions:C.Cartesian3.fromDegreesArray([s[0],s[1],s[2],s[3]]),width:byVel?3:2,material:C.Material.fromType('Color',{color:C.Color.fromCssColorString(byVel?velCol(s[5]):CLASS_COL[s[4]])})});
 }
 return col;
}
async function one(C,viewer,k,want){
 const stat=m=>window.EarthStatus?.set(k+'-status',m);
 if(!want){if(prims[k]){viewer.scene.primitives.remove(prims[k]);prims[k]=null;viewer.scene.requestRender();}stat('');return;}
 if(prims[k]||busy[k])return;busy[k]=true;
 try{const j=await load();if(prims[k]||!window.EarthLayerControl?.isOn(k))return;
  prims[k]=viewer.scene.primitives.add(build(C,j,k==='platevel'));
  stat(k==='plates'?'Plate boundaries: Bird (2003) PB2002, '+j.steps.length+' steps · red ridge/rift, green transform, blue subduction, orange convergent · reference model'
   :'Relative plate velocity across boundaries: PB2002 Euler poles (Bird 2003) · blue 0 → red ≥ 150 mm/yr · model, not GNSS at that place');
  viewer.scene.requestRender();
 }catch(e){window.EarthStatus?.fail(k+'-status',k==='plates'?'Plate boundaries':'Plate velocity','plates.json (PB2002)',e);}
 finally{busy[k]=false;}
}
const km=(a,b,c,d)=>{const r=Math.PI/180,x=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 12742*Math.asin(Math.sqrt(x));};
// Nearest PB2002 step to a point (midpoint distance), within maxKm: {boundary,type,velocity,azimuth,divergence,rightLateral,km}.
async function nearest(lat,lon,maxKm=150){
 const j=await load();let best=null,bd=maxKm;
 for(const s of j.steps){const d=km(lat,lon,(s[1]+s[3])/2,(s[0]+s[2])/2);if(d<bd){bd=d;best=s;}}
 if(!best)return null;const cls=Object.keys(j.classes)[best[4]];
 return {boundary:best[9],type:j.classes[cls],code:cls,velocity:best[5],azimuth:best[6],divergence:best[7],rightLateral:best[8],km:bd};
}
window.EarthTectonics={sync(C,viewer,on){void one(C,viewer,'plates',on('plates'));void one(C,viewer,'platevel',on('platevel'));},nearest,shown:k=>!!prims[k]};
})();
