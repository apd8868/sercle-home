(function(){
'use strict';
let mode='globe',selected=null;
const globe=document.getElementById('globe-view'),map=document.getElementById('map-view'),frame=document.getElementById('street-frame'),osm=document.getElementById('osm-link');
function showMap(){
  const p=selected||window.EarthView?.center()||{lat:37.7749,lon:-122.4194};
  const lat=Math.max(-80,Math.min(80,p.lat)),lon=((p.lon+540)%360)-180;
  const dx=.055/Math.max(.25,Math.cos(lat*Math.PI/180)),dy=.045;
  const bbox=[lon-dx,lat-dy,lon+dx,lat+dy].map(x=>x.toFixed(5)).join(',');
  frame.src='https://www.openstreetmap.org/export/embed.html?bbox='+encodeURIComponent(bbox)+'&layer=mapnik';
  osm.href='https://www.openstreetmap.org/#map=13/'+lat.toFixed(5)+'/'+lon.toFixed(5);
}
function setMode(m){mode=m;globe.hidden=m!=='globe';map.hidden=m!=='map';document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('selected',b.dataset.mode===m));if(m==='map')showMap();else window.EarthView?.redraw();}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
document.querySelectorAll('[data-layer]').forEach(b=>b.onchange=()=>window.EarthLayerControl.set(b.dataset.layer,b.checked));
document.querySelectorAll('[data-place]').forEach(b=>b.onclick=()=>{const [lat,lon]=b.dataset.place.split(',').map(Number);selected={lat,lon};document.querySelectorAll('[data-place]').forEach(x=>x.classList.toggle('active',x===b));window.EarthView?.location(lat,lon);if(mode==='map')showMap();});
document.querySelector('.explorer-globe').addEventListener('pointerdown',()=>{selected=null;document.querySelectorAll('[data-place]').forEach(x=>x.classList.remove('active'));});
document.getElementById('street-button').onclick=()=>setMode('map');
})();
