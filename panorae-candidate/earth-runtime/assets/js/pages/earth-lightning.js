/* Lightning: real flashes from the NOAA GOES-East and GOES-West Geostationary Lightning Mapper (GLM),
   last 10 minutes, read through the site's relay (/api/earth-lightning, CDN-cached 5 minutes).
   Coverage is what the two satellites see: about 55 degrees of arc around 75.2 W and 137.0 W (the
   Americas, Atlantic, eastern and central Pacific). The dashed circles mark it; outside them the page
   says "outside coverage", never "no lightning". Colour = age of the 20-second file the flash is in.
   Europe, Africa and the western Indian Ocean: EUMETSAT MTG-I Lightning Imager Level 2 Accumulated Flash Area
   (EUMETView layer mtg_fd:li_afa; each image is a 5-minute accumulation of ten 30-second products, colour =
   flashes per 5 min, 1 to 20+; EUMETSAT Data Store rights: no conditions), the two newest images, so the same
   10 minutes as GLM; drawn as a raster (no single flash times), with its own dashed circle around 0 E. */
(function(){
'use strict';
const SUBS=[-75.2,-137.0],REACH=55;
const EUMV='https://view.eumetsat.int/geoserver/',LI_LAYER='mtg_fd:li_afa',LI_SUB=0;
let liLayers=[],liTime=null,liFailed=false,liRim=null,glmText='',liGen=0;
// Newest time in a WMS time dimension: comma list of times and/or start/end/period ranges (GeoServer splits
// the archive into one range per gap), items trimmed; the latest end wins.
const newestTime=v=>{let best=null;for(const item of String(v).split(',')){const x=item.trim(),end=(x.includes('/')?x.split('/')[1]:x).trim();if(/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(end)&&Number.isFinite(Date.parse(end))&&(!best||Date.parse(end)>Date.parse(best)))best=end;}return best;};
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
  window.EarthHorizon(viewer).point(points,{position:C.Cartesian3.fromDegrees(lon,lat,3000),pixelSize:age<2?6:age<5?5:4,color:C.Color.fromCssColorString(age<2?'#ffffff':age<5?'#ffe14d':'#ff8a2b'),outlineColor:C.Color.fromCssColorString('#ff5a00').withAlpha(.5),outlineWidth:age<2?2:0,disableDepthTestDistance:0});}
 if(!rim){rim=viewer.scene.primitives.add(new C.PolylineCollection());for(const s of SUBS)rim.add({positions:circle(C,s),width:1.5,material:C.Material.fromType('PolylineDash',{color:C.Color.fromCssColorString('#ffe14d').withAlpha(.55),dashLength:12})});}
 const miss=j.missingFiles?' · '+j.missingFiles+' of '+(j.satellites[18].expected+j.satellites[19].expected)+' files unavailable':'';
 glmText=('Lightning: NOAA GOES-East/West GLM · '+j.flashes.length+' flashes '+(j.from||'').slice(11,16)+'–'+(j.to||'').slice(11,16)+' UTC ('+n2+' in the last 2 min) · white < 2 min, yellow < 5 min, orange < 10 min'+miss);showStatus();
 viewer.scene.requestRender();
}
const hhmm=t=>new Date(t).toISOString().slice(11,16);
function showStatus(){
 if(!glmText)return;
 const li=liTime?' · Europe, Africa: EUMETSAT MTG Lightning Imager flash area '+hhmm(liTime-300000)+'–'+hhmm(liTime+300000)+' UTC (pale yellow 1 to dark red 20+ flashes per 5 min; contains modified EUMETSAT MTG LI data)':liFailed?' · MTG Lightning Imager unavailable':'';
 status(glmText+li+(liTime?' · coverage only inside the dashed circles (Americas, Atlantic, Pacific; Europe, Africa, western Indian Ocean); Asia and Australia are not covered':' · coverage only inside the dashed circles (Americas, Atlantic, eastern and central Pacific); Europe, most of Africa, Asia and Australia are not covered'));
}
// Newest LI image time from the layer's own small capabilities document.
async function liLatest(){
 const r=await fetch(EUMV+'mtg_fd/li_afa/ows?service=WMS&version=1.3.0&request=GetCapabilities',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw Error('li '+r.status);
 const m=/<Dimension name="time"[^>]*>([^<]+)<\/Dimension>/.exec(await r.text());if(!m)throw Error('li time');
 const last=newestTime(m[1]);if(!last)throw Error('li time');
 return Date.parse(last);
}
function liProvider(C,t){
 const time=new Date(t).toISOString().slice(0,19)+'Z';
 return new C.WebMapServiceImageryProvider({url:EUMV+'ows',layers:LI_LAYER,parameters:{format:'image/png',transparent:true,styles:'',time},tilingScheme:new C.WebMercatorTilingScheme(),maximumLevel:6,rectangle:C.Rectangle.fromDegrees(-70,-70,70,70),credit:new C.Credit('Lightning over Europe and Africa: contains modified EUMETSAT MTG Lightning Imager data 2026 (LI accumulated flash area '+time.slice(0,16).replace('T',' ')+' UTC + 5 min)')});
}
// The two newest 5-minute images; time only moves forward; a failed lookup keeps what is shown.
async function liRefresh(C,viewer){
 const gen=liGen;let t=null,failed=false;try{t=await liLatest();}catch(_){failed=true;}
 if(!timer||gen!==liGen)return;
 liFailed=failed&&!liTime;
 if(t&&(!liTime||t>liTime)){
  const next=[t-300000,t].map(x=>{const l=viewer.imageryLayers.addImageryProvider(liProvider(C,x));l.alpha=.9;return l;});
  for(const l of liLayers)viewer.imageryLayers.remove(l,true);liLayers=next;liTime=t;
 }
 for(const l of liLayers)viewer.imageryLayers.raiseToTop(l);
 if(liTime&&!liRim){liRim=viewer.scene.primitives.add(new C.PolylineCollection());liRim.add({positions:circle(C,LI_SUB),width:1.5,material:C.Material.fromType('PolylineDash',{color:C.Color.fromCssColorString('#ffe14d').withAlpha(.55),dashLength:12})});}
 showStatus();viewer.scene.requestRender();
}
async function refresh(force){
 try{const j=await load(force);if(timer&&viewerRef)draw(Cref,viewerRef,j);}catch(e){if(timer){glmText=window.EarthStatus?.text?.('Lightning (GOES GLM)','NOAA GLM relay',e)||'Lightning (GOES GLM) unavailable';showStatus();}}
}
async function sync(C,viewer,on){
 Cref=C;viewerRef=viewer;
 if(!on){clearInterval(timer);timer=null;for(const p of [points,rim,liRim])if(p)viewer.scene.primitives.remove(p);points=rim=liRim=null;for(const l of liLayers)viewer.imageryLayers.remove(l,true);liLayers=[];liTime=null;liFailed=false;glmText='';liGen++;status('');viewer.scene.requestRender();return;}
 if(timer)return;
 liGen++;
 timer=setInterval(()=>{if(!document.hidden){void refresh(true);void liRefresh(C,viewer);}},150000);
 status('Lightning: loading NOAA GOES GLM flashes…');
 await Promise.all([refresh(false),liRefresh(C,viewer)]);
}
// Flashes within km of a point in the loaded 10-minute window: {covered,count,latest(ISO)|null,from,to}.
// Inside the LI circle (and outside GOES): whether flash-area pixels lie within km in the two LI images, read
// from a small image of the same layer (no counts are invented); {covered,source:'li',seen|failed,from,to}.
async function liNear(lat,lon,km){
 if(angle(lat,lon,LI_SUB)>REACH)return null;
 if(!liTime)return {covered:true,source:'li',failed:true};
 const dl=km/111.2,dn=km/(111.2*Math.max(.05,Math.cos(lat*R))),N=32,iso=t=>new Date(t).toISOString().slice(0,19)+'Z';
 // Each image on its own: the newest time can be listed before its image is served, so one failed image does not
 // fail the query; the window reported is that of the images actually read.
 let seen=false;const ok=[];
 for(const t of [liTime-300000,liTime]){
  try{
   const u=EUMV+'ows?service=WMS&version=1.1.1&request=GetMap&layers='+LI_LAYER+'&styles=&srs=EPSG:4326&bbox='+[lon-dn,lat-dl,lon+dn,lat+dl].map(v=>v.toFixed(4)).join(',')+'&width='+N+'&height='+N+'&format=image/png&transparent=true&time='+iso(t);
   const r=await fetch(u,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(20000)});
   if(!r.ok||!/^image\//.test(r.headers.get('content-type')||''))throw Error('li image');
   const bmp=await createImageBitmap(await r.blob()),c=document.createElement('canvas');c.width=c.height=N;
   const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(bmp,0,0,N,N);const d=g.getImageData(0,0,N,N).data;
   ok.push(t);
   for(let y=0;y<N&&!seen;y++)for(let x=0;x<N;x++){const dx=(x+.5)/N*2-1,dy=(y+.5)/N*2-1;if(dx*dx+dy*dy<=1&&d[(y*N+x)*4+3]>0){seen=true;break;}}
  }catch(_){}
  if(seen)break;
 }
 if(!ok.length)throw Error('li images');
 return {covered:true,source:'li',seen,from:iso(Math.min(...ok)),to:iso(Math.max(...ok)+300000)};
}
async function near(lat,lon,km=25){
 if(!covered(lat,lon)){const l=await liNear(lat,lon,km).catch(()=>({covered:true,source:'li',failed:true}));if(l)return l;const j=await load(false);return {covered:false,from:j.from,to:j.to};}
 const j=await load(false);
 let n=0,latest=0;const r=km/111.2;
 for(const [a,o,t] of j.flashes){if(Math.abs(a-lat)>r)continue;const x=Math.sin((a-lat)*R/2)**2+Math.cos(lat*R)*Math.cos(a*R)*Math.sin((o-lon)*R/2)**2;if(12742*Math.asin(Math.sqrt(x))<=km){n++;if(t>latest)latest=t;}}
 return {covered:true,count:n,latest:latest?new Date(latest*1000).toISOString().slice(0,19)+'Z':null,from:j.from,to:j.to};
}
window.EarthLightning={sync,near,covered};
})();
