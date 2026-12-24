/* Lightning: real flashes from the NOAA GOES-East and GOES-West Geostationary Lightning Mapper (GLM),
   last 10 minutes, read through the site's relay (/api/earth-lightning, CDN-cached 5 minutes).
   Coverage is what the two satellites see: about 55 degrees of arc around 75.2 W and 137.0 W (the
   Americas, Atlantic, eastern and central Pacific). The dashed circles mark it; outside them the page
   says "outside coverage", never "no lightning". Colour = age of the 20-second file the flash is in. */
(function(){
'use strict';
const SUBS=[-75.2,-137.0],REACH=55;
let data=null,loaded=0,pending=null,points=null,rim=null,timer=null,viewerRef=null,Cref=null;
const status=m=>document.querySelectorAll('.lightning-status').forEach(e=>{e.textContent=m;e.hidden=!m;});
async function load(force){
 if(data&&!force&&Date.now()-loaded<150000)return data;
 if(!pending)pending=fetch('/api/earth-lightning',{credentials:'omit',signal:AbortSignal.timeout(30000)}).then(async r=>{if(!r.ok)throw Error('lightning '+r.status);const j=await r.json();if(!Array.isArray(j.flashes))throw Error('lightning shape');data=j;loaded=Date.now();return j;}).finally(()=>{pending=null;});
 return pending;
}
const R=Math.PI/180;
const angle=(lat,lon,slon)=>Math.acos(Math.max(-1,Math.min(1,Math.cos(lat*R)*Math.cos((lon-slon)*R))))/R;
const covered=(lat,lon)=>SUBS.some(s=>angle(lat,lon,s)<=REACH);
function circle(C,slon){
 const pts=[];for(let b=0;b<=360;b+=3){const d=REACH*R,br=b*R,la=Math.asin(Math.sin(d)*Math.cos(br)),lo=slon*R+Math.atan2(Math.sin(br)*Math.sin(d),Math.cos(d));pts.push(C.Cartesian3.fromRadians(lo,la,2000));}
 return pts;
}
function draw(C,viewer,j){
 if(points)viewer.scene.primitives.remove(points);
 points=viewer.scene.primitives.add(new C.PointPrimitiveCollection());
 const now=Date.parse(j.retrieved)/1000;let n2=0;
 for(const [lat,lon,t] of j.flashes){const age=(now-t)/60;if(age<2)n2++;
  points.add({position:C.Cartesian3.fromDegrees(lon,lat,3000),pixelSize:age<2?6:age<5?5:4,color:C.Color.fromCssColorString(age<2?'#ffffff':age<5?'#ffe14d':'#ff8a2b'),outlineColor:C.Color.fromCssColorString('#ff5a00').withAlpha(.5),outlineWidth:age<2?2:0,disableDepthTestDistance:Number.POSITIVE_INFINITY});}
 if(!rim){rim=viewer.scene.primitives.add(new C.PolylineCollection());for(const s of SUBS)rim.add({positions:circle(C,s),width:1.5,material:C.Material.fromType('PolylineDash',{color:C.Color.fromCssColorString('#ffe14d').withAlpha(.55),dashLength:12})});}
 const miss=j.missingFiles?' · '+j.missingFiles+' of '+(j.satellites[18].expected+j.satellites[19].expected)+' files unavailable':'';
 status('Lightning: NOAA GOES-East/West GLM · '+j.flashes.length+' flashes '+(j.from||'').slice(11,16)+'–'+(j.to||'').slice(11,16)+' UTC ('+n2+' in the last 2 min) · white < 2 min, yellow < 5 min, orange < 10 min'+miss+' · coverage only inside the dashed circles (Americas, Atlantic, eastern and central Pacific); Europe, most of Africa, Asia and Australia are not covered');
 viewer.scene.requestRender();
}
async function refresh(force){
 try{const j=await load(force);if(timer&&viewerRef)draw(Cref,viewerRef,j);}catch(_){if(timer)status('Lightning (GOES GLM) unavailable');}
}
async function sync(C,viewer,on){
 Cref=C;viewerRef=viewer;
 if(!on){clearInterval(timer);timer=null;for(const p of [points,rim])if(p)viewer.scene.primitives.remove(p);points=rim=null;status('');viewer.scene.requestRender();return;}
 if(timer)return;
 timer=setInterval(()=>{if(!document.hidden)void refresh(true);},150000);
 status('Lightning: loading NOAA GOES GLM flashes…');
 await refresh(false);
}
// Flashes within km of a point in the loaded 10-minute window: {covered,count,latest(ISO)|null,from,to}.
async function near(lat,lon,km=25){
 const j=await load(false);
 if(!covered(lat,lon))return {covered:false,from:j.from,to:j.to};
 let n=0,latest=0;const r=km/111.2;
 for(const [a,o,t] of j.flashes){if(Math.abs(a-lat)>r)continue;const x=Math.sin((a-lat)*R/2)**2+Math.cos(lat*R)*Math.cos(a*R)*Math.sin((o-lon)*R/2)**2;if(12742*Math.asin(Math.sqrt(x))<=km){n++;if(t>latest)latest=t;}}
 return {covered:true,count:n,latest:latest?new Date(latest*1000).toISOString().slice(0,19)+'Z':null,from:j.from,to:j.to};
}
window.EarthLightning={sync,near,covered};
})();
