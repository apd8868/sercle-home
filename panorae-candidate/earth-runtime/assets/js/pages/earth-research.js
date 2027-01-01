/* Research Lab tools on the globe.
   - measure: click points; geodesic distances and initial bearings on the WGS84 ellipsoid (Cesium EllipsoidGeodesic),
     polygon area on the authalic sphere (R = 6,371,007.2 m, spherical excess; < 0.5 % from the ellipsoidal area),
     undo / clear / GeoJSON export of the drawn line or polygon.
   - xsection: vertical cross-section along the same line: 64 samples spaced by geodesic distance; surface elevation
     and seabed from the runtime terrain (Terrain Tiles on land, ETOPO1 at sea; metres above EGM96 mean sea level) and
     WOA23 annual mean ocean temperature at 10 standard depths (NOAA NCEI, 1 degree, bundled), masked below the seabed.
   Both tools share the line; while either is on, a click adds a point instead of opening the point query. */
(function(){
'use strict';
const RA=6371007.2,D=Math.PI/180,NS='http://www.w3.org/2000/svg';
let ctx=null,pts=[],drawn=null,panel=null,xsSeq=0,lastXs=null;
const isOn=k=>!!window.EarthLayerControl?.isOn(k);
const TS=['tseries','compare','uncert'];
const WS=['ptprof','qsection','atmprof','stats','rgrid','export','projects'];   // phase-5 workspace tools also draw on these points
const active=()=>isOn('measure')||isOn('xsection')||TS.some(isOn)||WS.some(isOn);
function geod(C,a,b){const g=new C.EllipsoidGeodesic(C.Cartographic.fromDegrees(a.lon,a.lat),C.Cartographic.fromDegrees(b.lon,b.lat),C.Ellipsoid.WGS84);return {m:g.surfaceDistance,az:((C.Math.toDegrees(g.startHeading)%360)+360)%360,g};}
function area(P){   // spherical excess on the authalic sphere, m^2 (polygon closed implicitly)
 if(P.length<3)return null;let s=0;
 for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];let dl=(b.lon-a.lon)*D;if(dl>Math.PI)dl-=2*Math.PI;if(dl<-Math.PI)dl+=2*Math.PI;s+=dl*(2+Math.sin(a.lat*D)+Math.sin(b.lat*D));}
 return Math.abs(s*RA*RA/2);
}
const km=m=>m>=1e6?(m/1000).toFixed(1)+' km':m>=1000?(m/1000).toFixed(2)+' km':m.toFixed(1)+' m';
const km2=m=>m>=1e8?Math.round(m/1e6).toLocaleString('en')+' km²':(m/1e6).toFixed(2)+' km²';
function redraw(){const {C,viewer}=ctx||{};if(!viewer)return;if(drawn){viewer.scene.primitives.remove(drawn);drawn=null;}
 if(!active()||!pts.length){viewer.scene.requestRender();return;}
 const grp=new C.PrimitiveCollection(),pc=new C.PointPrimitiveCollection();
 pts.forEach((p,i)=>pc.add({position:C.Cartesian3.fromDegrees(p.lon,p.lat),pixelSize:9,color:i?C.Color.fromCssColorString('#ffd166'):C.Color.fromCssColorString('#7ee081'),outlineColor:C.Color.BLACK,outlineWidth:2,disableDepthTestDistance:Number.POSITIVE_INFINITY}));
 grp.add(pc);
 if(pts.length>1){const ring=isOn('measure')&&pts.length>2&&closed?pts.concat([pts[0]]):pts;
  grp.add(new C.Primitive({geometryInstances:new C.GeometryInstance({geometry:new C.PolylineGeometry({positions:C.Cartesian3.fromDegreesArray(ring.flatMap(p=>[p.lon,p.lat])),width:3,arcType:C.ArcType.GEODESIC,vertexFormat:C.PolylineColorAppearance.VERTEX_FORMAT}),attributes:{color:C.ColorGeometryInstanceAttribute.fromColor(C.Color.fromCssColorString('#ffd166'))}}),appearance:new C.PolylineColorAppearance(),asynchronous:false}));}
 drawn=viewer.scene.primitives.add(grp);viewer.scene.requestRender();}
