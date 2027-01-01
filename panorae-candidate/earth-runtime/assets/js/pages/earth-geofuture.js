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
// Solar evolution and habitability: curves computed here from published constants (planetary.json, cited per item).
let plP=null,plPanel=null,ahead=1.0;   // Gyr from now
const planetary=()=>plP||(plP=get('planetary.json').catch(e=>{plP=null;throw e;}));
const Lsun=(j,age)=>1/(1+0.4*(1-age/j.gough.t_now_Gyr));                       // Gough 1981, L/L_now
const when=(j,s)=>j.gough.t_now_Gyr*(1-(1/s-1)/0.4)-j.gough.t_now_Gyr;          // Gyr from now when L/L_now = s
async function planet(){
 const son=isOn('solar'),hon=isOn('habit');
 if(!son)window.EarthStatus?.set('solar-status','');if(!hon)window.EarthStatus?.set('habit-status','');
 if(!son&&!hon){plPanel?.remove();plPanel=null;return;}
 let j;try{j=await planetary();}catch(e){for(const k of ['solar','habit'])if(isOn(k))window.EarthStatus?.fail(k+'-status',k==='solar'?'Solar evolution':'Habitability','planetary.json',e);return;}
 if(!isOn('solar')&&!isOn('habit'))return;
 const t0=j.gough.t_now_Gyr,NS='http://www.w3.org/2000/svg';
 if(!plPanel){plPanel=document.createElement('section');plPanel.className='prem-panel planet-panel';const h=document.createElement('strong');h.textContent='Sun and habitability, billions of years ahead';
  const lab=document.createElement('label');lab.className='fut-year';const sp=document.createElement('span'),r=document.createElement('input');r.type='range';r.min='0';r.max='2';r.step='0.05';r.value=String(ahead);r.setAttribute('aria-label','Billions of years from now');
  r.addEventListener('input',()=>{ahead=+r.value;void planet();});lab.append(r,sp);const body=document.createElement('div');body.className='planet-body';plPanel.append(h,lab,body);document.body.appendChild(plPanel);}
 plPanel.querySelector('.fut-year span').textContent='+'+ahead.toFixed(2)+' Gyr';
 const body=document.createDocumentFragment();
 const svg=(W,H)=>{const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 '+W+' '+H);s.setAttribute('width',String(W));s.setAttribute('height',String(H));return s;};
 const add=(s,n,a,t)=>{const e=document.createElementNS(NS,n);for(const q in a)e.setAttribute(q,a[q]);if(t)e.textContent=t;s.appendChild(e);return e;};
 const L=Lsun(j,t0+ahead),K=j.kopparapu;
 if(son){const W=400,H=110,l=34,X=a=>l+a/11*(W-l-8),Y=v=>8+(1-(v-0.6)/1.4)*(H-26),s=svg(W,H);
  for(const v of [0.8,1,1.4,2])add(s,'text',{x:2,y:Y(v)+3,fill:'#9aa4b2','font-size':9},v+'×');
  for(const a of [0,2,4,6,8,10])add(s,'text',{x:X(a),y:H-4,fill:'#9aa4b2','font-size':9,'text-anchor':'middle'},a+' Gyr');
  const pts=[];for(let a=0;a<=10.9;a+=0.1)pts.push(X(a)+','+Y(Lsun(j,a)));add(s,'polyline',{points:pts.join(' '),fill:'none',stroke:'#ffd166','stroke-width':1.8});
  add(s,'line',{x1:X(t0),x2:X(t0),y1:8,y2:H-18,stroke:'#cfd6df','stroke-dasharray':'2 2'});add(s,'line',{x1:X(t0+ahead),x2:X(t0+ahead),y1:8,y2:H-18,stroke:'#ff9f43','stroke-width':1.5});
  const t=document.createElement('p');t.className='fut-title';t.textContent='Solar evolution: brightness relative to today, by age of the Sun';body.append(t,s);
  const ms=j.events.find(e=>/main sequence/.test(e.en)),rg=j.events.find(e=>/red giant/.test(e.en));
  const p=document.createElement('p');p.textContent='At +'+ahead.toFixed(2)+' Gyr (age '+(t0+ahead).toFixed(2)+' Gyr): '+L.toFixed(3)+'× today\'s brightness (Gough 1981); at formation '+Lsun(j,0).toFixed(2)+'×. Leaves the main sequence at age '+ms.age_Gyr+' Gyr ('+ms.ref+'); red giant tip '+rg.from_now_Gyr+' Gyr from now, '+rg.en.split(': ')[1]+' ('+rg.ref+').';body.appendChild(p);
  window.EarthStatus?.set('solar-status','Solar evolution: '+L.toFixed(3)+'× today\'s brightness '+ahead.toFixed(2)+' Gyr from now, about +'+((Lsun(j,t0+0.1)-1)*100).toFixed(1)+' % per 100 Myr now · Gough 1981 main-sequence formula (computed here) · main-sequence end and red giant from Sackmann et al. 1993 and Schröder & Smith 2008 · stellar-model estimates');}
 if(hon){const W=400,H=120,l=34,X=g=>l+g/2*(W-l-8),Y=v=>8+(1-(v-0.95)/0.25)*(H-26),s=svg(W,H);
  for(const v of [1,1.05,1.1,1.15,1.2])add(s,'text',{x:2,y:Y(v)+3,fill:'#9aa4b2','font-size':9},v.toFixed(2));
  for(const g of [0,0.5,1,1.5,2])add(s,'text',{x:X(g),y:H-4,fill:'#9aa4b2','font-size':9,'text-anchor':'middle'},'+'+g+' Gyr');
  const lines=[[K.moist_greenhouse,'#5ac8fa','1D moist greenhouse'],[K.runaway_greenhouse,'#ff5a5a','1D runaway greenhouse'],[j.events.find(e=>e.flux).flux,'#c39bff','3D moist greenhouse']];
  for(const [v,c,n] of lines){add(s,'line',{x1:l,x2:W-8,y1:Y(v),y2:Y(v),stroke:c,'stroke-dasharray':'4 2'});add(s,'text',{x:W-10,y:Y(v)-2,fill:c,'font-size':8,'text-anchor':'end'},n);}
  const pts=[];for(let g=0;g<=2.001;g+=0.02)pts.push(X(g)+','+Y(Lsun(j,t0+g)));add(s,'polyline',{points:pts.join(' '),fill:'none',stroke:'#ffd166','stroke-width':1.8});
  for(const e of j.events.filter(e=>e.from_now_Gyr!=null&&e.from_now_Gyr<=2)){if(e.range)add(s,'line',{x1:X(e.range[0]),x2:X(e.range[1]),y1:H-20,y2:H-20,stroke:'#7ee081','stroke-width':5,'stroke-opacity':.5});add(s,'circle',{cx:X(e.from_now_Gyr),cy:H-20,r:3,fill:'#7ee081'});}
  add(s,'line',{x1:X(ahead),x2:X(ahead),y1:8,y2:H-18,stroke:'#ff9f43','stroke-width':1.5});
  const t=document.createElement('p');t.className='fut-title';t.textContent='Habitability: sunlight reaching Earth (× today) against climate limits';body.append(t,s);
  const ol=document.createElement('ol');for(const e of j.events.filter(e=>e.from_now_Gyr!=null&&e.from_now_Gyr<=2||e.flux)){const li=document.createElement('li');const g=e.flux?when(j,e.flux):e.from_now_Gyr;li.textContent=e.en+' — +'+g.toFixed(2)+' Gyr'+(e.range?' ('+e.range[0]+'–'+e.range[1]+')':'')+(e.flux?' (computed from the flux with Gough 1981)':'')+' · '+e.status+' · '+e.ref;ol.appendChild(li);}body.appendChild(ol);
  const p=document.createElement('p');p.textContent='1D cloud-free limits (Kopparapu et al. 2013) are reached at +'+when(j,K.moist_greenhouse).toFixed(2)+' Gyr (moist) and +'+when(j,K.runaway_greenhouse).toFixed(2)+' Gyr (runaway); the authors call these conservative. A 3D model with clouds (Wolf & Toon 2015) puts the moist greenhouse at +'+when(j,1.155).toFixed(2)+' Gyr. Estimates differ by model; none is a forecast.';body.appendChild(p);
  const past=[...j.events.filter(e=>e.from_now_Gyr!=null&&e.from_now_Gyr<=ahead).map(e=>e.en.split(' (')[0])];
  window.EarthStatus?.set('habit-status','Habitability '+ahead.toFixed(2)+' Gyr from now: sunlight '+L.toFixed(3)+'× today; '+(L>=1.155?'beyond the 3D moist-greenhouse limit':L>=K.runaway_greenhouse?'beyond the 1D runaway limit, inside the 3D limit':L>=K.moist_greenhouse?'beyond the 1D moist-greenhouse limit, inside the 3D limit':'inside all listed limits')+(past.length?'; passed: '+past.join('; '):'')+' · Kopparapu et al. 2013, Wolf & Toon 2015, Caldeira & Kasting 1992, Ozaki & Reinhard 2021 · model estimates, not forecasts');}
 plPanel.querySelector('.planet-body').replaceChildren(body);
}
function sync(C,viewer,on){ctx={C,viewer};void drawArrows(C,viewer);void drawAge(C,viewer);void planet();}
window.EarthGeoFuture={sync,at,setAhead:g=>{ahead=g;const r=plPanel?.querySelector('.fut-year input');if(r)r.value=String(g);return planet();},shown:k=>k==='platemotion'?!!arrows:k==='oceanbasins'?!!ageLayer:false};
})();
