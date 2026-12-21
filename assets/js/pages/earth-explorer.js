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
function showMap(){
  const p=current();
  const lat=Math.max(-80,Math.min(80,p.lat)),lon=((p.lon+540)%360)-180;
  const dx=.012/Math.max(.25,Math.cos(lat*Math.PI/180)),dy=.009;
  const bbox=[lon-dx,lat-dy,lon+dx,lat+dy].map(x=>x.toFixed(5)).join(',');
  frame.src='https://www.openstreetmap.org/export/embed.html?bbox='+encodeURIComponent(bbox)+'&layer=mapnik';
  updateMapLinks(lat,lon);
  window.EarthVectorMap?.open(lat,lon,updateMapLinks);
}
document.addEventListener('earth-vector-ready',()=>{if(mode==='map')showMap();});
function setMode(m){mode=m;globe.hidden=m!=='globe';map.hidden=m!=='map';document.querySelectorAll('[data-mode]').forEach(b=>{b.classList.toggle('selected',b.dataset.mode===m);b.setAttribute('aria-pressed',String(b.dataset.mode===m));});if(m==='map')showMap();else window.EarthView?.redraw();}
function altitudeText(m){return m>=1e4?Math.round(m/1000).toLocaleString()+' km':m>=1000?(m/1000).toFixed(1)+' km':Math.round(m)+' m';}
function updateReadout(){if(mode!=='globe'||!window.EarthView)return;const {lat,lon}=window.EarthView.center();const alt=window.EarthView.altitude;readout.textContent=(window.EarthView.stage?t(window.EarthView.stage())+'  ·  ':'')+t('latitude')+' '+lat.toFixed(4)+'°  ·  '+t('longitude')+' '+lon.toFixed(4)+'°'+(alt?'  ·  '+t('altitude')+' '+altitudeText(alt):'');}
function choose(place,button=null){
  selected={lat:place.lat,lon:place.lon};
  picker.value=place.id||'';
  document.querySelectorAll('[data-place]').forEach(x=>x.classList.toggle('active',x===button));
  window.EarthView?.location(place.lat,place.lon,place.cameraHeight);
  if(place.cameraHeight&&!window.EarthView?.native)window.EarthView?.zoomTo(2.25);
  if(mode==='map')showMap();updateReadout();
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
  const p=current();
  if(mode==='globe'&&window.EarthView?.street)window.EarthView.street(p.lat,p.lon);
  else if(mode==='globe'&&window.EarthView?.native)window.EarthView.location(p.lat,p.lon,1800);
  else setMode('map');
};
document.addEventListener('earth-language-change',()=>{updateReadout();window.EarthView?.redraw();});
window.EarthLocale?.apply();updateReadout();setInterval(()=>{if(!document.hidden)updateReadout();},500);
})();
