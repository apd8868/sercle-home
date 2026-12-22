/* Snow cover: NOAA-20 VIIRS NDSI snow cover (daily, daytime, via NASA GIBS). The last three complete
   UTC days are stacked newest on top, so a place shows its most recent cloud-free daytime view.
   Tiles are recoloured to white with opacity rising with the snow fraction, read exactly through the
   GIBS colour map. Cloud, night, water, no-snow and no-data cells are transparent in the source, so
   a point without a snow value means "no snow seen in a clear view, or no clear view". */
(function(){
'use strict';
const LAYER='VIIRS_NOAA20_NDSI_Snow_Cover',CMAP='https://gibs.earthdata.nasa.gov/colormaps/v1.3/MODIS_NDSI_Snow_Cover.xml';
const tpl=d=>'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/'+LAYER+'/default/'+d+'/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png';
const days=()=>[1,2,3].map(n=>new Date(Date.now()-n*86400000).toISOString().slice(0,10));
let layers=[],shownFor='',entries=null,lookup=null;
const status=m=>document.querySelectorAll('.snow-status').forEach(e=>{e.textContent=m;e.hidden=!m;});
async function colours(){
 if(!lookup){const r=await fetch(CMAP,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('colormap '+r.status);
  entries=window.EarthCloudsCore.parseRangeColormap(await r.text(),'Normalized Difference Snow Index');lookup=new Map(entries.map(e=>[(e.r<<16)|(e.g<<8)|e.b,e.value]));}
 return lookup;
}
function recolour(img,map){
 const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0);
 const d=x.getImageData(0,0,c.width,c.height),a=d.data;
 for(let i=0;i<a.length;i+=4){if(!a[i+3])continue;const v=map.get((a[i]<<16)|(a[i+1]<<8)|a[i+2]);
  if(v===undefined){a[i+3]=0;continue;}a[i]=244;a[i+1]=249;a[i+2]=255;a[i+3]=Math.round(70+v*1.75);}
 x.putImageData(d,0,0);
 // Cesium uploads ImageBitmaps as decoded (already flipped) but flips canvases; the recolouring is
 // per pixel, so keep the input's kind and orientation.
 return typeof ImageBitmap!=='undefined'&&img instanceof ImageBitmap?createImageBitmap(c):c;
}
async function sync(C,viewer,on){
 const ds=days(),key=ds[0];
 if(!on||shownFor!==key){for(const l of layers)viewer.imageryLayers.remove(l,true);layers=[];shownFor='';}
 if(!on){status('');viewer.scene.requestRender();return;}
 if(layers.length)return;
 try{
  const map=await colours();if(layers.length)return;
  for(const d of [...ds].reverse()){
   const p=new C.UrlTemplateImageryProvider({url:tpl(d),maximumLevel:8,tileWidth:256,tileHeight:256,credit:new C.Credit('Snow cover: NASA GIBS, NOAA-20 VIIRS NDSI')});
   const base=p.requestImage.bind(p);
   p.requestImage=(x,y,l,req)=>{const q=base(x,y,l,req);return q&&Promise.resolve(q).then(img=>img?recolour(img,map):img);};
   const l=viewer.imageryLayers.addImageryProvider(p);l.alpha=.95;layers.push(l);
  }
  shownFor=key;
  status('Snow cover: NOAA-20 VIIRS satellite (observed) · newest clear daytime view of '+ds[2]+' to '+ds[0]+' UTC · brighter = more snow');
 }catch(_){status('Snow cover unavailable');}
 viewer.scene.requestRender();
}
// {day, ndsi} for the newest day with a snow value at the point, else {day:null} (no snow seen, or no clear view).
async function point(lat,lon,pixel){
 const map=await colours();
 for(const d of days()){const p=await pixel(tpl(d),lat,lon,8).catch(()=>null);
  if(p&&p[3]){const v=map.get((p[0]<<16)|(p[1]<<8)|p[2]);if(v!==undefined)return {day:d,ndsi:v};}}
 return {day:null,ndsi:null,from:days()[2],to:days()[0]};
}
window.EarthSnow={sync,point};
})();
