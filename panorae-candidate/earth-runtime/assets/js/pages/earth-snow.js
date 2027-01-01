/* Snow cover: NOAA-20 and NOAA-21 VIIRS NDSI snow cover (daily, daytime, via NASA GIBS). The last
   three complete UTC days are stacked newest on top; within a day NOAA-20 is used first and NOAA-21
   (about 50 min apart in the same orbit) fills its cloud and swath gaps, so a place shows its most
   recent cloud-free daytime view. Measured 2026-12-22 over 0-79 N: one day +22.5 % observed snow
   pixels, three days +10 %; same-day overlap NDSI |difference| median 7, 69 % within 10.
   (Suomi-NPP's layer returned 404 for every recent day, so it is not used.)
   Tiles are recoloured to white with opacity rising with the snow fraction, read exactly through the
   GIBS colour map. Cloud, night, water, no-snow and no-data cells are transparent in the source, so
   a point without a snow value means "no snow seen in a clear view, or no clear view". */
(function(){
'use strict';
const SATS=['VIIRS_NOAA20_NDSI_Snow_Cover','VIIRS_NOAA21_NDSI_Snow_Cover'],CMAP='https://gibs.earthdata.nasa.gov/colormaps/v1.3/MODIS_NDSI_Snow_Cover.xml';
const tpl=(d,layer=SATS[0])=>'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/'+layer+'/default/'+d+'/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png';
const days=()=>[1,2,3].map(n=>new Date(Date.now()-n*86400000).toISOString().slice(0,10));
let layers=[],shownFor='',entries=null,lookup=null;
const status=m=>document.querySelectorAll('.snow-status').forEach(e=>{e.textContent=m;e.hidden=!m;});
async function colours(){
 if(!lookup){const r=await fetch(CMAP,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('colormap '+r.status);
  entries=window.EarthCloudsCore.parseRangeColormap(await r.text(),'Normalized Difference Snow Index');lookup=new Map(entries.map(e=>[(e.r<<16)|(e.g<<8)|e.b,e.value]));}
 return lookup;
}
// Sources newest first: each day, NOAA-20 then NOAA-21.
const sources=ds=>ds.flatMap(d=>SATS.map(layer=>({d,layer})));
// imgs: the same tile for each source, newest first (null where one failed). Each pixel takes the
// newest day whose pixel is opaque and in the colour map.
function composite(imgs,map){
 const first=imgs.find(Boolean);if(!first)return undefined;
 const W=first.width,H=first.height;
 const canvas=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return [c,c.getContext('2d',{willReadFrequently:true})];};
 const data=imgs.map(img=>{if(!img||img.width!==W||img.height!==H)return null;const [,x]=canvas();x.drawImage(img,0,0);return x.getImageData(0,0,W,H).data;});
 const [c,x]=canvas(),out=x.getImageData(0,0,W,H),o=out.data;
 for(let i=0;i<o.length;i+=4){
  for(const a of data){if(!a||!a[i+3])continue;const v=map.get((a[i]<<16)|(a[i+1]<<8)|a[i+2]);if(v===undefined)continue;
   o[i]=244;o[i+1]=249;o[i+2]=255;o[i+3]=Math.round(70+v*1.75);break;}
 }
 x.putImageData(out,0,0);
 // Cesium uploads ImageBitmaps as decoded (already flipped) but flips canvases; compositing is per
 // pixel, so keep the inputs' kind and orientation.
 return typeof ImageBitmap!=='undefined'&&first instanceof ImageBitmap?createImageBitmap(c):c;
}
let gen=0;
async function sync(C,viewer,on){
 const ds=days(),key=ds[0];
 if(on&&layers.length&&shownFor===key)return;
 const g=++gen;
 for(const l of layers)viewer.imageryLayers.remove(l,true);layers=[];shownFor='';
 if(!on){status('');viewer.scene.requestRender();return;}
 try{
  const map=await colours();if(g!==gen)return;
  const mk=({d,layer})=>new C.UrlTemplateImageryProvider({url:tpl(d,layer),maximumLevel:8,tileWidth:256,tileHeight:256,credit:new C.Credit('Snow cover: NASA GIBS, NOAA-20 and NOAA-21 VIIRS NDSI')});
  const [p,...older]=sources(ds).map(mk);
  const base=p.requestImage.bind(p);
  p.requestImage=(x,y,l,req)=>{const q=base(x,y,l,req);if(!q)return q;
   const rest=older.map(o=>Promise.resolve(o.requestImage(x,y,l)).catch(()=>null));
   return Promise.all([Promise.resolve(q).catch(()=>null),...rest]).then(imgs=>composite(imgs,map));};
  const lay=viewer.imageryLayers.addImageryProvider(p);lay.alpha=.95;layers.push(lay);
  shownFor=key;
  status('Snow cover: NOAA-20 and NOAA-21 VIIRS satellites (observed) · newest clear daytime view of '+ds[2]+' to '+ds[0]+' UTC · brighter = more snow');
 }catch(e){if(g===gen)status(window.EarthStatus?.text?.('Snow cover','NASA GIBS (VIIRS)',e)||'Snow cover unavailable');}
 viewer.scene.requestRender();
}
// {day, sat, ndsi} for the newest view with a snow value at the point, else {day:null} (no snow seen, or no clear view).
// {failed:true} when no source could be read at all (nothing was observed, so no claim is made).
// The day range is fixed once, so the reply names the days actually searched even across UTC midnight.
async function point(lat,lon,pixel){
 const map=await colours(),ds=days();let read=0;
 for(const {d,layer} of sources(ds)){const p=await pixel(tpl(d,layer),lat,lon,8).catch(()=>null);
  if(!p)continue;read++;
  if(p[3]){const v=map.get((p[0]<<16)|(p[1]<<8)|p[2]);if(v!==undefined)return {day:d,sat:layer.includes('NOAA21')?'NOAA-21':'NOAA-20',ndsi:v};}}
 if(!read)return {failed:true};
 return {day:null,ndsi:null,from:ds[2],to:ds[0]};
}
window.EarthSnow={sync,point};
})();
