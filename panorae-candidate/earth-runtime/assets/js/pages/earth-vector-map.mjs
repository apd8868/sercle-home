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
function open(lat,lon,onMove,zoom=15){
 report=onMove;
 if(map){container.hidden=false;frame.hidden=true;map.resize();map.jumpTo({center:[lon,lat],zoom});return;}
 container.hidden=false;frame.hidden=true;
 note.dataset.i18n='mapNames';window.EarthLocale?.apply();
 try{
 map=new Map({container,style,center:[lon,lat],zoom,maxZoom:19,localIdeographFontFamily:'sans-serif',attributionControl:true});
 map.addControl(new NavigationControl(),'top-right');
 map.on('load',()=>{loaded=true;clearTimeout(watchdog);localize(map,originals,loaded);});
 map.on('moveend',()=>{const p=map.getCenter();report?.(p.lat,p.lng,map.getZoom());});
 watchdog=setTimeout(()=>{if(!loaded)fail();},20000);
 }catch(e){console.warn('Vector map unavailable',e.message);fail();}
}
document.addEventListener('earth-language-change',()=>localize(map,originals,loaded));
window.EarthVectorMap={open,ready:()=>loaded,position:()=>{if(!map)return;const p=map.getCenter();return {lat:p.lat,lon:p.lng,zoom:map.getZoom()}},zoomBy:n=>map?.zoomTo(map.getZoom()+n),reset:()=>map?.jumpTo({zoom:15,pitch:0,bearing:0})};
document.dispatchEvent(new Event('earth-vector-ready'));
