/* Optional user-initiated external map navigation. No SDK, API key, fetch or embedded Google resource. */
(function(){
'use strict';
function update(lat,lon){
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return;
 const point=encodeURIComponent(lat.toFixed(5)+','+lon.toFixed(5));
 const base='https://www.google.com/maps/@?api=1&';
 document.getElementById('pano-link').href=base+'map_action=pano&viewpoint='+point;
 document.getElementById('satellite-link').href=base+'map_action=map&center='+point+'&zoom=16&basemap=satellite';
}
window.EarthMapLinks={update};
})();
