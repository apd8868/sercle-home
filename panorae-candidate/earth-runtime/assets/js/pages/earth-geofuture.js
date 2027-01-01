/* Future Earth, geological part (bundled in assets/data/earth/geo-future/, built by build_plates_ocean.py):
   - platemotion: present-day plate velocities of the MULLER2019 plate model (Mueller et al. 2019, CC BY 4.0) from the
     GPlates Web Service (1 degree grid, mm/yr, snapshot). Arrows every 6 degrees show the distance a point would move in
     5 Myr at today's rate; colour by speed. Click: velocity, direction and plate at the nearest 1 degree node.
   - oceanbasins: present-day ocean floor age and full spreading rate (Seton et al. 2020, CC BY 4.0). Young crust at
     the ridges where basins open; the oldest crust is consumed at trenches. Click: age and spreading rate (0.5 deg).
   Both are present-day model data that future scenarios start from, not forecasts. */
(function(){
'use strict';
const B='assets/data/earth/geo-future/';
let metaP=null,velP=null,seaP=null,arrows=null,ageLayer=null,ctx=null;
const get=(u,t)=>fetch(B+u,{signal:AbortSignal.timeout(t||30000)}).then(r=>{if(!r.ok)throw Error(u+' '+r.status);return u.endsWith('.json')?r.json():r.arrayBuffer();});
const meta=()=>metaP||(metaP=get('plates-ocean.json').catch(e=>{metaP=null;throw e;}));
const vel=()=>velP||(velP=get('plates-vel.i32').then(b=>new Int32Array(b)).catch(e=>{velP=null;throw e;}));
const sea=()=>seaP||(seaP=get('seafloor.i16').then(b=>new Int16Array(b)).catch(e=>{seaP=null;throw e;}));
const isOn=k=>!!window.EarthLayerControl?.isOn(k);
const node=(V,lat,lon)=>{const r=Math.max(0,Math.min(180,Math.round(90-lat))),c=((Math.round(lon+180)%360)+360)%360,i=(r*360+c)*3;return {ve:V[i]/10,vn:V[i+1]/10,pid:V[i+2],lat:90-r,lon:c-180};};
const spd=n=>Math.hypot(n.ve,n.vn),az=n=>((Math.atan2(n.ve,n.vn)*180/Math.PI)+360)%360;
const SPD=[[0,'#5ac8fa'],[20,'#7ee081'],[40,'#ffd166'],[60,'#ff9f43'],[80,'#ff5a5a']];
const scol=(C,s)=>C.Color.fromCssColorString(SPD.reduce((c,x)=>s>=x[0]?x[1]:c,SPD[0][1]));
async function drawArrows(C,viewer){
 const stat=m=>window.EarthStatus?.set('platemotion-status',m);
 if(!isOn('platemotion')){if(arrows){viewer.scene.primitives.remove(arrows);arrows=null;}stat('');return;}
 if(arrows)return;
 try{const [m,V]=await Promise.all([meta(),vel()]);if(!isOn('platemotion')||arrows)return;
  const inst=[];let n=0,max=0,maxN=null;const speeds=[];
  for(let lat=-78;lat<=78;lat+=6)for(let lon=-180;lon<180;lon+=6){const p=node(V,lat,lon),s=spd(p);if(!(s>0.5))continue;speeds.push(s);if(s>max){max=s;maxN=p;}
   const km=s*5,dlat=p.vn*5/111.2,dlon=p.ve*5/(111.2*Math.max(0.2,Math.cos(lat*Math.PI/180)));   // mm/yr * 5 Myr = km
   const lat2=lat+dlat,lon2=lon+dlon,col=scol(C,s),ang=Math.atan2(dlat,dlon),h=Math.min(1.2,0.35*Math.hypot(dlat,dlon)),a1=ang+2.6,a2=ang-2.6;
   const mk=pos=>new C.GeometryInstance({geometry:new C.PolylineGeometry({positions:C.Cartesian3.fromDegreesArray(pos),width:2,vertexFormat:C.PolylineColorAppearance.VERTEX_FORMAT,arcType:C.ArcType.GEODESIC}),attributes:{color:C.ColorGeometryInstanceAttribute.fromColor(col)}});
   inst.push(mk([lon,lat,lon2,lat2]),mk([lon2,lat2,lon2+h*Math.cos(a1),lat2+h*Math.sin(a1)]),mk([lon2,lat2,lon2+h*Math.cos(a2),lat2+h*Math.sin(a2)]));n++;}
  arrows=viewer.scene.primitives.add(new C.Primitive({geometryInstances:inst,appearance:new C.PolylineColorAppearance({translucent:false}),asynchronous:false}));viewer.scene.requestRender();
  speeds.sort((a,b)=>a-b);const nm=id=>m.velocity.names[String(id)]||'plate ID '+id;
  stat('Plate motion today: '+n+' arrows (every 6°), each the distance moved in 5 Myr at the present rate; median '+speeds[speeds.length>>1].toFixed(0)+' mm/yr, fastest '+max.toFixed(0)+' mm/yr ('+nm(maxN.pid)+' near '+maxN.lat+'°, '+maxN.lon+'°) · colour: blue <20, green 20–40, yellow 40–60, orange 60–80, red >80 mm/yr · MULLER2019 plate model (Müller et al. 2019, CC BY 4.0) via GPlates Web Service, model reference frame · click for the local velocity');}
 catch(e){window.EarthStatus?.fail('platemotion-status','Plate motion','plates-vel.i32',e);}
}
async function drawAge(C,viewer){
 const stat=m=>window.EarthStatus?.set('oceanbasins-status',m);
 if(!isOn('oceanbasins')){if(ageLayer){viewer.imageryLayers.remove(ageLayer,true);ageLayer=null;}stat('');return;}
 if(ageLayer)return;
 try{const m=await meta();if(!isOn('oceanbasins')||ageLayer)return;
  ageLayer=viewer.imageryLayers.addImageryProvider(new C.SingleTileImageryProvider({url:B+'seafloor-age.png',tileWidth:1800,tileHeight:900,rectangle:C.Rectangle.fromDegrees(-180,-90,180,90)}));viewer.scene.requestRender();
  const s=m.seafloor;stat('Ocean basins today: ocean floor age, red 0 Ma at spreading ridges (basins opening) → yellow 40 → green 60–90 → blue 120–160 → purple 200+ Ma next to trenches and passive margins; mean '+s.mean_age_Ma+' Ma, oldest '+s.max_age_Ma+' Ma (eastern Mediterranean); '+Math.round(s.ocean_fraction_with_age*100)+' % of the surface has an age · Seton et al. 2020, CC BY 4.0 · click for age and full spreading rate');}
 catch(e){window.EarthStatus?.fail('oceanbasins-status','Ocean basins','seafloor-age.png',e);}
}
async function at(lat,lon){
 const out={};
 if(isOn('platemotion')){const [m,V]=await Promise.all([meta(),vel()]),p=node(V,lat,lon);out.plate={speed:+spd(p).toFixed(1),azimuth:Math.round(az(p)),ve:p.ve,vn:p.vn,plate:m.velocity.names[String(p.pid)]||null,pid:p.pid,node:[p.lat,p.lon]};}
 if(isOn('oceanbasins')){const S=await sea(),r=Math.max(0,Math.min(359,Math.floor((90-lat)*2))),c=Math.max(0,Math.min(719,Math.floor((lon+180)*2))),i=(r*720+c)*2;
  out.ocean={age:S[i]===-32768?null:S[i]/10,rate:S[i+1]===-32768?null:S[i+1]/10,cell:[90-(r+0.5)/2,-180+(c+0.5)/2]};}
 return out;
}
function sync(C,viewer,on){ctx={C,viewer};void drawArrows(C,viewer);void drawAge(C,viewer);}
window.EarthGeoFuture={sync,at,shown:k=>k==='platemotion'?!!arrows:k==='oceanbasins'?!!ageLayer:false};
})();
