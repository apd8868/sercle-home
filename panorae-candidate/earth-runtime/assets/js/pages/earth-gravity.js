/* Gravity field: EGM2008 free-air gravity anomaly (Pavlis et al. 2012, NGA), computed offline to degree/order 720 on a
   0.25 deg grid (assets/data/earth/gravity-egm2008.*; build script in docs/earth-integration/pro-001/p2-geology).
   Map layer: colour image (blue -150 .. white 0 .. red +150 mGal, clipped). A click reads the grid value (0.1 mGal
   storage, nearest cell). Model of the static field at ~28 km resolution, not a local gravity survey. */
(function(){
'use strict';
const BASE='assets/data/earth/gravity-egm2008';
let layer=null,busy=false,metaP=null,gridP=null;
const meta=()=>metaP||(metaP=fetch(BASE+'.json',{signal:AbortSignal.timeout(20000)}).then(r=>{if(!r.ok)throw Error('gravity meta '+r.status);return r.json();}).catch(e=>{metaP=null;throw e;}));
const grid=()=>gridP||(gridP=fetch(BASE+'.i16',{signal:AbortSignal.timeout(60000)}).then(r=>{if(!r.ok)throw Error('gravity grid '+r.status);return r.arrayBuffer();}).then(b=>new Int16Array(b)).catch(e=>{gridP=null;throw e;}));
async function sync(C,viewer,want){
 const stat=m=>window.EarthStatus?.set('gravity-status',m);
 if(!want){if(layer){viewer.imageryLayers.remove(layer,true);layer=null;viewer.scene.requestRender();}stat('');return;}
 if(layer||busy)return;busy=true;
 try{const m=await meta();if(layer||!window.EarthLayerControl?.isOn('gravity'))return;
  const g=m.grid,h=g.res/2;
  layer=viewer.imageryLayers.addImageryProvider(new C.SingleTileImageryProvider({url:BASE+'.png',tileWidth:g.nlon,tileHeight:g.nlat,rectangle:C.Rectangle.fromDegrees(g.lon0-h,g.lat0-(g.nlat-1)*g.res-h,g.lon0+(g.nlon-1)*g.res+h,g.lat0+h)}));
  layer.alpha=.8;
  stat('Gravity field: EGM2008 free-air anomaly (Pavlis et al. 2012, NGA), degree/order 720, '+g.res+'° grid · blue −150 → white 0 → red +150 mGal · global std '+m.stats.std.toFixed(1)+' mGal · static model, not a local survey');
  viewer.scene.requestRender();
 }catch(e){window.EarthStatus?.fail('gravity-status','Gravity field','gravity-egm2008 (EGM2008 grid)',e);}
 finally{busy=false;}
}
async function at(lat,lon){
 const [m,a]=await Promise.all([meta(),grid()]),g=m.grid;
 const i=Math.round((g.lat0-lat)/g.res),j=((Math.round((lon-g.lon0)/g.res)%g.nlon)+g.nlon)%g.nlon;
 if(i<0||i>=g.nlat)return null;
 return {mgal:a[i*g.nlon+j]*g.scale,cellLat:g.lat0-i*g.res,cellLon:g.lon0+j*g.res,res:g.res};
}
window.EarthGravity={sync,at,shown:()=>!!layer};
})();
