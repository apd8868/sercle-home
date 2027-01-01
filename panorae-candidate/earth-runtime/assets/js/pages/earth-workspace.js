/* Research Lab workspace (EARTH-PRO-001 phase 5). Each tool is its own toggle in the left toolbar, group
   "Workspace"; all work on the points drawn with the Research Lab tools (window.EarthResearch).
   - ptprof   point profile: elevation/depth at the last point and slope + aspect from a 3 x 3 stencil (Horn 1981)
   - qsection earthquake depth section: USGS ComCat hypocentres (M >= 4, since 1990) within a buffer of the line,
              projected onto it (distance along the line vs depth)
   - atmprof  atmospheric vertical profile: latest radiosonde at the station nearest the last point (NOAA IGRA2)
   - stats    descriptive statistics, anomalies (z vs 1991-2020 monthly baseline), correlation, trend with
              autocorrelation, on the Time-series data (NASA POWER) and on the region grid
   - rgrid    region grid over the drawn area: elevation (Terrain Tiles / ETOPO1, MSL) and WOA23 temperature at the
              surface and 100 m registered onto one grid; raster calculation: slope from the elevation grid and the
              0-100 m temperature difference (upper-ocean stratification)
   - export   CSV, JSON, GeoJSON, GeoTIFF, NetCDF, KML, KMZ, chart SVG/PNG, HTML report of what exists
   - projects create / save (append-only versions) / restore / replay, stored in this browser only
   Computation libraries: EarthAnalysis (earth-analysis.js), EarthExport (earth-export.js), EarthProjects. */