let closed=false;
function geojson(){const c=pts.map(p=>[+p.lon.toFixed(6),+p.lat.toFixed(6)]);
 const geometry=closed&&pts.length>2?{type:'Polygon',coordinates:[c.concat([c[0]])]}:{type:'LineString',coordinates:c};
 return {type:'FeatureCollection',features:[{type:'Feature',geometry,properties:{tool:'Panorae Research Lab measurement',datum:'WGS84',length_m:+total().toFixed(1),area_m2:closed?+(area(pts)||0).toFixed(0):null,area_method:'spherical excess, authalic sphere R=6371007.2 m',created:new Date().toISOString()}}]};}
function total(){const {C}=ctx;let t=0;for(let i=1;i<pts.length;i++)t+=geod(C,pts[i-1],pts[i]).m;if(closed&&pts.length>2)t+=geod(C,pts[pts.length-1],pts[0]).m;return t;}
function ensurePanel(){if(panel)return panel;panel=document.createElement('section');panel.className='prem-panel rl-panel';
 const h=document.createElement('strong');h.textContent='Research Lab · click the globe to add points';
 const bar=document.createElement('div');bar.className='rl-bar';
 const btn=(t,f)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.addEventListener('click',f);bar.appendChild(b);return b;};
 btn('Undo',()=>{pts.pop();update();}).className='rl-undo';btn('Clear',()=>{pts=[];closed=false;update();}).className='rl-clear';
 btn('Close polygon',()=>{closed=!closed;update();}).className='rl-close';
 btn('Export GeoJSON',()=>{if(pts.length<2)return;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(geojson(),null,1)],{type:'application/geo+json'}));a.download='panorae-measurement.geojson';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1000);}).className='rl-export';
 const m=document.createElement('div');m.className='rl-measure';const x=document.createElement('div');x.className='rl-xs';const ts=document.createElement('div');ts.className='rl-ts';
 panel.append(h,bar,m,x,ts);document.body.appendChild(panel);return panel;}
function measureText(){const {C}=ctx;if(pts.length<2)return pts.length?'1 point: '+pts[0].lat.toFixed(4)+'°, '+pts[0].lon.toFixed(4)+'°. Add another.':'No points yet.';
 const seg=[];for(let i=1;i<pts.length;i++){const g=geod(C,pts[i-1],pts[i]);seg.push(km(g.m)+' at '+g.az.toFixed(1)+'°');}
 const a=closed&&pts.length>2?area(pts):null;
 return pts.length+' points · total '+km(total())+(closed&&pts.length>2?' (closed)':'')+' · segments: '+seg.join('; ')+(a!=null?' · area '+km2(a):'');}
