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
// GEM Global Active Faults (CC BY-SA 4.0): coloured by mechanism group.
let faultP=null;
const loadFaults=()=>faultP||(faultP=fetch('assets/data/earth/faults.json',{signal:AbortSignal.timeout(40000)}).then(r=>{if(!r.ok)throw Error('faults '+r.status);return r.json();}).catch(e=>{faultP=null;throw e;}));
const mech=t=>/Subduction|Thrust|Reverse|Anticline|Syncline/.test(t)&&!/^(Dextral|Sinistral|Strike)/.test(t)?'reverse':/^Normal|Spreading/.test(t)?'normal':/Dextral|Sinistral|Strike|Transform/.test(t)?'strike-slip':'other';
const MECH_COL={reverse:'#4f8cff',normal:'#ff5a4f','strike-slip':'#5fe08a',other:'#c9c9c9'};
async function faults(C,viewer,want){
 const k='faults',stat=m=>window.EarthStatus?.set('faults-status',m);
 if(!want){if(prims[k]){viewer.scene.primitives.remove(prims[k]);prims[k]=null;viewer.scene.requestRender();}stat('');return;}
 if(prims[k]||busy[k])return;busy[k]=true;
 try{const j=await loadFaults();if(prims[k]||!window.EarthLayerControl?.isOn(k))return;
  // One material per polyline: a Polyline destroys its material, so a shared one would be destroyed twice on removal.
  const col=new C.PolylineCollection(),cols={};for(const m in MECH_COL)cols[m]=C.Color.fromCssColorString(MECH_COL[m]);
  for(const f of j.faults){const c=f[4];let ok=true;for(let i=2;i<c.length;i+=2)if(Math.abs(c[i]-c[i-2])>180){ok=false;break;}if(ok)col.add({positions:C.Cartesian3.fromDegreesArray(c),width:1.5,material:C.Material.fromType('Color',{color:cols[mech(j.types[f[1]])]})});}
  prims[k]=viewer.scene.primitives.add(col);
  stat('Active faults: GEM Global Active Faults Database (Styron & Pagani 2020), '+j.faults.length+' traces · blue reverse/thrust, red normal, green strike-slip · CC BY-SA 4.0 · mapped fault traces, simplified to 0.01°');
  viewer.scene.requestRender();
 }catch(e){window.EarthStatus?.fail('faults-status','Active faults','faults.json (GEM)',e);}
 finally{busy[k]=false;}
}
// Nearest GEM fault vertex within maxKm: {name, type, slipRate, catalog, km}.
async function nearestFault(lat,lon,maxKm=25){
 const j=await loadFaults();let best=null,bd=maxKm;
 for(const f of j.faults){const c=f[4];for(let i=0;i<c.length;i+=2){if(Math.abs(c[i+1]-lat)>1||Math.abs(c[i]-lon)>2)continue;const d=km(lat,lon,c[i+1],c[i]);if(d<bd){bd=d;best=f;}}}
 return best&&{name:best[0],type:j.types[best[1]].replace(/_/g,' '),slipRate:best[2],catalog:best[3],km:bd};
}
const km=(a,b,c,d)=>{const r=Math.PI/180,x=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 12742*Math.asin(Math.sqrt(x));};
// Nearest PB2002 step to a point (midpoint distance), within maxKm: {boundary,type,velocity,azimuth,divergence,rightLateral,km}.
async function nearest(lat,lon,maxKm=150){
 const j=await load();let best=null,bd=maxKm;
 for(const s of j.steps){const d=km(lat,lon,(s[1]+s[3])/2,(s[0]+s[2])/2);if(d<bd){bd=d;best=s;}}
 if(!best)return null;const cls=Object.keys(j.classes)[best[4]];
 return {boundary:best[9],type:j.classes[cls],code:cls,velocity:best[5],azimuth:best[6],divergence:best[7],rightLateral:best[8],km:bd};
}
window.EarthTectonics={sync(C,viewer,on){void one(C,viewer,'plates',on('plates'));void one(C,viewer,'platevel',on('platevel'));void faults(C,viewer,on('faults'));},nearest,nearestFault,shown:k=>!!prims[k]};
})();
