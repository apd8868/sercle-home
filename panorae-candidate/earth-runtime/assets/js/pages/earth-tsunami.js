/* Tsunami reports: NOAA NCEI Global Historical Tsunami Database (hazel hazard-service API, open JSON, CORS *, US public
   domain). Source events since 1900 rated probable (3) or definite (4). Points at the source location, sized by the
   maximum water height reported anywhere for the event, coloured by cause. A click reports the nearest event within
   150 km. Historical record: not a warning product. */
(function(){
'use strict';
const API='https://www.ngdc.noaa.gov/hazel/hazard-service/api/v1/tsunamis/events?minYear=1900&minEventValidity=3';
const CAUSE={0:'unknown',1:'earthquake',2:'questionable earthquake',3:'earthquake and landslide',4:'volcano and earthquake',5:'volcano, earthquake and landslide',6:'volcano',7:'volcano and landslide',8:'landslide',9:'meteorological',10:'explosion',11:'astronomical tide'};
const col=c=>[1,2].includes(c)?'#ff9d3d':[3,8].includes(c)?'#b98cff':[4,5,6,7].includes(c)?'#ff4d6d':c===9?'#5fd3ff':'#cccccc';
let dataP=null,prim=null,busy=false;
async function load(){
 if(dataP)return dataP;
 dataP=(async()=>{
  const opt={credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(30000)};
  const first=await fetch(API+'&page=1',opt).then(r=>r.ok?r.json():Promise.reject(Error('HTTP '+r.status)));
  const rest=await Promise.all(Array.from({length:Math.max(0,first.totalPages-1)},(_,i)=>fetch(API+'&page='+(i+2),{...opt,signal:AbortSignal.timeout(30000)}).then(r=>r.ok?r.json():Promise.reject(Error('HTTP '+r.status)))));
  const items=[first,...rest].flatMap(p=>p.items).filter(e=>Number.isFinite(e.latitude)&&Number.isFinite(e.longitude));
  return {items,total:first.totalItems,at:new Date()};
 })().catch(e=>{dataP=null;throw e;});
 return dataP;
}
const when=e=>[e.year,e.month,e.day].filter(v=>v!=null).map((v,i)=>i?String(v).padStart(2,'0'):v).join('-');
async function sync(C,viewer,want){
 const stat=m=>window.EarthStatus?.set('tsunami-status',m);
 if(!want){if(prim){viewer.scene.primitives.remove(prim);prim=null;viewer.scene.requestRender();}stat('');return;}
 if(prim||busy)return;busy=true;
 try{const d=await load();if(prim||!window.EarthLayerControl?.isOn('tsunami'))return;
  const pc=new C.PointPrimitiveCollection();
  for(const e of d.items){const h=e.maxWaterHeight;pc.add({position:C.Cartesian3.fromDegrees(e.longitude,e.latitude,1000),pixelSize:h>=10?13:h>=3?10:h>=1?8:h>0?6:5,color:C.Color.fromCssColorString(col(e.causeCode)).withAlpha(.9),outlineColor:C.Color.BLACK,outlineWidth:1});}
  prim=viewer.scene.primitives.add(pc);
  const last=d.items[d.items.length-1];
  stat('Tsunami reports: NOAA NCEI Global Historical Tsunami Database, '+d.items.length+' probable/definite source events 1900–'+last.year+' (latest '+when(last)+', '+last.locationName+') · size = max water height, orange earthquake, purple landslide, red volcanic · historical record, not a warning · checked '+d.at.toISOString().slice(11,16)+' UTC');
  viewer.scene.requestRender();
 }catch(e){window.EarthStatus?.fail('tsunami-status','Tsunami reports','NOAA NCEI hazard service',e);}
 finally{busy=false;}
}
const km=(a,b,c,d)=>{const r=Math.PI/180,x=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 12742*Math.asin(Math.sqrt(x));};
async function nearest(lat,lon,maxKm=150){
 const d=await load();let best=null,bd=maxKm;
 for(const e of d.items){const k=km(lat,lon,e.latitude,e.longitude);if(k<bd){bd=k;best=e;}}
 return best&&{date:when(best),place:[best.locationName,best.country].filter(Boolean).join(', '),cause:CAUSE[best.causeCode]||'unknown',eqMagnitude:best.eqMagnitude??null,maxWaterHeight:best.maxWaterHeight??null,deaths:best.deaths??null,runups:best.numRunups??null,validity:best.eventValidity===4?'definite':'probable',id:best.id,km:bd};
}
window.EarthTsunami={sync,nearest,shown:()=>!!prim};
})();