function update(){
 const mOn=isOn('measure'),xOn=isOn('xsection');
 if(!mOn)window.EarthStatus?.set('measure-status','');if(!xOn)window.EarthStatus?.set('xsection-status','');
 for(const k of TS)if(!isOn(k))window.EarthStatus?.set(k+'-status','');
 if(!mOn&&!xOn&&!TS.some(isOn)){panel?.remove();panel=null;redraw();return;}   // workspace-only: points drawn, no Research Lab panel
 ensurePanel();panel.querySelector('.rl-close').textContent=closed?'Open line':'Close polygon';panel.querySelector('.rl-close').disabled=!mOn||pts.length<3;
 // buttons are enabled only when they can act (no silent no-ops): undo/clear need a point, export needs a line
 panel.querySelector('.rl-undo').disabled=!pts.length;panel.querySelector('.rl-clear').disabled=!pts.length;panel.querySelector('.rl-export').disabled=pts.length<2;
 for(const [c,t] of [['.rl-undo','Remove the last point'],['.rl-clear','Remove all points'],['.rl-export',pts.length<2?'Add at least two points to export':'Download the line or polygon as GeoJSON'],['.rl-close',!mOn?'Turn on Spatial measurement to close a polygon':pts.length<3?'Add at least three points to close a polygon':'Close or open the polygon']])panel.querySelector(c).title=t;
 const mt=measureText();panel.querySelector('.rl-measure').textContent=mOn?mt:'';
 if(mOn)window.EarthStatus?.set('measure-status','Spatial measurement: '+mt+' · geodesic on the WGS84 ellipsoid (Cesium EllipsoidGeodesic); bearings are initial azimuths from north; area by spherical excess on the authalic sphere · export as GeoJSON');
 redraw();
 if(xOn)void xsection();else panel.querySelector('.rl-xs').replaceChildren();
 if(TS.some(isOn))void analysis();else panel.querySelector('.rl-ts').replaceChildren();
}
// ---- Time series, dataset comparison, uncertainty at the last clicked point ----
// NASA POWER (power.larc.nasa.gov; MERRA-2 based; NASA open data, citation requested), direct browser request.
const POWER='https://power.larc.nasa.gov/api/temporal/';let tsSeq=0,lastTs=null;const cache={};
const pget=u=>cache[u]||(cache[u]=fetch(u,{signal:AbortSignal.timeout(45000)}).then(r=>{if(!r.ok)throw Error('NASA POWER '+r.status);return r.json();}).catch(e=>{delete cache[u];throw e;}));
const tq=df=>{const z=1.959964;return z+(z**3+z)/(4*df)+(5*z**5+16*z**3+3*z)/(96*df*df)+(3*z**7+19*z**5+17*z**3-15*z)/(384*df**3);};   // Student t 97.5 % (Cornish-Fisher)
function trend(x,y){   // OLS slope with lag-1 autocorrelation adjustment of the sample size (Santer et al. 2000)
 const n=x.length,mx=x.reduce((a,b)=>a+b,0)/n,my=y.reduce((a,b)=>a+b,0)/n;let sxx=0,sxy=0;for(let i=0;i<n;i++){sxx+=(x[i]-mx)**2;sxy+=(x[i]-mx)*(y[i]-my);}
 const b=sxy/sxx,a=my-b*mx,e=y.map((v,i)=>v-a-b*x[i]);let c0=0,c1=0;for(let i=0;i<n;i++){c0+=e[i]*e[i];if(i)c1+=e[i]*e[i-1];}
 const r1=Math.max(0,c1/c0),ne=Math.max(3,n*(1-r1)/(1+r1)),se=Math.sqrt(c0/(ne-2)/sxx),h=tq(ne-2)*se;return {b,a,se,h,r1,ne,n};}
