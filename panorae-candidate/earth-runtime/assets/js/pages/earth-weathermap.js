/* Weather map: NOAA GFS model fields (0.5 degree, 3-hourly) served by PacIOOS ERDDAP: 2 m air
   temperature, mean sea-level pressure or 2 m relative humidity for the nearest 3-hour step. Colours
   are ERDDAP's rendering; the legend shown is ERDDAP's own colour bar for the same field and time,
   so the scale always matches the picture. Labelled as a model forecast. */
(function(){
'use strict';
const BASE='https://pae-paha.pacioos.hawaii.edu/erddap/griddap/ncep_global';
const opt={credentials:'omit',referrerPolicy:'no-referrer'};
const FIELDS={temperature:{v:'tmp2m',bar:'|C|Linear|243|313|',text:'2 m air temperature (243 K = -30 °C, 313 K = 40 °C)'},
 pressure:{v:'prmslmsl',bar:'|C|Linear|97000|104000|',text:'mean sea-level pressure (Pa; 101325 Pa = 1013.25 hPa)'},
 humidity:{v:'rh2m',bar:'|C|Linear|0|100|',text:'2 m relative humidity (%)'}};
const enc=s=>s.replace(/\[/g,'%5B').replace(/\]/g,'%5D').replace(/\|/g,'%7C');
const slot=()=>new Date(Math.round(Date.now()/10800000)*10800000).toISOString().replace('.000','');
let layers=[],shown='',busy=false,timer=null,field='temperature',gen=0;
const status=m=>document.querySelectorAll('.weathermap-status').forEach(e=>{e.textContent=m;e.hidden=!m;});
const legend=src=>document.querySelectorAll('.weathermap-legend').forEach(e=>{if(src)e.src=src;e.hidden=!src;});
const dataUrl=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b);});
function clear(viewer){for(const l of layers)viewer.imageryLayers.remove(l,true);layers=[];shown='';}
// gen changes on every toggle; a request started under an older gen never touches the globe or panel.
async function show(C,viewer){
 const t=slot(),f=FIELDS[field],key=field+'@'+t,g=gen;if(busy||shown===key)return;busy=true;
 let changed=false;
 try{
  const q=enc(f.v+'[('+t+')][(-89.75):(89.75)][(0):(359.5)]'),bar='&.colorBar='+enc(f.bar);
  // The legend is optional: its failure must not hide the map.
  const imgP=fetch(BASE+'.transparentPng?'+q+bar+'&.size='+enc('1440|720'),{...opt,signal:AbortSignal.timeout(30000)});
  const legP=fetch(BASE+'.png?'+q+bar+'&.legend=Only',{...opt,signal:AbortSignal.timeout(30000)}).then(r=>r.ok?r.blob().then(dataUrl):'').catch(()=>'');
  const img=await imgP;
  if(!img.ok)throw Error('weather map '+img.status);
  // The grid runs 0..359.5 E (cell edges -0.25..359.75); cut at 180 E into two Cesium rectangles.
  const bmp=await createImageBitmap(await img.blob()),W=bmp.width,H=bmp.height,cut=Math.round(W*180.25/360);
  const part=(x0,x1)=>{const c=document.createElement('canvas');c.width=x1-x0;c.height=H;c.getContext('2d').drawImage(bmp,x0,0,x1-x0,H,0,0,x1-x0,H);return c.toDataURL('image/png');};
  const credit=new C.Credit('Weather map: NOAA GFS via PacIOOS ERDDAP · valid '+t.slice(0,13).replace('T',' ')+':00 UTC (model forecast)');
  const east=await C.SingleTileImageryProvider.fromUrl(part(0,cut),{rectangle:C.Rectangle.fromDegrees(-0.25,-90,180,90),credit});
  const west=await C.SingleTileImageryProvider.fromUrl(part(cut,W),{rectangle:C.Rectangle.fromDegrees(-180,-90,-0.25,90),credit});
  const leg=await legP;
  if(g!==gen)return;
  if(field+'@'+t!==key){changed=true;return;}
  clear(viewer);
  for(const p of [east,west]){const l=viewer.imageryLayers.addImageryProvider(p);l.alpha=.62;layers.push(l);}
  shown=key;
  legend(leg);
  status('Weather map: NOAA GFS model · '+f.text+' · valid '+t.slice(0,13).replace('T',' ')+':00 UTC (forecast)');
  viewer.scene.requestRender();
 }catch(e){if(g===gen&&!layers.length){status(window.EarthStatus?.text?.('Weather map','NOAA GFS relay',e)||'Weather map unavailable');legend('');}}
 finally{
  busy=false;
  // Only a field switch during the request is followed up at once; failures wait for the interval.
  // (or a toggle off-and-on while it ran: the new 'on' must not wait for the interval).
  if(timer&&(g!==gen||changed||field+'@'+t!==key))setTimeout(()=>void show(C,viewer),0);
 }
}
window.EarthWeatherMap={
 async sync(C,viewer,on){
  if(on&&timer)return;
  gen++;clearInterval(timer);timer=null;
  if(on){timer=setInterval(()=>{if(!document.hidden)void show(C,viewer);},600000);return show(C,viewer);}
  clear(viewer);status('');legend('');viewer.scene.requestRender();
 },
 setField(C,viewer,f){if(!(f in FIELDS)||f===field)return;field=f;shown='';if(timer)void show(C,viewer);},
 FIELDS
};
})();
