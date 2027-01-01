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
const NAMES={0:'land',10:'singlebeam echo-sounder',11:'multibeam echo-sounder',17:'combined direct measurements',40:'predicted from satellite gravity',41:'interpolated by algorithm',44:'gridded soundings, gravity-guided interpolation'};
const MEASURED=new Set([10,11,12,13,14,15,16,17,44]);
let layer=null;
const status=m=>document.querySelectorAll('.depthsource-status').forEach(e=>{e.textContent=m;e.hidden=!m;});
function sync(C,viewer,on){
 if(on&&!layer){
  // Tiles retry with backoff like the base imagery (EarthSurface.reliable); removing the layer cancels them.
  const provider=new C.WebMapServiceImageryProvider({url:WMS,layers:'GEBCO_LATEST_TID_2',parameters:{transparent:true,format:'image/png'},credit:new C.Credit('Depth sources: GEBCO Compilation Group (2026) GEBCO_2026 Grid TID')});
  layer=viewer.imageryLayers.addImageryProvider(window.EarthSurface?.reliable?window.EarthSurface.reliable(C,provider):provider);
  layer.alpha=.7;
  status('Depth sources: GEBCO_2026 TID · red multibeam, purple singlebeam, yellow combined, green sounding-constrained (indirect) · grey satellite-gravity prediction, blue-grey interpolated');
 }else if(!on&&layer){viewer.imageryLayers.remove(layer,true);layer=null;status('');}
 viewer.scene.requestRender();
}
async function centre(name,lat,lon){
 // GEBCO cells are 15" (1/240 deg). Ask for 49 x 49 px over 49 x 49 cells centred on the cell that
 // holds the point, so every pixel is exactly one cell (no resampling) and pixel 24 is that cell.
 const C=240,ci=Math.floor((lon+180)*C),cj=Math.floor((lat+90)*C),x0=(ci-24)/C-180,y0=(cj-24)/C-90,x1=(ci+25)/C-180,y1=(cj+25)/C-90;
 const u=WMS+'?service=WMS&version=1.1.1&request=GetMap&styles=&srs=EPSG:4326&format=image/png&transparent=true&width=49&height=49&layers='+name+'&bbox='+[x0,y0,x1,y1].map(v=>v.toFixed(6)).join(',');
 // One retry after about 2 s for a network error or 5xx (DNS failures and resets were seen in the soak runs); 4xx is final.
 // 10 s per try keeps both tries (10 + 2 + 10 s) inside the query panel's 25 s limit.
 let r;for(let k=0;;k++){try{r=await fetch(u,{...opt,signal:AbortSignal.timeout(10000)});if(r.ok||r.status<500||k)break;}catch(e){if(k)throw e;}await new Promise(f=>setTimeout(f,2000));}
 if(!r.ok)throw Error('gebco '+r.status);
 const b=await createImageBitmap(await r.blob()),c=new OffscreenCanvas(b.width,b.height),x=c.getContext('2d');x.drawImage(b,0,0);
 return [...x.getImageData(b.width>>1,b.height>>1,1,1).data];
}
// {measured:bool, code:int|null, name} for the GEBCO cell at lat, lon; null if GEBCO cannot be read.
const cells=new Map();// successful point answers per 15" cell (fixed grid), at most 256; failures are not kept
async function point(lat,lon){
 // Same meridian for +180 and -180; latitude kept inside the 15" grid.
 lon=((lon+180)%360+360)%360-180;lat=Math.max(-90,Math.min(89.999999,lat));
 const key=Math.floor((lon+180)*240)+'/'+Math.floor((lat+90)*240);
 if(cells.has(key))return cells.get(key);
 const v=await read(lat,lon);
 if(v){cells.set(key,v);if(cells.size>256)cells.delete(cells.keys().next().value);}
 return v;
}
async function read(lat,lon){
 let m,t;
 try{[m,t]=await Promise.all([centre('GEBCO_LATEST_TID',lat,lon),centre('GEBCO_LATEST_TID_2',lat,lon)]);}catch(_){return null;}
 if(t[3]===0)return null;// blank TID_2 render (every GEBCO cell, land included, has a colour): no answer, not cached
 let code=COLOURS[t.slice(0,3).join(',')];if(code===undefined)code=null;
 const measured=m[3]>0;
 if(code!==null&&MEASURED.has(code)!==measured)code=null;
 if(code===0)return {measured:false,code:0,name:NAMES[0]};
 return {measured,code,name:code!==null?NAMES[code]:(measured?'measured (type not identified)':'not measured (type not identified)')};
}
window.EarthDepthSource={sync,point,COLOURS,MEASURED};
})();