function pt(){return pts.length?pts[pts.length-1]:null;}
async function analysis(){
 const my=++tsSeq,box=panel?.querySelector('.rl-ts');if(!box)return;const p=pt();
 if(!p){box.textContent='Time series: click a point on the globe.';for(const k of TS)if(isOn(k))window.EarthStatus?.set(k+'-status',({tseries:'Time series',compare:'Dataset comparison',uncert:'Uncertainty'})[k]+': click a point on the globe.');return;}
 const la=p.lat.toFixed(3),lo=p.lon.toFixed(3),y1=new Date().getUTCFullYear()-1;box.textContent='Loading NASA POWER for '+la+'°, '+lo+'°…';
 const out=document.createDocumentFragment(),svg=(W,H)=>{const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 '+W+' '+H);s.setAttribute('width',String(W));s.setAttribute('height',String(H));return s;};
 const add=(s,n,a,t)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(t)e.textContent=t;s.appendChild(e);return e;};
 try{
  let j=null,end=y1;for(const y of [y1,y1-1]){try{j=await pget(POWER+'monthly/point?parameters=T2M,PRECTOTCORR&community=RE&longitude='+lo+'&latitude='+la+'&start=1981&end='+y+'&format=JSON');end=y;break;}catch(e){if(y===y1-1)throw e;}}
  if(my!==tsSeq)return;
  const P=j.properties.parameter,fill=j.header.fill_value,mon=k=>Object.entries(P[k]).filter(([d])=>d.slice(4)!=='13').map(([d,v])=>[+d.slice(0,4)+(+d.slice(4)-0.5)/12,v===fill?null:v]);
  const ann=k=>Object.entries(P[k]).filter(([d])=>d.slice(4)==='13').map(([d,v])=>[+d.slice(0,4),v===fill?null:v]).filter(x=>x[1]!=null);
  const T=mon('T2M'),TA=ann('T2M'),PA=ann('PRECTOTCORR'),t0=TA[0][0],t1=TA[TA.length-1][0];
  const tr=trend(TA.map(x=>x[0]),TA.map(x=>x[1])),trp=trend(PA.map(x=>x[0]),PA.map(x=>x[1]));lastTs={point:p,T,TA,PA,tr,trp};
  const cell='NASA POWER monthly (MERRA-2, 0.5° × 0.625°), '+t0+'–'+t1+', '+la+'°, '+lo+'°';
  if(isOn('tseries')||isOn('uncert')){
   const W=420,H=120,l=34,r=8,X=y=>l+(y-t0)/(t1+1-t0)*(W-l-r),vs=T.map(x=>x[1]).filter(v=>v!=null),lo_=Math.floor(Math.min(...vs)),hi=Math.ceil(Math.max(...vs)),Y=v=>6+(1-(v-lo_)/((hi-lo_)||1))*(H-22),s=svg(W,H);
   for(const v of [lo_,(lo_+hi)/2,hi])add(s,'text',{x:2,y:Y(v)+3,fill:'#9aa4b2','font-size':9},(+v.toFixed(0))+' °C');
   for(let y=Math.ceil(t0/10)*10;y<=t1;y+=10)add(s,'text',{x:X(y),y:H-4,fill:'#9aa4b2','font-size':9,'text-anchor':'middle'},String(y));
   add(s,'polyline',{points:T.filter(x=>x[1]!=null).map(x=>X(x[0])+','+Y(x[1])).join(' '),fill:'none',stroke:'#5ac8fa','stroke-width':.8,'stroke-opacity':.6});
   add(s,'polyline',{points:TA.map(x=>X(x[0]+0.5)+','+Y(x[1])).join(' '),fill:'none',stroke:'#ffd166','stroke-width':1.8});
   if(isOn('uncert')){const f=(y,d)=>tr.a+(tr.b+d)*y,xm=(t0+t1)/2,g=y=>tr.a+tr.b*y,up=[],dn=[];for(let y=t0;y<=t1;y++){const sp=Math.abs(y-xm)*tr.h;up.push(X(y+0.5)+','+Y(g(y)+sp));dn.unshift(X(y+0.5)+','+Y(g(y)-sp));}
    add(s,'polygon',{points:up.concat(dn).join(' '),fill:'#ff9f43','fill-opacity':.25});}
   add(s,'line',{x1:X(t0+0.5),x2:X(t1+0.5),y1:Y(tr.a+tr.b*t0),y2:Y(tr.a+tr.b*t1),stroke:'#ff9f43','stroke-width':1.5});
   const h=document.createElement('p');h.className='fut-title';h.textContent='Time series: 2 m air temperature (monthly blue, annual yellow, trend orange)';out.append(h,s);
   const tp=document.createElement('p');tp.textContent=cell+': annual mean '+(TA.reduce((a,b)=>a+b[1],0)/TA.length).toFixed(2)+' °C; trend '+(tr.b*10>=0?'+':'')+(tr.b*10).toFixed(2)+' °C/decade'+(isOn('uncert')?' ± '+(tr.h*10).toFixed(2)+' (95 %)':'')+'; precipitation '+(PA.reduce((a,b)=>a+b[1],0)/PA.length).toFixed(2)+' mm/day, trend '+(trp.b*10>=0?'+':'')+(trp.b*10).toFixed(2)+' mm/day per decade'+(isOn('uncert')?' ± '+(trp.h*10).toFixed(2):'')+'.';out.appendChild(tp);
   if(isOn('tseries'))window.EarthStatus?.set('tseries-status','Time series at '+la+'°, '+lo+'°: '+t0+'–'+t1+' monthly 2 m temperature and corrected precipitation; temperature trend '+(tr.b*10>=0?'+':'')+(tr.b*10).toFixed(2)+' °C/decade (least squares on annual means) · NASA POWER, MERRA-2 reanalysis, 0.5° × 0.625° · reanalysis, not a station record');
   if(isOn('uncert'))window.EarthStatus?.set('uncert-status','Uncertainty: temperature trend '+(tr.b*10).toFixed(2)+' ± '+(tr.h*10).toFixed(2)+' °C/decade, 95 % interval with lag-1 autocorrelation '+tr.r1.toFixed(2)+' (effective n '+tr.ne.toFixed(1)+' of '+tr.n+' years, Santer et al. 2000)'+(Math.abs(tr.b)>tr.h?'; trend distinguishable from zero':'; trend not distinguishable from zero')+' · statistical uncertainty of the fit only, not of the reanalysis itself');
  }
  if(isOn('compare')){
   const g=window.EarthGpcp?await window.EarthGpcp.series(p.lat,p.lon):null;if(!g)throw Error('GPCP grid unavailable');
   const a=g.months[0][0].replace('-',''),b=g.months[g.months.length-1][0].replace('-','');
   const d=await pget(POWER+'daily/point?parameters=PRECTOTCORR&community=RE&longitude='+lo+'&latitude='+la+'&start='+a+'01&end='+b+String(new Date(Date.UTC(+b.slice(0,4),+b.slice(4,6),0)).getUTCDate())+'&format=JSON');if(my!==tsSeq)return;
   const dv=d.properties.parameter.PRECTOTCORR,df=d.header.fill_value,acc={};for(const [k,v] of Object.entries(dv)){if(v===df)continue;const m=k.slice(0,4)+'-'+k.slice(4,6);(acc[m]=acc[m]||[]).push(v);}
   const pairs=g.months.map(([m,v])=>[m,v,acc[m]&&acc[m].length>=20?acc[m].reduce((x,y)=>x+y,0)/acc[m].length:null]).filter(x=>x[1]!=null&&x[2]!=null);
   if(pairs.length<3)throw Error('fewer than 3 overlapping months');
   const n=pairs.length,dif=pairs.map(x=>x[2]-x[1]),bias=dif.reduce((x,y)=>x+y,0)/n,sd=Math.sqrt(dif.reduce((x,y)=>x+(y-bias)**2,0)/(n-1)),rmsd=Math.sqrt(dif.reduce((x,y)=>x+y*y,0)/n);
   const ma=pairs.reduce((x,y)=>x+y[1],0)/n,mb=pairs.reduce((x,y)=>x+y[2],0)/n;let sab=0,saa=0,sbb=0;for(const [,u,v] of pairs){sab+=(u-ma)*(v-mb);saa+=(u-ma)**2;sbb+=(v-mb)**2;}const rr=saa&&sbb?sab/Math.sqrt(saa*sbb):null,ci=tq(n-1)*sd/Math.sqrt(n);
   const W=420,H=110,l=34,r=8,mx=Math.max(1,...pairs.flatMap(x=>[x[1],x[2]])),X=i=>l+(i+0.5)/n*(W-l-r),Y=v=>6+(1-v/mx)*(H-22),s=svg(W,H),bw=(W-l-r)/n/3;
   pairs.forEach((x,i)=>{add(s,'rect',{x:X(i)-bw,y:Y(x[1]),width:bw,height:Y(0)-Y(x[1]),fill:'#5ac8fa'});add(s,'rect',{x:X(i),y:Y(x[2]),width:bw,height:Y(0)-Y(x[2]),fill:'#c39bff'});add(s,'text',{x:X(i),y:H-4,fill:'#9aa4b2','font-size':8,'text-anchor':'middle'},x[0].slice(2));});
   for(const v of [0,mx/2,mx])add(s,'text',{x:2,y:Y(v)+3,fill:'#9aa4b2','font-size':9},v.toFixed(1));
   const h=document.createElement('p');h.className='fut-title';h.textContent='Dataset comparison: monthly precipitation, mm/day (GPCP blue, NASA POWER purple)';out.append(h,s);
   const txt=n+' months '+pairs[0][0]+' to '+pairs[n-1][0]+': GPCP v2.3 mean '+ma.toFixed(2)+', POWER '+mb.toFixed(2)+' mm/day; POWER − GPCP bias '+(bias>=0?'+':'')+bias.toFixed(2)+(isOn('uncert')?' ± '+ci.toFixed(2)+' (95 %)':'')+', RMSD '+rmsd.toFixed(2)+', correlation '+(rr==null?'unavailable':rr.toFixed(2));
   const cp=document.createElement('p');cp.textContent=txt+'. GPCP cell '+g.cell.join(', ')+' (2.5°) vs POWER point (0.5° × 0.625°): part of any difference is scale.';out.appendChild(cp);
   window.EarthStatus?.set('compare-status','Dataset comparison at '+la+'°, '+lo+'°: '+txt+' · GPCP v2.3 monthly (NOAA NCEI, bundled) vs NASA POWER corrected precipitation (MERRA-2, daily averaged to months, at least 20 days)');
   lastTs.compare={pairs,bias,sd,rmsd,r:rr,ci};
   if(isOn('uncert'))window.EarthStatus?.set('uncert-status',(document.querySelector('.panel-note .uncert-status')?.textContent||'Uncertainty:')+' · comparison bias '+bias.toFixed(2)+' ± '+ci.toFixed(2)+' mm/day (95 %, t with '+(n-1)+' df)');
  }
  if(my!==tsSeq)return;box.replaceChildren(out);
 }catch(e){if(my!==tsSeq)return;box.textContent='Time series unavailable: '+(e.message||e);for(const k of TS)if(isOn(k))window.EarthStatus?.fail(k+'-status',({tseries:'Time series',compare:'Dataset comparison',uncert:'Uncertainty'})[k],'NASA POWER / GPCP',e);}
}
async function xsection(){
 const my=++xsSeq,box=panel?.querySelector('.rl-xs');if(!box)return;
 if(pts.length<2){box.textContent='Cross-section: add at least two points.';window.EarthStatus?.set('xsection-status','Vertical cross-section: add at least two points on the globe.');return;}
 const {C}=ctx,N=64,segs=[];let L=0;for(let i=1;i<pts.length;i++){const g=geod(C,pts[i-1],pts[i]);segs.push([L,g]);L+=g.m;}
 const S=[];for(let q=0;q<N;q++){const d=L*q/(N-1);let s=segs[segs.length-1];for(const x of segs)if(d<=x[0]+x[1].m){s=x;break;}
  const c=s[1].g.interpolateUsingSurfaceDistance(Math.min(s[1].m,d-s[0]));S.push({d,lat:C.Math.toDegrees(c.latitude),lon:C.Math.toDegrees(c.longitude)});}
 box.textContent='Cross-section: sampling '+N+' points…';
 const surf=window.EarthSurface,woa=window.EarthWoa;
 const res=await Promise.all(S.map(async s=>{const [e,w]=await Promise.all([surf?surf.elevationAt(s.lat,s.lon,10).catch(()=>null):null,woa?woa.at('woatemp',s.lat,s.lon).catch(()=>null):null]);return {...s,h:e?e.elevation:null,res:e?e.resolution:null,T:w?w.profile:null};}));
 if(my!==xsSeq||!panel)return;lastXs=res;
 const W=420,H1=90,H2=130,l=44,r=8,X=d=>l+d/L*(W-l-r);
 const hs=res.map(s=>s.h).filter(v=>v!=null),hmin=Math.min(0,...hs),hmax=Math.max(0,...hs),Yh=v=>6+(1-(v-hmin)/((hmax-hmin)||1))*(H1-20);
 const s1=document.createElementNS(NS,'svg');s1.setAttribute('viewBox','0 0 '+W+' '+H1);s1.setAttribute('width',String(W));s1.setAttribute('height',String(H1));
 const add=(s,n,a,t)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(t)e.textContent=t;s.appendChild(e);return e;};
 add(s1,'line',{x1:l,x2:W-r,y1:Yh(0),y2:Yh(0),stroke:'#5a6b80','stroke-dasharray':'2 3'});
 const poly=res.filter(s=>s.h!=null).map(s=>X(s.d)+','+Yh(s.h));add(s1,'polygon',{points:X(0)+','+(H1-14)+' '+poly.join(' ')+' '+X(L)+','+(H1-14),fill:'#8a7a5a','fill-opacity':.7,stroke:'#d6c4a0'});
 for(const v of [hmin,0,hmax])add(s1,'text',{x:2,y:Yh(v)+3,fill:'#9aa4b2','font-size':9},Math.round(v)+' m');
 add(s1,'text',{x:W-r,y:H1-3,fill:'#9aa4b2','font-size':9,'text-anchor':'end'},km(L));add(s1,'text',{x:l,y:H1-3,fill:'#9aa4b2','font-size':9},'0');
 const dep=[0,50,100,200,500,1000,2000,3000,4000,5000],maxd=Math.min(5000,Math.max(200,-hmin)),Yd=z=>6+z/maxd*(H2-20);
 const s2=document.createElementNS(NS,'svg');s2.setAttribute('viewBox','0 0 '+W+' '+H2);s2.setAttribute('width',String(W));s2.setAttribute('height',String(H2));
 const tc=t=>{const x=Math.max(0,Math.min(1,(t+2)/32)),h=240-240*x;return 'hsl('+h+',85%,'+(45+10*(1-Math.abs(x-.5)*2))+'%)';};
 let wet=0,tmin=Infinity,tmax=-Infinity;const cw=(W-l-r)/(N-1);
 res.forEach(s=>{if(!s.T)return;for(let q=0;q<dep.length;q++){const z0=dep[q],z1=q+1<dep.length?dep[q+1]:5500;if(z0>=maxd)break;const v=s.T[q]?.[1];if(v==null)continue;if(s.h!=null&&-s.h<z0)continue;
  wet++;tmin=Math.min(tmin,v);tmax=Math.max(tmax,v);add(s2,'rect',{x:X(s.d)-cw/2,y:Yd(z0),width:cw+0.5,height:Math.max(1,Yd(Math.min(z1,maxd,s.h!=null?-s.h:z1))-Yd(z0)),fill:tc(v)});}});
 const sb=res.filter(s=>s.h!=null).map(s=>X(s.d)+','+Yd(Math.min(maxd,Math.max(0,-s.h))));add(s2,'polyline',{points:sb.join(' '),fill:'none',stroke:'#d6c4a0','stroke-width':1.5});
 for(const z of [0,maxd/2,maxd])add(s2,'text',{x:2,y:Yd(z)+3,fill:'#9aa4b2','font-size':9},Math.round(z)+' m');
 const t1=document.createElement('p');t1.className='fut-title';t1.textContent='Vertical cross-section · surface elevation (m, EGM96)';
 const t2=document.createElement('p');t2.className='fut-title';t2.textContent='Ocean temperature (WOA23 annual mean, °C; blue cold → red warm), seabed line';
 const ocean=res.filter(s=>s.h!=null&&s.h<0).length,nores=res.filter(s=>s.h==null).length;
 const p=document.createElement('p');p.textContent=km(L)+' along the line · '+N+' samples every '+km(L/(N-1))+' · elevation '+Math.round(hmin)+' to '+Math.round(hmax)+' m'+(nores?' ('+nores+' samples unavailable)':'')+' · '+ocean+' samples over ocean'+(wet?', temperature '+tmin.toFixed(1)+' to '+tmax.toFixed(1)+' °C in '+wet+' cells':', no ocean temperature on this line')+'. WOA is a 1° climatology at standard depths; cells are coloured down to the sampled seabed.';
 box.replaceChildren(t1,s1,t2,s2,p);
 window.EarthStatus?.set('xsection-status','Vertical cross-section: '+km(L)+', '+N+' samples · elevation '+Math.round(hmin)+' to '+Math.round(hmax)+' m (Terrain Tiles on land, ETOPO1 at sea, zoom 10, EGM96) · '+(wet?'ocean temperature '+tmin.toFixed(1)+' to '+tmax.toFixed(1)+' °C (WOA23 annual mean, NOAA NCEI, 1°, 10 depths)':'no ocean on the line')+' · samples spaced by geodesic distance');
}
function capture(p){if(!active())return false;pts.push({lat:p.lat,lon:p.lon});update();return true;}
function sync(C,viewer,on){ctx={C,viewer};update();}
window.EarthResearch={sync,capture,points:()=>pts.map(p=>({...p})),set:list=>{pts=list.map(p=>({lat:+p.lat,lon:+p.lon}));closed=false;update();},close:v=>{closed=!!v;update();},geojson,lastSection:()=>lastXs,lastSeries:()=>lastTs,total:()=>ctx?total():null,area:()=>area(pts)};
})();
