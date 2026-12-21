/* Vector labels are rendered locally rather than baked into map images. */
import {Map,NavigationControl,setWorkerUrl} from '../../vendor/maplibre/maplibre-gl.mjs';
setWorkerUrl(new URL('../../vendor/maplibre/maplibre-gl-worker.mjs',import.meta.url).href);
const container=document.getElementById('vector-map'),frame=document.getElementById('street-frame'),note=document.getElementById('map-language-note');
const style='https://tiles.openfreemap.org/styles/liberty';
let map,loaded=false,watchdog,report,originals=new globalThis.Map();
function localize(map,originals,loaded){
 if(!map?.isStyleLoaded()&&!loaded)return;
 const lang=window.EarthLocale?.language()||'en';
 const keys={'zh-CN':['name:zh-Hans','name:zh','name_zh'],'zh-TW':['name:zh-Hant','name:zh','name_zh'],zh:['name:zh-Hans','name:zh','name_zh'],en:['name:en','name_en'],ja:['name:ja','name_ja'],ko:['name:ko','name_ko'],es:['name:es','name_es'],fr:['name:fr','name_fr']}[lang]||['name:'+lang,'name_'+lang];
 for(const layer of map.getStyle().layers||[]){
  if(layer.type!=='symbol'||!layer.layout?.['text-field'])continue;
  const initial=originals.get(layer.id)||layer.layout['text-field'];
  originals.set(layer.id,initial);
  if(!JSON.stringify(initial).match(/\bname(?:[_:]\w+)?\b/))continue;
  map.setLayoutProperty(layer.id,'text-field',['coalesce',...keys.map(k=>['get',k]),['get','name'],['get','name_en']]);
 }
}
function fail(){clearTimeout(watchdog);if(map){map.remove();map=null;}loaded=false;container.hidden=true;frame.hidden=false;note.dataset.i18n='mapFallback';window.EarthLocale?.apply();}
function open(lat,lon,onMove){
 report=onMove;
 if(map){container.hidden=false;frame.hidden=true;map.resize();map.jumpTo({center:[lon,lat],zoom:15});return;}
 container.hidden=false;frame.hidden=true;
 note.dataset.i18n='mapNames';window.EarthLocale?.apply();
 try{
 map=new Map({container,style,center:[lon,lat],zoom:15,maxZoom:19,localIdeographFontFamily:'sans-serif',attributionControl:true});
 map.addControl(new NavigationControl(),'top-right');
 map.on('load',()=>{loaded=true;clearTimeout(watchdog);localize(map,originals,loaded);});
 map.on('moveend',()=>{const p=map.getCenter();report?.(p.lat,p.lng);});
 watchdog=setTimeout(()=>{if(!loaded)fail();},20000);
 }catch(e){console.warn('Vector map unavailable',e.message);fail();}
}
document.addEventListener('earth-language-change',()=>localize(map,originals,loaded));
window.EarthVectorMap={open,ready:()=>loaded};
document.dispatchEvent(new Event('earth-vector-ready'));

// The original globe owns wheel, pinch, pan and zoom. This auxiliary pass draws
// only roads, boundaries and names, transparent over the satellite surface, at
// the globe's ground resolution and only while the view looks straight down.
function roadsOnly(map){
 for(const layer of map.getStyle().layers||[]){
  const src=layer['source-layer']||'';
  const keep=layer.type==='symbol'?src!=='poi'&&src!=='housenumber'&&src!=='aerodrome_label':layer.type==='line'&&/^(transportation|boundary)$/.test(src);
  if(!keep)map.setLayoutProperty(layer.id,'visibility','none');
  else if(layer.type==='line')map.setPaintProperty(layer.id,'line-opacity',/casing|outline/.test(layer.id)?.25:.5);
 }
}
const detail=document.getElementById('globe-detail');
const wrap=document.getElementById('globe-view');
const names=new globalThis.Map();
let roads,ready=false,last='',wanted=false,retryAt=0,timer;
function reveal(){
 const visible=ready&&wanted;
 const status=document.getElementById('earth-engine-status');
 const key=wanted&&!ready?(roads?'engineLoading':'mapFallback'):'engineReady';
 if(status.dataset.i18n!==key){
  status.dataset.i18n=key;
  status.textContent=window.EarthLocale?.t(key)||key;
 }
 detail.classList.toggle('is-visible',visible);
 wrap.classList.toggle('with-detail',visible);
}
function discard(){
 clearTimeout(timer);
 const old=roads;
 roads=null;ready=false;last='';names.clear();
 reveal();old?.remove();detail.hidden=true;
 retryAt=performance.now()+15000;
}
function syncDetail({lat,lon,metersPerPixel,bearing=0,enabled=true}){
 const scale=40075016.686*Math.cos(lat*Math.PI/180)/(512*metersPerPixel);
 const zoom=Math.min(19,Math.log2(scale));
 wanted=enabled&&Number.isFinite(zoom)&&zoom>=11&&Math.abs(lat)<85;
 if(!wanted||wrap.hidden){if(roads||last||retryAt)reveal();return;}
 const key=[lat,lon,zoom,bearing,wrap.clientWidth,wrap.clientHeight].join('/');
 if(key===last){if(ready&&!wrap.classList.contains("with-detail"))reveal();return;}
 const camera={center:[lon,lat],zoom,bearing};
 if(!roads){
  if(performance.now()<retryAt)return;
  detail.hidden=false;
  try{
   const instance=new Map({container:detail,style,...camera,interactive:false,
    attributionControl:true,localIdeographFontFamily:'sans-serif',maxZoom:19});
   roads=instance;
   timer=setTimeout(()=>{if(roads===instance&&!ready)discard();},20000);
   instance.on('error',event=>{
    if(roads===instance&&!ready&&!event.sourceId&&!event.tile)queueMicrotask(()=>{if(roads===instance&&!ready)discard();});
   });
   instance.once('load',()=>{
    if(roads!==instance)return;
    clearTimeout(timer);ready=true;
    roadsOnly(instance);localize(instance,names,true);reveal();
   });
   instance.on('webglcontextlost',()=>{if(roads===instance)discard();});
  }catch{discard();return;}
 }else{
  if(roads.getContainer().clientWidth!==roads.getCanvas().clientWidth||roads.getContainer().clientHeight!==roads.getCanvas().clientHeight)roads.resize();
  roads.jumpTo(camera);
 }
 last=key;reveal();
}
document.addEventListener('earth-language-change',()=>{if(ready)localize(roads,names,true);});
window.EarthVectorMap.syncDetail=syncDetail;
window.EarthView?.redraw();