(function(){
'use strict';
const KEYS=['ptprof','qsection','atmprof','stats','rgrid','export','projects'];
const NS='http://www.w3.org/2000/svg',D=Math.PI/180;
const isOn=k=>!!window.EarthLayerControl?.isOn(k);
const A=()=>window.EarthAnalysis,E=()=>window.EarthExport,P=()=>window.EarthProjects,R=()=>window.EarthResearch;
let ctx=null,panel=null,seq={},state={pt:null,quakes:null,sounding:null,stats:null,grid:null},project=null,lastPts='';
const status=(k,m)=>window.EarthStatus?.set(k+'-status',m);
const fmt=(v,d=2)=>v==null||!Number.isFinite(v)?'–':(+v).toFixed(d);
const hav=(a,b,c,d)=>{const x=Math.sin((c-a)*D/2)**2+Math.cos(a*D)*Math.cos(c*D)*Math.sin((d-b)*D/2)**2;return 12742e3*Math.asin(Math.sqrt(x));};
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
function svg(W,H){const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 '+W+' '+H);s.setAttribute('width',String(W));s.setAttribute('height',String(H));return s;}
function add(s,n,a,t){const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(t!=null)e.textContent=t;s.appendChild(e);return e;}
function ensure(){if(panel)return panel;panel=el('section','prem-panel ws-panel');panel.append(el('strong',null,'Research workspace'));
 for(const k of KEYS){const b=el('div','ws-'+k);b.hidden=true;panel.appendChild(b);}document.body.appendChild(panel);return panel;}
const box=k=>ensure().querySelector('.ws-'+k);
const pts=()=>R()?R().points():[];
function log(op,params,note){if(!project)return;const w=project.workflow,l=w[w.length-1],js=JSON.stringify(params||{});if(l&&l.op===op&&JSON.stringify(l.params)===js)return;P().step(project,op,params,note);}   // a re-render with the same parameters is not a new step
// ---------------- P5.1 point profile
async function ptprof(){const k='ptprof',my=seq[k]=(seq[k]||0)+1,b=box(k),p=pts().at(-1);
 if(!p){b.textContent='Point profile: click a point (Spatial measurement or any Research Lab tool on).';status(k,'Point profile: click a point on the globe.');return;}
 b.textContent='Point profile: sampling 3 × 3 around '+fmt(p.lat,4)+'°, '+fmt(p.lon,4)+'°…';
 const S=window.EarthSurface;const c=await S.elevationAt(p.lat,p.lon,12).catch(()=>null);if(my!==seq[k])return;
 if(!c){b.textContent='Point profile unavailable (terrain not readable here).';window.EarthStatus?.fail(k+'-status','Point profile','Terrain Tiles / ETOPO1',Error('no elevation'));return;}
 const step=Math.max(30,c.resolution||30)*2,dlat=step/111320,dlon=step/(111320*Math.cos(p.lat*D));
 const z=[];for(const j of [1,0,-1])for(const i of [-1,0,1])z.push(S.elevationAt(p.lat+j*dlat,p.lon+i*dlon,12).then(r=>r?r.elevation:null).catch(()=>null));
 const g=await Promise.all(z);if(my!==seq[k])return;
 let slope=null,aspect=null;if(g.every(v=>v!=null)){const [a,b2,cc,d,,f,gg,h,ii]=g;const dzdx=((cc+2*f+ii)-(a+2*d+gg))/(8*step),dzdy=((gg+2*h+ii)-(a+2*b2+cc))/(8*step);
  slope=Math.atan(Math.hypot(dzdx,dzdy))/D;aspect=(Math.atan2(dzdx,-dzdy)/D+360)%360;}   // aspect: direction the slope faces, degrees from north
 state.pt={lat:p.lat,lon:p.lon,elevation:c.elevation,ocean:c.ocean,resolution:c.resolution,stencil_m:step,slope,aspect,cells:g};log('ptprof',{lat:p.lat,lon:p.lon});
 const t=(c.ocean?'Depth '+Math.round(-c.elevation).toLocaleString('en')+' m below sea level':'Elevation '+Math.round(c.elevation).toLocaleString('en')+' m above mean sea level')+' at '+fmt(p.lat,4)+'°, '+fmt(p.lon,4)+'° (grid cell about '+Math.round(c.resolution)+' m) · slope '+(slope==null?'unavailable (a neighbouring cell is missing)':fmt(slope,1)+'°, facing '+fmt(aspect,0)+'°')+' from a 3 × 3 stencil spaced '+Math.round(step)+' m (Horn 1981)';
 b.replaceChildren(el('p','fut-title','Point profile'),el('p',null,t+'. '+(c.ocean?'Seabed from ETOPO1 (1 arc-minute); coarser than land terrain.':'Land terrain from Terrain Tiles (SRTM and other DEMs).')));
 status(k,'Point profile: '+t+' · Terrain Tiles on land, ETOPO1 at sea, heights relative to EGM96 mean sea level · digital elevation grid values, not surveyed heights');}
// ---------------- P5.1 earthquake depth section (subsurface)
async function qsection(){const k='qsection',my=seq[k]=(seq[k]||0)+1,b=box(k),L=pts();
 if(L.length<2){b.textContent='Earthquake depth section: draw a line of at least two points.';status(k,'Earthquake depth section: draw a line of at least two points.');return;}
 const buf=150e3,dense=[];let tot=0;for(let i=1;i<L.length;i++){const a=L[i-1],c=L[i],n=40,seg=hav(a.lat,a.lon,c.lat,c.lon);for(let q=0;q<n;q++){const f=q/n;dense.push({lat:a.lat+(c.lat-a.lat)*f,lon:a.lon+(c.lon-a.lon)*f,d:tot+seg*f});}tot+=seg;}
 dense.push({lat:L.at(-1).lat,lon:L.at(-1).lon,d:tot});
 const lats=dense.map(p=>p.lat),lons=dense.map(p=>p.lon),pad=buf/111e3+0.2;
 const q='https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&minmagnitude=4&starttime=1990-01-01&orderby=magnitude&limit=4000&minlatitude='+fmt(Math.max(-90,Math.min(...lats)-pad),3)+'&maxlatitude='+fmt(Math.min(90,Math.max(...lats)+pad),3)+'&minlongitude='+fmt(Math.min(...lons)-pad/Math.cos(Math.min(80,Math.abs(lats[0]))*D),3)+'&maxlongitude='+fmt(Math.max(...lons)+pad/Math.cos(Math.min(80,Math.abs(lats[0]))*D),3);
 b.textContent='Earthquake depth section: querying USGS ComCat…';
 try{const j=await fetch(q,{signal:AbortSignal.timeout(45000)}).then(r=>{if(!r.ok)throw Error('USGS '+r.status);return r.json();});if(my!==seq[k])return;
  const Q=[];for(const f of j.features){const [lon,lat,dep]=f.geometry.coordinates;let best=1e12,bd=0;for(const p of dense){const h=hav(lat,lon,p.lat,p.lon);if(h<best){best=h;bd=p.d;}}
   if(best<=buf&&dep!=null)Q.push({t:new Date(f.properties.time).toISOString().slice(0,10),m:f.properties.mag,lat,lon,depth:dep,along:bd,off:best,place:f.properties.place,id:f.id});}
  state.quakes={line:L,length:tot,buffer:buf,query:q,events:Q,retrieved:new Date().toISOString(),capped:j.features.length>=4000};log('qsection',{buffer_km:150,minmag:4,since:'1990-01-01'});
  const W=420,H=170,l=40,r=8,maxd=Math.max(50,...Q.map(x=>x.depth)),X=d=>l+d/tot*(W-l-r),Y=z=>8+z/maxd*(H-26),s=svg(W,H);
  for(const z of [0,maxd/2,maxd]){add(s,'line',{x1:l,x2:W-r,y1:Y(z),y2:Y(z),stroke:'#223044'});add(s,'text',{x:2,y:Y(z)+3,fill:'#9aa4b2','font-size':9},Math.round(z)+' km');}
  add(s,'text',{x:W-r,y:H-3,'text-anchor':'end',fill:'#9aa4b2','font-size':9},Math.round(tot/1000)+' km along the line');
  for(const e of Q)add(s,'circle',{cx:X(e.along),cy:Y(e.depth),r:Math.max(1.2,(e.m-3.5)*1.6),fill:e.depth<70?'#ffb347':e.depth<300?'#ff6b57':'#b86bff','fill-opacity':.7});
  const deep=Q.filter(e=>e.depth>=70).length,txt=Q.length+' earthquakes M ≥ 4 since 1990 within 150 km of the '+Math.round(tot/1000)+' km line; depth 0–'+Math.round(Math.max(0,...Q.map(e=>e.depth)))+' km; '+deep+' intermediate or deep (≥ 70 km)'+(state.quakes.capped?' · the query hit the 4,000-event cap (largest first); smaller events are missing':'');
  b.replaceChildren(el('p','fut-title','Earthquake depth section (hypocentres projected onto the line; orange < 70 km, red 70–300 km, purple deeper; size = magnitude)'),s,el('p',null,txt+'. A dipping band of hypocentres marks a subducting slab (Wadati–Benioff zone).'));
  status(k,'Earthquake depth section: '+txt+' · USGS ComCat via FDSN event service, catalogue locations and depths as published');}
 catch(e){if(my!==seq[k])return;b.textContent='Earthquake depth section unavailable: '+(e.message||e);window.EarthStatus?.fail(k+'-status','Earthquake depth section','USGS ComCat (earthquake.usgs.gov)',e);}}
// ---------------- P5.1 atmospheric profile (radiosonde)
async function atmprof(){const k='atmprof',my=seq[k]=(seq[k]||0)+1,b=box(k),p=pts().at(-1);
 if(!p){b.textContent='Atmospheric profile: click a point.';status(k,'Atmospheric profile: click a point on the globe.');return;}
 b.textContent='Atmospheric profile: loading the nearest radiosonde…';
 try{const r=await window.EarthRaob.nearest(p.lat,p.lon);if(my!==seq[k])return;
  if(!r.S){b.textContent='No radiosonde station within 1,000 km (nearest '+r.name+', '+r.km+' km).';status(k,'Atmospheric profile: no radiosonde station within 1,000 km of the point (nearest '+r.name+', '+r.km+' km).');return;}
  state.sounding={station:r.S.station,km:r.km,time:r.S.time.toISOString(),levels:r.S.lev};log('atmprof',{lat:p.lat,lon:p.lon});
  const c=window.EarthRaob.chart(r.S),t=r.S.station[4]+' ('+r.S.station[0]+'), '+r.km+' km from the point · launch '+r.S.time.toISOString().slice(0,16).replace('T',' ')+' UTC · '+r.S.lev.length+' levels';
  b.replaceChildren(el('p','fut-title','Atmospheric vertical profile (observed radiosonde)'),...(c?[c]:[]),el('p',null,t+'. The station is not at the clicked point; distance is stated.'));
  status(k,'Atmospheric profile: '+t+' · NOAA NCEI IGRA2, observed, archive about 1–4 days behind');}
 catch(e){if(my!==seq[k])return;b.textContent='Atmospheric profile unavailable: '+(e.message||e);window.EarthStatus?.fail(k+'-status','Atmospheric profile','NOAA NCEI IGRA2',e);}}
// ---------------- P5.2 statistics
function stats(){const k='stats',b=box(k),s=R()?.lastSeries?.(),an=A();const out=[el('p','fut-title','Statistics and anomalies')];let st='';
 if(s&&s.T){const T=s.T.filter(x=>x[1]!=null),t=T.map(x=>x[0]),v=T.map(x=>x[1]),months=t.map(x=>Math.round((x%1)*12-0.5+12)%12);
  const d=an.describe(v),a=an.anomalies(t,v,{base:[1991,2021],months,k:2}),fl=a.filter(x=>x.flag),tr=an.ols(s.TA.map(x=>x[0]),s.TA.map(x=>x[1]),{autocorr:true});
  const yrs=s.TA.map(x=>x[0]),pm=new Map(s.PA.map(x=>[x[0],x[1]])),pair=an.alignSeries(s.TA,s.PA),pr=an.pearson(pair.x,pair.y),sp=an.spearman(pair.x,pair.y);
  state.stats={point:s.point,describe:d,anomalies:{baseline:'1991-2020 per calendar month',k:2,flagged:fl.map(x=>({t:+x.t.toFixed(3),value:x.value,z:+x.z.toFixed(2)}))},trend:tr,annualTP:{pearson:pr,spearman:sp,n:pair.n}};
  const W=420,H=90,l=30,r=6,t0=t[0],t1=t.at(-1),X=x=>l+(x-t0)/(t1-t0)*(W-l-r),zs=a.map(x=>x.z).filter(x=>x!=null),zm=Math.max(3,...zs.map(Math.abs)),Y=z=>H/2-z/zm*(H/2-8),g=svg(W,H);
  add(g,'line',{x1:l,x2:W-r,y1:Y(0),y2:Y(0),stroke:'#3a4a60'});for(const z of [-2,2])add(g,'line',{x1:l,x2:W-r,y1:Y(z),y2:Y(z),stroke:'#5a4030','stroke-dasharray':'3 3'});
  add(g,'polyline',{points:a.filter(x=>x.z!=null).map(x=>X(x.t)+','+Y(x.z)).join(' '),fill:'none',stroke:'#5ac8fa','stroke-width':.8});
  for(const x of fl)add(g,'circle',{cx:X(x.t),cy:Y(x.z),r:2,fill:'#ff6b57'});add(g,'text',{x:2,y:Y(2)+3,fill:'#9aa4b2','font-size':9},'+2σ');add(g,'text',{x:2,y:Y(-2)+3,fill:'#9aa4b2','font-size':9},'−2σ');
  st='monthly 2 m temperature n '+d.n+', mean '+fmt(d.mean)+' °C, sd '+fmt(d.sd)+', median '+fmt(d.median)+', range '+fmt(d.min)+' to '+fmt(d.max)+' · '+fl.length+' months beyond ±2σ of their 1991–2020 calendar-month baseline · annual trend '+fmt(tr.slope*10)+' °C/decade, 95 % '+fmt(tr.ci95[0]*10)+' to '+fmt(tr.ci95[1]*10)+' (lag-1 '+fmt(tr.lag1)+', effective n '+fmt(tr.neff,1)+') · annual temperature vs precipitation r '+fmt(pr.r)+' (p '+(pr.p<0.001?'< 0.001':fmt(pr.p,3))+'), Spearman '+fmt(sp.rho)+', n '+pair.n;
  out.push(el('p',null,'Monthly anomaly z-scores (red: beyond ±2σ)'),g,el('p',null,'NASA POWER at '+fmt(s.point.lat,3)+'°, '+fmt(s.point.lon,3)+'°: '+st+'.'));}
 else out.push(el('p',null,'Time-series statistics: turn on Time series and click a point.'));
 if(state.grid){const gs=an.gridStats(state.grid.elev),ts=an.gridStats(state.grid.t0);out.push(el('p',null,'Region grid ('+state.grid.elev.w+' × '+state.grid.elev.h+', area-weighted): elevation mean '+fmt(gs.mean,0)+' m, sd '+fmt(gs.sd,0)+', '+fmt(gs.min,0)+' to '+fmt(gs.max,0)+' m · surface temperature mean '+fmt(ts.mean)+' °C over '+ts.cells+' ocean cells.'));state.stats=Object.assign(state.stats||{},{grid:{elevation:gs,t0:ts}});}
 b.replaceChildren(...out);log('stats',{});status(k,'Statistics: '+(st||'no time series yet')+(state.grid?' · region grid statistics included':'')+' · computed in the browser (earth-analysis.js), t-distribution p values, missing values excluded and counted');}
// ---------------- P5.2 region grid + raster calculation
async function rgrid(){const k='rgrid',my=seq[k]=(seq[k]||0)+1,b=box(k),L=pts();
 if(L.length<2){b.textContent='Region grid: draw at least two points (their bounding box is the region).';status(k,'Region grid: draw at least two points; their bounding box is the region.');return;}
 let s=Math.min(...L.map(p=>p.lat)),n=Math.max(...L.map(p=>p.lat)),w=Math.min(...L.map(p=>p.lon)),e=Math.max(...L.map(p=>p.lon));
 // a line along one parallel or meridian has no area: pad the narrow side to a quarter of the long side (at least 0.05°), stated below
 const kx=Math.cos((n+s)/2*D),wx=(e-w)*kx,hy=n-s;let padded='';
 if(hy<Math.max(0.05,wx/4)){const add=(Math.max(0.05,wx/4)-hy)/2;s=Math.max(-89.9,s-add);n=Math.min(89.9,n+add);padded='bounding box padded north–south to '+fmt(n-s,2)+'° because the drawn points span almost no latitude · ';}
 if((e-w)*kx<Math.max(0.05,(n-s)/4)){const add=(Math.max(0.05,(n-s)/4)/kx-(e-w))/2;w-=add;e+=add;padded+='bounding box padded east–west to '+fmt(e-w,2)+'° because the drawn points span almost no longitude · ';}
 const W=20,H=Math.max(4,Math.min(20,Math.round(20*(n-s)/Math.max(1e-6,(e-w)*Math.cos((n+s)/2*D))))),dx=(e-w)/W||0.01,dy=(n-s)/H||0.01;
 const spec={w:W,h:H,west:w,north:n,dx,dy};b.textContent='Region grid: sampling '+W*H+' cells…';
 const cells=[];for(let j=0;j<H;j++)for(let i=0;i<W;i++)cells.push([n-(j+.5)*dy,w+(i+.5)*dx]);
 const zoom=Math.max(4,Math.min(11,Math.round(Math.log2(360/Math.max(dx,1e-4))-1)));
 const ev=await Promise.all(cells.map(([la,lo])=>window.EarthSurface.elevationAt(la,lo,zoom).then(r=>r?r.elevation:NaN).catch(()=>NaN)));if(my!==seq[k])return;
 const wv=await Promise.all(cells.map(([la,lo])=>window.EarthWoa.at('woatemp',la,lo).catch(()=>null)));if(my!==seq[k])return;
 const mk=v=>Object.assign({},spec,{values:Float32Array.from(v)});
 const elev=mk(ev),t0=mk(wv.map(x=>x&&x.profile[0][1]!=null?x.profile[0][1]:NaN)),t100=mk(wv.map(x=>{const p=x&&x.profile.find(q=>q[0]===100);return p&&p[1]!=null?p[1]:NaN;}));
 // mask WOA below the seabed: a 100 m value is kept only where the seabed is deeper than 100 m
 for(let i=0;i<cells.length;i++){if(!(ev[i]<0))t0.values[i]=NaN;if(!(ev[i]<-100))t100.values[i]=NaN;}
 const an=A(),strat=an.diff(t0,t100),slope=new Float32Array(W*H).fill(NaN),mx=dx*111320*Math.cos((n+s)/2*D),my_=dy*111320;
 for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const z=(a,c)=>ev[(j+c)*W+(i+a)];const dzdx=((z(1,-1)+2*z(1,0)+z(1,1))-(z(-1,-1)+2*z(-1,0)+z(-1,1)))/(8*mx),dzdy=((z(-1,1)+2*z(0,1)+z(1,1))-(z(-1,-1)+2*z(0,-1)+z(1,-1)))/(8*my_);slope[j*W+i]=Math.atan(Math.hypot(dzdx,dzdy))/D;}
 state.grid={spec,zoom,elev,t0,t100,strat,slope:mk(slope),retrieved:new Date().toISOString()};log('rgrid',{bbox:[w,s,e,n],w:W,h:H,zoom,padded:!!padded});
 const heat=(g,title,unit,pal)=>{const vs=Array.from(g.values).filter(Number.isFinite);const out=el('div','ws-heat');out.append(el('p',null,title+(vs.length?' · '+fmt(Math.min(...vs),1)+' to '+fmt(Math.max(...vs),1)+' '+unit:' · no data')));if(!vs.length)return out;
  const lo=Math.min(...vs),hi=Math.max(...vs),cw=8,S=svg(W*cw,H*cw);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const v=g.values[j*W+i];if(!Number.isFinite(v))continue;add(S,'rect',{x:i*cw,y:j*cw,width:cw,height:cw,fill:pal((v-lo)/((hi-lo)||1))});}out.appendChild(S);return out;};
 const terr=x=>'hsl('+(210-170*x)+',55%,'+(30+35*x)+'%)',warm=x=>'hsl('+(240-240*x)+',80%,50%)';
const sg=an.gridStats(state.grid.strat),txt=padded+W+' × '+H+' cells of '+fmt(dx,3)+'° × '+fmt(dy,3)+'° · elevation sampled at zoom '+zoom+' · WOA23 (1°) registered onto the grid by nearest 1° cell · slope computed from the elevation grid (Horn), 0–100 m temperature difference only where the seabed is deeper than 100 m (mean '+fmt(sg.mean)+' °C over '+sg.cells+' cells)';
 b.replaceChildren(el('p','fut-title','Region grid and raster calculation'),heat(elev,'Elevation (m, MSL)','m',terr),heat(state.grid.slope,'Slope from the grid (°)','°',warm),heat(t0,'Ocean surface temperature (WOA23, °C)','°C',warm),heat(strat,'Surface − 100 m temperature (°C; stratification)','°C',warm),el('p',null,txt+'.'));
 status(k,'Region grid: '+txt+' · Terrain Tiles / ETOPO1, WOA23 annual mean (NOAA NCEI) · export as GeoTIFF or NetCDF');if(isOn('stats'))stats();}
// ---------------- P5.3 export
function sources(){const s=['Panorae Research Lab (EARTH-PRO-001 candidate)'];if(R()?.lastSeries?.())s.push('NASA POWER monthly, MERRA-2 (power.larc.nasa.gov)');if(R()?.lastSection?.())s.push('Terrain Tiles (AWS open data) / NOAA ETOPO1; NOAA NCEI WOA23');
 if(state.quakes)s.push('USGS ComCat, FDSN event service, retrieved '+state.quakes.retrieved);if(state.sounding)s.push('NOAA NCEI IGRA v2.2 station '+state.sounding.station[0]);if(state.grid)s.push('Terrain Tiles / ETOPO1 (zoom '+state.grid.zoom+'); NOAA NCEI WOA23 annual mean, 1°');return s;}
const meta=(title,params)=>({title,sources:sources(),parameters:Object.assign({points:pts()},params||{})});
function files(){const f=[],ex=E(),L=pts(),rs=R();
 if(L.length>=1){const fc=rs.geojson();f.push(['Points/line · GeoJSON','panorae-line.geojson',()=>ex.geojson(fc.features,meta('Research Lab points')),'application/geo+json'],['Points/line · KML','panorae-line.kml',()=>ex.kml(fc.features,meta('Research Lab points')),'application/vnd.google-earth.kml+xml'],['Points/line · KMZ','panorae-line.kmz',()=>ex.kmz(fc.features,meta('Research Lab points')),'application/vnd.google-earth.kmz']);}
 const xs=rs?.lastSection?.();if(xs)f.push(['Cross-section · CSV','panorae-section.csv',()=>ex.csv(['distance_m','lat','lon','elevation_m_msl','resolution_m'].concat([0,50,100,200,500,1000,2000,3000,4000,5000].map(d=>'woa_t_'+d+'m_degC')),xs.map(s=>[+s.d.toFixed(1),+s.lat.toFixed(5),+s.lon.toFixed(5),s.h,s.res?Math.round(s.res):null].concat((s.T||[]).map(x=>x[1]))),meta('Vertical cross-section',{samples:xs.length})),'text/csv']);
 const ts=rs?.lastSeries?.();if(ts){f.push(['Time series · CSV','panorae-timeseries.csv',()=>ex.csv(['decimal_year','t2m_degC'],ts.T,meta('NASA POWER monthly 2 m temperature',{point:ts.point})),'text/csv'],
  ['Time series · NetCDF','panorae-timeseries.nc',()=>ex.netcdf({dims:{time:ts.T.length},vars:[{name:'time',dims:['time'],type:'f8',attrs:{units:'decimal year',long_name:'mid-month time'},data:ts.T.map(x=>x[0])},{name:'t2m',dims:['time'],type:'f4',attrs:{units:'degC',long_name:'2 m air temperature (MERRA-2 via NASA POWER)',_FillValue:-9999},data:ts.T.map(x=>x[1])}],attrs:{latitude:ts.point.lat,longitude:ts.point.lon,featureType:'timeSeries'}},meta('NASA POWER monthly 2 m temperature',{point:ts.point})),'application/x-netcdf']);}
 if(state.stats)f.push(['Statistics · JSON','panorae-statistics.json',()=>ex.json(state.stats,meta('Research Lab statistics')),'application/json']);
 if(state.quakes)f.push(['Earthquake section · CSV','panorae-quakes.csv',()=>ex.csv(['time','magnitude','lat','lon','depth_km','along_line_m','offset_m','place','usgs_id'],state.quakes.events.map(e=>[e.t,e.m,e.lat,e.lon,e.depth,Math.round(e.along),Math.round(e.off),e.place,e.id]),meta('Earthquake depth section',{buffer_m:150000,minmag:4,since:'1990-01-01',query:state.quakes.query})),'text/csv']);
 if(state.sounding)f.push(['Sounding · CSV','panorae-sounding.csv',()=>ex.csv(['pressure_hPa','height_m','t_degC','td_degC','rh_pct','wdir_deg','wspd_ms'],state.sounding.levels.map(l=>[l.p,l.z,l.t,l.td,l.rh,l.wd,l.ws]),meta('Radiosonde sounding '+state.sounding.station[0],{launch:state.sounding.time})),'text/csv']);
 if(state.grid){const g=state.grid;for(const [k2,nm,u] of [['elev','elevation','m'],['slope','slope','degree'],['t0','woa_t_surface','degC'],['strat','woa_t_0_minus_100m','degC']])f.push(['Grid '+nm+' · GeoTIFF','panorae-'+nm+'.tif',()=>ex.geotiff(Object.assign({},g[k2],{nodata:-9999}),meta('Region grid '+nm+' ('+u+')',{bbox:[g.spec.west,g.spec.north-g.spec.h*g.spec.dy,g.spec.west+g.spec.w*g.spec.dx,g.spec.north]})),'image/tiff']);
  f.push(['Region grid · NetCDF (all layers)','panorae-grid.nc',()=>{const s=g.spec,la=[...Array(s.h)].map((_,j)=>s.north-(j+.5)*s.dy),lo=[...Array(s.w)].map((_,i)=>s.west+(i+.5)*s.dx);
   const v=(name,src,units,ln)=>({name,dims:['lat','lon'],type:'f4',attrs:{units,long_name:ln,_FillValue:-9999},data:src.values});
   return ex.netcdf({dims:{lat:s.h,lon:s.w},vars:[{name:'lat',dims:['lat'],type:'f8',attrs:{units:'degrees_north',standard_name:'latitude'},data:la},{name:'lon',dims:['lon'],type:'f8',attrs:{units:'degrees_east',standard_name:'longitude'},data:lo},
    v('elevation',g.elev,'m','elevation above mean sea level (EGM96)'),v('slope',g.slope,'degree','slope from elevation grid (Horn)'),v('t_surface',g.t0,'degC','WOA23 annual mean temperature at 0 m'),v('t_100m',g.t100,'degC','WOA23 annual mean temperature at 100 m'),v('t_0_minus_100m',g.strat,'degC','surface minus 100 m temperature')]},meta('Region grid'));},'application/x-netcdf']);}
 const charts=[...document.querySelectorAll('.rl-panel svg, .ws-panel svg')];charts.forEach((s,i)=>{f.push(['Chart '+(i+1)+' · SVG','panorae-chart-'+(i+1)+'.svg',()=>ex.svgText(s,meta('Chart '+(i+1))),'image/svg+xml'],['Chart '+(i+1)+' · PNG','panorae-chart-'+(i+1)+'.png',()=>ex.png(s),'image/png']);});
 if(f.length)f.push(['Report · HTML','panorae-report.html',()=>report(),'text/html']);return f;}
function report(){const sec=[],s=state;const panelText=sel=>document.querySelector(sel)?.textContent||'';
 if(pts().length)sec.push({heading:'Study area',text:pts().length+' points: '+pts().map(p=>fmt(p.lat,4)+'°, '+fmt(p.lon,4)+'°').join('; ')+'. '+panelText('.rl-measure')});
 for(const [sel,h] of [['.rl-xs','Vertical cross-section'],['.rl-ts','Time series'],['.ws-ptprof','Point profile'],['.ws-qsection','Earthquake depth section'],['.ws-atmprof','Atmospheric profile'],['.ws-stats','Statistics'],['.ws-rgrid','Region grid']]){const n=document.querySelector(sel);if(!n||!n.textContent.trim()||n.hidden)continue;
  sec.push({heading:h,text:[...n.querySelectorAll('p')].map(p=>p.textContent).join(' '),svg:[...n.querySelectorAll('svg')].map(x=>E().svgText(x,{})).join('')});}
 if(project)sec.push({heading:'Workflow',table:{cols:['#','step','parameters','time'],rows:project.workflow.map(w=>[w.n,w.op,JSON.stringify(w.params),w.time])}});
 return E().report({title:(project?project.name:'Panorae study')+' · report',sections:sec,meta:meta('Panorae study report',{project:project?{id:project.project,version:project.version}:null})});}
let exportSig='';
function exportBox(){const k='export',b=box(k),f=files(),sig=f.map(x=>x[1]).join('|');if(sig===exportSig&&b.childElementCount)return;exportSig=sig;const out=[el('p','fut-title','Export')];
 if(!f.length){out.push(el('p',null,'Nothing to export yet: draw points or run a Research Lab tool.'));b.replaceChildren(...out);status(k,'Export: nothing to export yet; draw points or run a Research Lab tool.');return;}
 const bar=el('div','ws-export');for(const [label,name,make,type] of f){const bt=el('button',null,label);bt.type='button';bt.dataset.file=name;
  bt.addEventListener('click',async()=>{bt.disabled=true;try{const d=await make();const n=E().download(name,d,type);log('export',{file:name,bytes:n});bt.title=name+' · '+n.toLocaleString('en')+' bytes';}catch(e){bt.title='Export failed: '+(e.message||e);bt.classList.add('ws-err');}finally{bt.disabled=false;}});bar.appendChild(bt);}
 out.push(bar,el('p',null,'Every file records its sources, creation time, CRS (EPSG:4326, WGS 84) and parameters. GeoTIFF and NetCDF hold float32 values; missing cells are −9999.'));b.replaceChildren(...out);
 status(k,'Export: '+f.length+' files available ('+[...new Set(f.map(x=>x[1].split('.').pop().toUpperCase()))].join(', ')+') · generated in the browser, with sources, time, CRS and parameters inside each file');}
// ---------------- P5.4 projects
async function projectsBox(){const k='projects',b=box(k),pr=P();const out=[el('p','fut-title','Research project')];
 if(!project)project=pr.create('Untitled study');
 const name=el('input');name.value=project.name;name.setAttribute('aria-label','Project name');name.addEventListener('change',()=>{project.name=name.value.trim()||'Untitled study';});
 const bar=el('div','ws-proj'),btn=(t,f)=>{const x=el('button',null,t);x.type='button';x.addEventListener('click',f);bar.appendChild(x);return x;};
 const msg=el('p','ws-msg');
 btn('New',()=>{project=pr.create('Untitled study');R().set([]);for(const x in state)state[x]=null;projectsBox();});
 btn('Save version',async()=>{try{snapshot();const r=await pr.save(project,'');msg.textContent='Saved version '+r.version+' at '+r.saved.slice(0,19).replace('T',' ')+' UTC in '+r.storage+'.';await listVersions();}catch(e){msg.textContent='Save failed: '+(e.message||e);}});
 btn('Replay workflow',async()=>{try{const r=await replay();msg.textContent=r;}catch(e){msg.textContent='Replay failed: '+(e.message||e);}});
 const list=el('div','ws-versions');out.push(name,bar,msg,list,el('p',null,'Stored in this browser only ('+pr.storage()+'). The unified Sercle Account is reserved but not connected in this candidate; nothing is uploaded.'));b.replaceChildren(...out);
 async function listVersions(){const vs=await pr.versions(project.project);list.replaceChildren(...vs.map(v=>{const x=el('button',null,'v'+v.version+' · '+v.saved.slice(0,16).replace('T',' '));x.type='button';x.addEventListener('click',async()=>{const r=await pr.load(project.project,v.version);restore(r);msg.textContent='Restored version '+v.version+'.';});return x;}));}
 await listVersions();status(k,'Research project "'+project.name+'": '+project.workflow.length+' workflow steps · save versions, restore and replay · this browser only (IndexedDB); Sercle Account not connected');}
function snapshot(){project.region=pts();project.results=JSON.parse(JSON.stringify({pt:state.pt,stats:state.stats,quakes:state.quakes&&{n:state.quakes.events.length,query:state.quakes.query,retrieved:state.quakes.retrieved},
  sounding:state.sounding&&{station:state.sounding.station,time:state.sounding.time,levels:state.sounding.levels.length},grid:state.grid&&{spec:state.grid.spec,zoom:state.grid.zoom,stats:{elev:A().gridStats(state.grid.elev),strat:A().gridStats(state.grid.strat)}}}));
 project.data=[];if(state.grid)project.data.push({name:'region grid',source:'Terrain Tiles / ETOPO1; WOA23',retrieved:state.grid.retrieved,values:{elev:Array.from(state.grid.elev.values),t0:Array.from(state.grid.t0.values),t100:Array.from(state.grid.t100.values)}});
 if(state.quakes)project.data.push({name:'earthquakes',source:'USGS ComCat',retrieved:state.quakes.retrieved,values:state.quakes.events});
 project.charts=[...document.querySelectorAll('.rl-panel svg, .ws-panel svg')].map(s=>E().svgText(s,{}));project.citations=sources();}
function restore(r){project=r;R().set(r.region||[]);}
async function replay(){if(!project||!project.region?.length)throw Error('save a version with a study area first');const saved=project.results||{};R().set(project.region);
 const done=[];if(saved.grid){await rgrid();const s=A().gridStats(state.grid.elev);done.push('region grid elevation mean '+fmt(s.mean,3)+' m (saved '+fmt(saved.grid.stats.elev.mean,3)+')'+(Math.abs(s.mean-saved.grid.stats.elev.mean)<1e-6?' identical':' differs'));}
 if(saved.pt){await ptprof();done.push('point elevation '+fmt(state.pt.elevation,1)+' m (saved '+fmt(saved.pt.elevation,1)+')'+(state.pt.elevation===saved.pt.elevation?' identical':' differs'));}
 return done.length?'Replayed: '+done.join('; ')+'.':'Nothing replayable in this version (region grid and point profile are replayed).';}
// ---------------- wiring
function refresh(force){const on=KEYS.filter(isOn);for(const k of KEYS)if(!isOn(k))status(k,'');
 if(!on.length){panel?.remove();panel=null;exportSig='';return;}ensure();for(const k of KEYS){const b=box(k);b.hidden=!isOn(k);if(!isOn(k)){b.replaceChildren();if(k==='export')exportSig='';}}
 const key=JSON.stringify(pts());const changed=force||key!==lastPts;lastPts=key;
 if(isOn('ptprof')&&(changed||!state.pt))void ptprof();if(isOn('qsection')&&(changed||!state.quakes))void qsection();if(isOn('atmprof')&&(changed||!state.sounding))void atmprof();
 if(isOn('rgrid')&&(changed||!state.grid))void rgrid();if(isOn('stats'))stats();if(isOn('export'))exportBox();if(isOn('projects'))void projectsBox();}
let timer=null;
function sync(C,viewer,on){ctx={C,viewer};refresh(false);if(!timer)timer=setInterval(()=>{if(KEYS.some(isOn)){const key=JSON.stringify(pts());if(key!==lastPts)refresh(false);else if(isOn('export'))exportBox();}},1500);}
window.EarthWorkspace={sync,state:()=>state,project:()=>project,files:()=>files().map(f=>f[1]),make:name=>{const f=files().find(x=>x[1]===name);return f?f[2]():null;},report,replay,snapshot,refresh};
})();
