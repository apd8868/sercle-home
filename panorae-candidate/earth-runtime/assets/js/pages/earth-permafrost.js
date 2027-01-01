/* Permafrost: Obu et al. (2019) Northern Hemisphere permafrost 2000-2016 (PANGAEA 888600, CC BY 3.0, ESA
   GlobPermafrost), modelled at 1 km, used at 10 km and resampled from polar stereographic to latitude/longitude
   (assets/data/earth/permafrost.*, build_permafrost.py). Zones from permafrost probability: continuous >= 90 %,
   discontinuous 50-90 %, sporadic 10-50 %, isolated patches < 10 %. A click gives the probability and the modelled
   mean annual ground temperature at the top of the permafrost. Northern Hemisphere only; a 2000-2016 model state. */
(function(){
'use strict';
const B='assets/data/earth/';
let metaP=null,gridP=null,layer=null,busy=false;
const meta=()=>metaP||(metaP=fetch(B+'permafrost.json',{signal:AbortSignal.timeout(20000)}).then(r=>{if(!r.ok)throw Error('permafrost '+r.status);return r.json();}).catch(e=>{metaP=null;throw e;}));
const grid=()=>gridP||(gridP=fetch(B+'permafrost.i16',{signal:AbortSignal.timeout(30000)}).then(r=>{if(!r.ok)throw Error('permafrost grid '+r.status);return r.arrayBuffer();}).then(b=>new Int16Array(b)).catch(e=>{gridP=null;throw e;}));
async function sync(C,viewer,want){
 const stat=m=>window.EarthStatus?.set('permafrost-status',m);
 if(!want){if(layer){viewer.imageryLayers.remove(layer,true);layer=null;viewer.scene.requestRender();}stat('');return;}
 if(layer||busy)return;busy=true;
 try{const m=await meta();if(layer||!window.EarthLayerControl?.isOn('permafrost'))return;
  layer=viewer.imageryLayers.addImageryProvider(new C.SingleTileImageryProvider({url:B+'permafrost.png',tileWidth:3600,tileHeight:650,rectangle:C.Rectangle.fromDegrees(-180,m.png.south,180,m.png.north)}));
  const z=m.zones_million_km2;
  stat('Permafrost (Northern Hemisphere, 2000–2016 model): continuous '+z.continuous+', discontinuous '+z.discontinuous+', sporadic '+z.sporadic+', isolated '+z.isolated+' million km²; probability-weighted area '+z.probability_weighted+' million km² on this 0.25° grid (paper: 13.9) · darkest = continuous · Obu et al. 2019, ESA GlobPermafrost, CC BY 3.0');
  viewer.scene.requestRender();}
 catch(e){window.EarthStatus?.fail('permafrost-status','Permafrost','permafrost files (Obu et al. 2019)',e);}
 finally{busy=false;}
}
const zone=p=>p>=0.9?'continuous':p>=0.5?'discontinuous':p>=0.1?'sporadic':p>0?'isolated patches':'none';
async function at(lat,lon){
 const [m,a]=await Promise.all([meta(),grid()]),g=m.grid;
 if(lat<25)return {probability:null,outside:true};
 const i=Math.max(0,Math.min(g.nlat-1,Math.round((g.lat0-lat)/g.res))),j=((Math.round((lon-g.lon0)/g.res)%g.nlon)+g.nlon)%g.nlon,n=g.nlat*g.nlon;
 const p=a[i*g.nlon+j],t=a[n+i*g.nlon+j];
 return {probability:p===-32768?null:p/1000,magt:t===-32768?null:t/100,zone:p===-32768?null:zone(p/1000),cell:[g.lat0-i*g.res,g.lon0+j*g.res]};
}
window.EarthPermafrost={sync,at,shown:()=>!!layer};
})();
