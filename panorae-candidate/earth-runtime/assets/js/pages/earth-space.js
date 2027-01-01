/* Space weather from NOAA SWPC (services.swpc.noaa.gov, open JSON, no key). Map layers: OVATION auroral oval
   (30-90 min forecast), the computed view line (equatorward edge of >= 10 % aurora probability; clouds and moonlight
   not included), GloTEC ionospheric total electron content, and the Shue et al. (1998) magnetopause computed from the
   live L1 solar wind. Status-only items (a value with its time, no map): GOES X-ray flux and class, GOES flare list,
   sunspot number and F10.7, L1 solar wind, planetary Kp, GOES >2 MeV electrons at geostationary orbit. */
(function(){
'use strict';
const S='https://services.swpc.noaa.gov';
const opt={credentials:'omit',referrerPolicy:'no-referrer'};
// a dropped connection or a 5xx is retried twice (after 2 s and 6 s) before the value is shown as unavailable;
// a 4xx or a timeout is not retried (P6 sweep: services.swpc.noaa.gov resets about a third of TLS handshakes from
// some networks, which left a value 'unavailable' for the full 5-min poll)
const once=(p,ms)=>fetch(S+p,{...opt,signal:AbortSignal.timeout(ms)}).then(r=>r.ok?r.json():Promise.reject(Object.assign(Error('HTTP '+r.status),{status:r.status})));
const get=async(p,ms=25000)=>{for(let i=0;;i++){try{return await once(p,ms);}catch(e){const again=i<2&&e.name!=='TimeoutError'&&!(e.status>=400&&e.status<500);if(!again)throw e;await new Promise(r=>setTimeout(r,i?6000:2000));}}};
const hm=t=>String(t).replace('T',' ').slice(0,16)+' UTC';
const set=(k,m)=>window.EarthStatus?.set('sw-'+k+'-status',m);
const fail=(k,label,path,e)=>window.EarthStatus?.fail('sw-'+k+'-status',label,'NOAA SWPC ('+path+')',e);
const NAMES={xray:'Solar X-rays',flares:'Solar flares',sunspots:'Sunspots',solarwind:'Solar wind',kp:'Geomagnetic activity (Kp)',electrons:'Radiation belts (GEO electrons)',aurora:'Auroral oval',viewline:'Aurora view line',tec:'Ionosphere (TEC)',magnetopause:'Magnetosphere'};
const cls=f=>{if(!(f>0))return '—';const L=[['X',1e-4],['M',1e-5],['C',1e-6],['B',1e-7],['A',1e-8]].find(([,v])=>f>=v)||['A',1e-8];return L[0]+(f/L[1]).toFixed(1);};
const gScale=kp=>kp>=9?'G5':kp>=8?'G4':kp>=7?'G3':kp>=6?'G2':kp>=5?'G1':'below G1';
// ---- status-only items (refreshed every 5 min while on) ----
const STATUS={
 async xray(){const j=await get('/json/goes/primary/xrays-1-day.json');const L=j.filter(x=>x.energy==='0.1-0.8nm'&&x.flux>0);const last=L[L.length-1],max=L.reduce((a,b)=>b.flux>a.flux?b:a,L[0]);
  return 'GOES-'+last.satellite+' X-ray 0.1–0.8 nm: '+cls(last.flux)+' ('+last.flux.toExponential(2)+' W/m²) at '+hm(last.time_tag)+' · 24 h peak '+cls(max.flux)+' at '+hm(max.time_tag)+' · observed';},
 async flares(){const j=await get('/json/goes/primary/xray-flares-7-day.json');const big=j.filter(f=>/^[MX]/.test(f.max_class||'')),c=j.filter(f=>/^C/.test(f.max_class||'')).length,last=big[big.length-1];
  return 'GOES flares, '+(j.length?hm(j[0].begin_time)+' to '+hm(j[j.length-1].begin_time):'past 7 days')+': '+j.length+' events · '+c+' C-class · '+big.length+' M/X-class'+(last?' · latest '+last.max_class+' peak '+hm(last.max_time):'')+' · observed';},
 async sunspots(){const [m,f]=await Promise.all([get('/json/solar-cycle/observed-solar-cycle-indices.json'),get('/products/summary/10cm-flux.json')]);const l=m[m.length-1];
  return 'Sunspot number '+l.ssn+' (SILSO monthly mean, '+l['time-tag']+') · F10.7 radio flux '+f[0].flux+' sfu ('+hm(f[0].time_tag)+') · observed';},
 async solarwind(){const [v,b]=await Promise.all([get('/products/summary/solar-wind-speed.json'),get('/products/summary/solar-wind-mag-field.json')]);
  return 'Solar wind at L1: '+v[0].proton_speed+' km/s ('+hm(v[0].time_tag)+') · Bt '+b[0].bt+' nT · Bz '+b[0].bz_gsm+' nT GSM ('+hm(b[0].time_tag)+') · observed, reaches Earth ~30–60 min later';},
 async kp(){const j=await get('/products/noaa-planetary-k-index.json');const l=j[j.length-1],mx=j.slice(-8).reduce((a,b)=>b.Kp>a.Kp?b:a);
  return 'Planetary Kp '+l.Kp.toFixed(2)+' ('+gScale(l.Kp)+') for the 3 h from '+hm(l.time_tag)+' · 24 h max '+mx.Kp.toFixed(2)+' ('+gScale(mx.Kp)+') · observed (estimated for the latest interval)';},
 async electrons(){const j=await get('/json/goes/primary/integral-electrons-1-day.json');const L=j.filter(x=>x.energy==='>=2 MeV'&&x.flux>0);const l=L[L.length-1];
  return 'GOES-'+l.satellite+' >2 MeV electrons at geostationary orbit: '+Math.round(l.flux)+' pfu at '+hm(l.time_tag)+(l.flux>=1000?' · above the 1000 pfu alert level':'')+' · observed at GEO only, not a radiation-belt map';}
};
const timers={};
async function status(k,want){
 clearInterval(timers[k]);timers[k]=null;
 if(!want){set(k,'');return;}
 const run=async()=>{try{set(k,await STATUS[k]());}catch(e){fail(k,NAMES[k],k,e);}};
 await run();timers[k]=setInterval(run,300000);
}
// ---- map layers ----
const layers={},busy={};
function gridLayer(C,w,h,paint,rect){
 const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),im=x.createImageData(w,h);paint(im.data);x.putImageData(im,0,0);
 return new C.SingleTileImageryProvider({url:c.toDataURL('image/png'),tileWidth:w,tileHeight:h,rectangle:rect||C.Rectangle.fromDegrees(-180,-90,180,90)});
}
// OVATION [lon 0..359, lat -90..90, probability %] -> 360x181 image, green to red with opacity rising with probability.
function auroraImage(C,j){
 const P=new Float32Array(360*181);for(const [lo,la,v] of j.coordinates)P[(90-la)*360+((lo+180)%360)]=v;
 return gridLayer(C,360,181,d=>{for(let i=0;i<P.length;i++){const v=P[i];if(v<3)continue;const t=Math.min(1,v/60);
  d[i*4]=Math.round(40+215*t);d[i*4+1]=Math.round(230-130*t);d[i*4+2]=60;d[i*4+3]=Math.round(80+170*Math.min(1,v/30));}});
}
let ovation=null,ovationAt=0;
async function ovationData(){if(!ovation||Date.now()-ovationAt>300000){ovation=await get('/json/ovation_aurora_latest.json',40000);ovationAt=Date.now();}return ovation;}
async function drawAurora(C,viewer){
 const j=await ovationData();
 return {layer:viewer.imageryLayers.addImageryProvider(auroraImage(C,j)),text:'NOAA SWPC OVATION aurora: observed '+hm(j['Observation Time'])+', forecast for '+hm(j['Forecast Time'])+' · probability of visible aurora overhead · model nowcast'};
}
// View line: for each longitude and hemisphere, the most equatorward latitude with probability >= 10 %.
async function drawViewline(C,viewer){
 const j=await ovationData(),north=new Map(),south=new Map();
 for(const [lo,la,v] of j.coordinates){if(v<10)continue;const L=lo>180?lo-360:lo;
  if(la>0&&(!north.has(L)||la<north.get(L)))north.set(L,la);if(la<0&&(!south.has(L)||la>south.get(L)))south.set(L,la);}
 const col=new C.PolylineCollection();
 // Longitudes without >= 10 % (often the day side) break the line: each contiguous run is its own segment, and the
 // run crossing 180° is joined across the antimeridian, so no chord is drawn across the pole.
 const mat=()=>C.Material.fromType('PolylineDash',{color:C.Color.fromCssColorString('#9dff8a'),dashLength:12});
 for(const m of [north,south]){
  const L=[...m.keys()].sort((a,b)=>a-b),runs=[];let run=[];
  for(const l of L){if(run.length&&l-run[run.length-1]>1){runs.push(run);run=[];}run.push(l);}if(run.length)runs.push(run);
  if(runs.length>1&&runs[0][0]===-180&&runs[runs.length-1].at(-1)===179)runs[0]=runs.pop().concat(runs[0]);
  for(const r of runs)if(r.length>=3)col.add({positions:C.Cartesian3.fromDegreesArray(r.flatMap(l=>[l,m.get(l)])),width:2,material:mat()});
 }
 return {prim:viewer.scene.primitives.add(col),text:'Aurora view line (computed): equatorward edge of OVATION probability ≥ 10 % for '+hm(j['Forecast Time'])+' · clouds and moonlight not included'};
}
// GloTEC total electron content: points on a regular grid -> image (0..60 TECU, blue to yellow).
async function drawTec(C,viewer){
 const idx=await get('/products/glotec/geojson_2d_urt.json');const last=idx[idx.length-1];const g=await get(last.url,40000);
 const lons=[...new Set(g.features.map(f=>f.geometry.coordinates[0]))].sort((a,b)=>a-b),lats=[...new Set(g.features.map(f=>f.geometry.coordinates[1]))].sort((a,b)=>b-a);
 const W=lons.length,H=lats.length,T=new Float32Array(W*H).fill(NaN);
 for(const f of g.features){const [lo,la]=f.geometry.coordinates;T[lats.indexOf(la)*W+lons.indexOf(lo)]=f.properties.tec;}
 const dl=(lons[1]-lons[0])/2,dt=(lats[0]-lats[1])/2;
 const prov=gridLayer(C,W,H,d=>{for(let i=0;i<T.length;i++){const v=T[i];if(!Number.isFinite(v))continue;const t=Math.max(0,Math.min(1,v/60));
  d[i*4]=Math.round(30+225*t);d[i*4+1]=Math.round(60+180*t);d[i*4+2]=Math.round(200-170*t);d[i*4+3]=150;}},C.Rectangle.fromDegrees(lons[0]-dl,lats[H-1]-dt,lons[W-1]+dl,lats[0]+dt));
 window.EarthSpace.tec={grid:T,lons,lats,time:last.time_tag};
 return {layer:viewer.imageryLayers.addImageryProvider(prov),text:'NOAA SWPC GloTEC total electron content, '+hm(last.time_tag)+' · '+W+'×'+H+' grid · assimilative model of GNSS data · colour 0–60 TECU'};
}
// Shue et al. (1998) magnetopause in the plane through the Sun direction and the rotation axis (approximate, not GSM).
async function drawMagnetopause(C,viewer){
 const [w,b]=await Promise.all([get('/json/rtsw/rtsw_wind_1m.json',40000),get('/products/summary/solar-wind-mag-field.json')]);
 const p=w.find(x=>x.active&&x.proton_density>0&&x.proton_speed>0);if(!p)throw Error('no valid plasma sample');
 const Dp=1.6726e-6*p.proton_density*p.proton_speed**2,Bz=b[0].bz_gsm;
 const r0=(10.22+1.29*Math.tanh(0.184*(Bz+8.14)))*Dp**(-1/6.6),a=(0.58-0.007*Bz)*(1+0.024*Math.log(Dp));
 const RE=6371e3,now=C.JulianDate.now();
 const sunI=C.Simon1994PlanetaryPositions.computeSunPositionInEarthInertialFrame(now),m=C.Transforms.computeIcrfToFixedMatrix(now)||C.Transforms.computeTemeToPseudoFixedMatrix(now);
 const sun=C.Cartesian3.normalize(C.Matrix3.multiplyByVector(m,sunI,new C.Cartesian3()),new C.Cartesian3());
 const z=new C.Cartesian3(0,0,1),perp=C.Cartesian3.normalize(C.Cartesian3.subtract(z,C.Cartesian3.multiplyByScalar(sun,C.Cartesian3.dot(z,sun),new C.Cartesian3()),new C.Cartesian3()),new C.Cartesian3());
 const pts=[];for(let d=-150;d<=150;d+=5){const t=d*Math.PI/180,r=r0*(2/(1+Math.cos(t)))**a*RE;
  pts.push(C.Cartesian3.add(C.Cartesian3.multiplyByScalar(sun,r*Math.cos(t),new C.Cartesian3()),C.Cartesian3.multiplyByScalar(perp,r*Math.sin(t),new C.Cartesian3()),new C.Cartesian3()));}
 const col=new C.PolylineCollection();col.add({positions:pts,width:2,material:C.Material.fromType('Color',{color:C.Color.fromCssColorString('#ffcf6b').withAlpha(.9)})});
 window.EarthSpace.magnetopause={r0,alpha:a,Dp,Bz,time:p.time_tag};
 return {prim:viewer.scene.primitives.add(col),text:'Magnetopause (model: Shue et al. 1998) from L1 solar wind '+hm(p.time_tag)+': dynamic pressure '+Dp.toFixed(2)+' nPa, Bz '+Bz+' nT → subsolar stand-off '+r0.toFixed(1)+' Earth radii · computed, zoom out beyond 100,000 km to see it'};
}
const DRAW={aurora:drawAurora,viewline:drawViewline,tec:drawTec,magnetopause:drawMagnetopause};
async function layer(C,viewer,k,want){
 const drop=()=>{const L=layers[k];if(!L)return;if(L.layer)viewer.imageryLayers.remove(L.layer,true);if(L.prim)viewer.scene.primitives.remove(L.prim);layers[k]=null;viewer.scene.requestRender();};
 if(!want){drop();set(k,'');return;}
 if(layers[k]&&Date.now()-layers[k].at<600000)return;
 if(busy[k])return;busy[k]=true;
 try{const r=await DRAW[k](C,viewer);if(!window.EarthLayerControl?.isOn(k)){if(r.layer)viewer.imageryLayers.remove(r.layer,true);if(r.prim)viewer.scene.primitives.remove(r.prim);return;}
  drop();layers[k]={...r,at:Date.now()};set(k,r.text);viewer.scene.requestRender();}
 catch(e){fail(k,NAMES[k],k,e);}
 finally{busy[k]=false;}
}
const state={};
window.EarthSpace={keys:[...Object.keys(STATUS),...Object.keys(DRAW)],
 sync(C,viewer,on){
  for(const k of Object.keys(STATUS)){const w=on(k);if(state[k]!==w){state[k]=w;void status(k,w);}}
  for(const k of Object.keys(DRAW))void layer(C,viewer,k,on(k));
 },shown:k=>!!layers[k]||!!timers[k]};
})();
