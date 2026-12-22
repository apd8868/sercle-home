/* Depth sources: GEBCO_2026 Type Identifier (TID) grid via the GEBCO WMS (BODC, public domain).
   The layer is GEBCO's own TID colour coding. The point query asks two GEBCO layers at native
   resolution (15 arc-seconds): GEBCO_LATEST_TID marks every cell whose depth comes from direct
   measurement or is constrained by soundings (TID 10-17 and 44) and leaves all others transparent,
   so measured vs predicted is exact; the TID_2 colour then names the type for colours checked
   against GEBCO's legend. An unlisted colour gives the class only, never a guessed code. */
(function(){
'use strict';
const WMS='https://wms.gebco.net/mapserv';
const opt={credentials:'omit',referrerPolicy:'no-referrer'};
// TID_2 rendered colours (RGB) -> TID code, checked against the GEBCO legend and the measured layer.
const COLOURS={'255,235,186':0,'181,125,181':10,'230,0,0':11,'255,255,0':17,'225,225,225':40,'148,193,191':41,'85,255,0':44};
const NAMES={0:'land',10:'singlebeam echo-sounder',11:'multibeam echo-sounder',17:'combined direct measurements',40:'predicted from satellite gravity',41:'interpolated by algorithm',44:'interpolated between soundings, gravity-guided'};
const MEASURED=new Set([10,11,12,13,14,15,16,17,44]);
let layer=null;
const status=m=>document.querySelectorAll('.depthsource-status').forEach(e=>{e.textContent=m;e.hidden=!m;});
function sync(C,viewer,on){
 if(on&&!layer){
  layer=viewer.imageryLayers.addImageryProvider(new C.WebMapServiceImageryProvider({url:WMS,layers:'GEBCO_LATEST_TID_2',parameters:{transparent:true,format:'image/png'},credit:new C.Credit('Depth sources: GEBCO Compilation Group (2026) GEBCO_2026 Grid TID')}));
  layer.alpha=.7;
  status('Depth sources: GEBCO_2026 TID · red multibeam, purple singlebeam, yellow combined, green sounding-constrained (measured) · grey satellite-gravity prediction, blue-grey interpolated');
 }else if(!on&&layer){viewer.imageryLayers.remove(layer,true);layer=null;status('');}
 viewer.scene.requestRender();
}
async function centre(name,lat,lon){
 const d=.1,u=WMS+'?service=WMS&version=1.1.1&request=GetMap&styles=&srs=EPSG:4326&format=image/png&transparent=true&width=48&height=48&layers='+name+'&bbox='+[lon-d,lat-d,lon+d,lat+d].map(v=>v.toFixed(5)).join(',');
 const r=await fetch(u,{...opt,signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('gebco '+r.status);
 const b=await createImageBitmap(await r.blob()),c=new OffscreenCanvas(b.width,b.height),x=c.getContext('2d');x.drawImage(b,0,0);
 return [...x.getImageData(b.width>>1,b.height>>1,1,1).data];
}
// {measured:bool, code:int|null, name} for the GEBCO cell at lat, lon; null if GEBCO cannot be read.
async function point(lat,lon){
 const [m,t]=await Promise.all([centre('GEBCO_LATEST_TID',lat,lon),centre('GEBCO_LATEST_TID_2',lat,lon)]);
 let code=COLOURS[t.slice(0,3).join(',')];if(code===undefined||t[3]===0)code=null;
 const measured=m[3]>0;
 if(code!==null&&MEASURED.has(code)!==measured)code=null;
 if(code===0)return {measured:false,code:0,name:NAMES[0]};
 return {measured,code,name:code!==null?NAMES[code]:(measured?'measured (type not identified)':'not measured (predicted or interpolated)')};
}
window.EarthDepthSource={sync,point,COLOURS,MEASURED};
})();
