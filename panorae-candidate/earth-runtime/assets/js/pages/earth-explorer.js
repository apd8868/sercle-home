(function(){
'use strict';
let mode='globe',selected=null;
const globe=document.getElementById('globe-view'),map=document.getElementById('map-view'),frame=document.getElementById('street-frame'),osm=document.getElementById('osm-link');
const picker=document.getElementById('place-select'),readout=document.getElementById('geo-readout');
const places=window.EarthGeography?.places||[];
const t=(key)=>window.EarthLocale?.t(key)||key;
const current=()=>selected||window.EarthView?.center()||{lat:37.7749,lon:-122.4194};
function updateMapLinks(lat,lon){
  osm.href='https://www.openstreetmap.org/#map=16/'+lat.toFixed(5)+'/'+lon.toFixed(5);
  window.EarthMapLinks?.update(lat,lon);
}
let mapPoint,origin,returning;
function showMap(p=mapPoint||current(),fallbackOnly=false){
  const lat=Math.max(-80,Math.min(80,p.lat)),lon=((p.lon+540)%360)-180;
  const zoom=p.zoom??15;
  mapPoint={lat,lon,zoom};
  const dy=Math.min(80,.009*2**(15-zoom)),dx=Math.min(179,dy*1.33/Math.max(.25,Math.cos(lat*Math.PI/180)));
  const bbox=[Math.max(-180,lon-dx),Math.max(-85,lat-dy),Math.min(180,lon+dx),Math.min(85,lat+dy)].map(x=>x.toFixed(5)).join(',');
  frame.src='https://www.openstreetmap.org/export/embed.html?bbox='+encodeURIComponent(bbox)+'&layer=mapnik';
  updateMapLinks(lat,lon);
  if(fallbackOnly)return;
  window.EarthVectorMap?.open(lat,lon,(lat,lon,zoom)=>{
   if(mode!=='map')return;
   mapPoint={lat,lon:((lon+540)%360)-180,zoom};updateMapLinks(lat,mapPoint.lon);
  },zoom);
}
document.addEventListener('earth-vector-ready',()=>{if(mode==='map')showMap();});
// Parent toolbar delegates to the same viewport even when WebGL vector tiles failed.
window.EarthStreetControl=n=>{
 if(mode!=='map'||!mapPoint)return;
 const m=window.EarthVectorMap;
 if(m?.position?.()){if(n)m.zoomBy(n);else m.reset();return}
 const zoom=n?Math.min(19,Math.max(1,mapPoint.zoom+n)):15;
 showMap({...mapPoint,zoom},true);
};
function go3D(p){
 const v=window.EarthView;
 if(!v?.native&&window.frameElement?.dataset.basic==='true'){v?.location(p.lat,p.lon);return}
 if(!v?.native){returning=p;return}
 const h=Math.max(130,Math.min(35e6,1600*Math.pow(2,15-p.zoom)*Math.cos(p.lat*Math.PI/180)));
 if(h<3000)v.street(p.lat,p.lon,h);else v.location(p.lat,p.lon,h);
}
document.addEventListener('panorae-ready',()=>{if(returning&&mode==='globe')go3D(returning);returning=null});
function setMode(m){
 if(mode===m)return;
 // Pick while the old canvas still has dimensions.
 if(m==='map'){
  const p=current(),h=window.EarthView?.altitude||11500000;
  const zoom=selected?15:Math.max(1,Math.min(19,15+Math.log2(1600*Math.cos(p.lat*Math.PI/180)/h)));
  origin=mapPoint={lat:Math.max(-80,Math.min(80,p.lat)),lon:p.lon,zoom};
 }else{
  const p=window.EarthVectorMap?.position?.();
  if(p)mapPoint={...p,lon:((p.lon+540)%360)-180};
 }
 mode=m;globe.hidden=m!=='globe';map.hidden=m!=='map';
 document.querySelectorAll('[data-mode]').forEach(b=>{b.classList.toggle('selected',b.dataset.mode===m);b.setAttribute('aria-pressed',String(b.dataset.mode===m))});
 if(m==='map')showMap(mapPoint);
 else{
  window.EarthView?.redraw();
  if(mapPoint&&(!origin||Math.abs(mapPoint.lat-origin.lat)>.00001||Math.abs(mapPoint.lon-origin.lon)>.00001||Math.abs(mapPoint.zoom-origin.zoom)>.01)){
   clearSelected();go3D(mapPoint)
  }
 }
}
function altitudeText(m){return m>=1e4?Math.round(m/1000).toLocaleString()+' km':m>=1000?(m/1000).toFixed(1)+' km':Math.round(m)+' m';}
function updateReadout(){if(mode!=='globe'||!window.EarthView)return;const {lat,lon}=window.EarthView.center();const alt=window.EarthView.altitude;readout.textContent=(window.EarthView.stage?t(window.EarthView.stage())+'  ·  ':'')+t('latitude')+' '+lat.toFixed(4)+'°  ·  '+t('longitude')+' '+lon.toFixed(4)+'°'+(alt?'  ·  '+t('altitude')+' '+altitudeText(alt):'');}
function choose(place,button=null){
  selected={lat:place.lat,lon:place.lon};
  picker.value=place.id||'';
  document.querySelectorAll('[data-place]').forEach(x=>x.classList.toggle('active',x===button));
  if(mode==='map'){origin=null;showMap({...selected,zoom:15})}
  else if(['city','capital'].includes(place.kind)||button)go3D({...selected,zoom:15});
  else window.EarthView?.location(place.lat,place.lon,place.cameraHeight);
  updateReadout();
}
for(const p of places){const option=document.createElement('option');option.value=p.id;option.dataset.placeName=p.name;option.textContent=p.name;picker.append(option);}
picker.onchange=()=>{const place=places.find(x=>x.id===picker.value);if(place)choose(place);};
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
document.querySelectorAll('[data-layer]').forEach(b=>b.onchange=()=>window.EarthLayerControl.set(b.dataset.layer,b.checked));
document.querySelectorAll('[data-place]').forEach(b=>{
  b.dataset.placeName=b.textContent;
  b.onclick=()=>{const [lat,lon]=b.dataset.place.split(',').map(Number);const p=places.find(x=>x.name===b.dataset.placeName)||{lat,lon};choose(p,b);};
});
function clearSelected(){selected=null;picker.value='';document.querySelectorAll('[data-place]').forEach(x=>x.classList.remove('active'));}
document.querySelector('.explorer-globe').addEventListener('pointerdown',clearSelected);
document.getElementById('cesium-globe')?.addEventListener('pointerdown',clearSelected);
document.getElementById('cesium-globe')?.addEventListener('wheel',clearSelected,{passive:true});
document.querySelectorAll('[data-reset],[data-auto]').forEach(b=>b.addEventListener('click',clearSelected));
document.getElementById('street-button').onclick=()=>{
  if(mode==='map'){
   const p=window.EarthVectorMap?.position?.()||mapPoint;
   const target={...p,zoom:Math.max(16,p.zoom)};origin=mapPoint=p;
   setMode('globe');clearSelected();go3D(target);
   document.dispatchEvent(new CustomEvent('panorae-view',{detail:'globe'}));return;
  }
  const p=current();
  if(mode==='globe'&&window.EarthView?.street)window.EarthView.street(p.lat,p.lon);
  else if(mode==='globe'&&window.EarthView?.native)window.EarthView.location(p.lat,p.lon,1800);
  else setMode('map');
};
document.addEventListener('earth-language-change',()=>{updateReadout();window.EarthView?.redraw();});
window.EarthLocale?.apply();updateReadout();setInterval(()=>{if(!document.hidden)updateReadout();},500);
})();
