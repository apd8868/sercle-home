/* Ocean: NASA JPL MUR sea surface temperature and sea-ice concentration (GHRSST Level 4, a daily
   gap-free analysis of satellite and in-situ data at about 1 km, via NASA GIBS; public). Each day's
   analysis appears about one day later, so the layer is a daily analysis, never real time. */
(function(){
'use strict';
const GIBS='https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/';
const SST='GHRSST_L4_MUR_Sea_Surface_Temperature',ICE='GHRSST_L4_MUR_Sea_Ice_Concentration';
const CM='https://gibs.earthdata.nasa.gov/colormaps/v1.3/';
const opt={credentials:'omit',referrerPolicy:'no-referrer'};
const get=(u,type='text')=>fetch(u,{...opt,signal:AbortSignal.timeout(20000)}).then(r=>r.ok?r[type]():Promise.reject(Error(String(r.status))));
const tpl=(id,day)=>GIBS+id+'/default/'+day+'/GoogleMapsCompatible_Level7/{z}/{y}/{x}.png';
let dayP=null,mapsP=null;
// Newest day published for both layers (DescribeDomains end date).
function day(){
 if(!dayP)dayP=(async()=>{
  const to=new Date().toISOString().slice(0,10),from=new Date(Date.now()-10*86400000).toISOString().slice(0,10);
  const ends=await Promise.all([SST,ICE].map(async id=>{const x=await get(GIBS+'1.0.0/'+id+'/default/GoogleMapsCompatible_Level7/all/'+from+'--'+to+'.xml');const m=[...x.matchAll(/<Domain>[^<]*?\/(\d{4}-\d\d-\d\d)[^<]*<\/Domain>/g)].map(m=>m[1]).sort();if(!m.length)throw Error('no dates');return m.pop();}));
  return ends.sort()[0];
 })().catch(e=>{dayP=null;throw e;});
 return dayP;
}
function maps(){
 const K=window.EarthCloudsCore;
 if(!mapsP)mapsP=Promise.all([get(CM+'GHRSST_Sea_Surface_Temperature.xml').then(x=>K.parseRangeColormap(x,'Sea Surface Temperature')),get(CM+'GHRSST_Sea_Ice_Concentration.xml').then(x=>K.parseRangeColormap(x,'Sea Ice Concentration'))]).then(([sst,ice])=>({sst,ice})).catch(e=>{mapsP=null;throw e;});
 return mapsP;
}
// Sea ice drawn white where concentration is at least 15 % (the usual ice-edge threshold).
async function whiten(img,ice){
 const K=window.EarthCloudsCore,c=document.createElement('canvas');c.width=img.width;c.height=img.height;
 const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
 const im=ctx.getImageData(0,0,c.width,c.height),d=im.data;
 for(let i=0;i<d.length;i+=4){
  const v=d[i+3]?K.valueFromPixel(ice,d[i],d[i+1],d[i+2]):NaN;
  d[i]=d[i+1]=d[i+2]=246;d[i+3]=Number.isFinite(v)&&v>=15?Math.round(255*(.35+.6*Math.min(1,(v-15)/70))):0;
 }
 ctx.putImageData(im,0,0);
 return typeof ImageBitmap!=='undefined'&&img instanceof ImageBitmap?createImageBitmap(c):c;
}
window.EarthOcean={
 day,
 async providers(C){
  const [d,m]=await Promise.all([day(),maps()]);
  const credit=new C.Credit('Sea temperature and ice: NASA JPL MUR GHRSST L4 via NASA GIBS · '+d+' (daily analysis)');
  const sst=new C.UrlTemplateImageryProvider({url:tpl(SST,d),tilingScheme:new C.WebMercatorTilingScheme(),maximumLevel:7,credit});
  const ice=new C.UrlTemplateImageryProvider({url:tpl(ICE,d),tilingScheme:new C.WebMercatorTilingScheme(),maximumLevel:7,credit});
  const base=ice.requestImage.bind(ice);
  ice.requestImage=(x,y,l,r)=>{const p=base(x,y,l,r);return p&&p.then(img=>whiten(img,m.ice));};
  return {day:d,sst,ice};
 },
 // Values at a point from the same tiles (z7, no interpolation): {day, sst degC|null, ice %|null}.
 async point(lat,lon,pixel){
  const [d,m]=await Promise.all([day(),maps()]),K=window.EarthCloudsCore;
  const [a,b]=await Promise.all([pixel(tpl(SST,d),lat,lon,7),pixel(tpl(ICE,d),lat,lon,7)]);
  const val=(p,e)=>p&&p[3]?K.valueFromPixel(e,p[0],p[1],p[2]):NaN;
  const sst=val(a,m.sst),ice=val(b,m.ice);
  if(!Number.isFinite(sst)&&!Number.isFinite(ice))return null;
  return {day:d,sst:Number.isFinite(sst)?sst:null,ice:Number.isFinite(ice)?ice:null};
 }
};
})();
