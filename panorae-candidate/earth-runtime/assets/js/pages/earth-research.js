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
const active=()=>isOn('measure')||isOn('xsection');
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
 btn('Undo',()=>{pts.pop();update();});btn('Clear',()=>{pts=[];closed=false;update();});
 btn('Close polygon',()=>{closed=!closed;update();}).className='rl-close';
 btn('Export GeoJSON',()=>{if(pts.length<2)return;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(geojson(),null,1)],{type:'application/geo+json'}));a.download='panorae-measurement.geojson';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1000);});
 const m=document.createElement('div');m.className='rl-measure';const x=document.createElement('div');x.className='rl-xs';
 panel.append(h,bar,m,x);document.body.appendChild(panel);return panel;}
function measureText(){const {C}=ctx;if(pts.length<2)return pts.length?'1 point: '+pts[0].lat.toFixed(4)+'°, '+pts[0].lon.toFixed(4)+'°. Add another.':'No points yet.';
 const seg=[];for(let i=1;i<pts.length;i++){const g=geod(C,pts[i-1],pts[i]);seg.push(km(g.m)+' at '+g.az.toFixed(1)+'°');}
 const a=closed&&pts.length>2?area(pts):null;
 return pts.length+' points · total '+km(total())+(closed&&pts.length>2?' (closed)':'')+' · segments: '+seg.join('; ')+(a!=null?' · area '+km2(a):'');}
function update(){
 const mOn=isOn('measure'),xOn=isOn('xsection');
 if(!mOn)window.EarthStatus?.set('measure-status','');if(!xOn)window.EarthStatus?.set('xsection-status','');
 if(!mOn&&!xOn){panel?.remove();panel=null;redraw();return;}
 ensurePanel();panel.querySelector('.rl-close').textContent=closed?'Open line':'Close polygon';panel.querySelector('.rl-close').disabled=!mOn;
 const mt=measureText();panel.querySelector('.rl-measure').textContent=mOn?mt:'';
 if(mOn)window.EarthStatus?.set('measure-status','Spatial measurement: '+mt+' · geodesic on the WGS84 ellipsoid (Cesium EllipsoidGeodesic); bearings are initial azimuths from north; area by spherical excess on the authalic sphere · export as GeoJSON');
 redraw();
 if(xOn)void xsection();else panel.querySelector('.rl-xs').replaceChildren();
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
window.EarthResearch={sync,capture,points:()=>pts.map(p=>({...p})),set:list=>{pts=list.map(p=>({lat:+p.lat,lon:+p.lon}));closed=false;update();},close:v=>{closed=!!v;update();},geojson,lastSection:()=>lastXs,total:()=>ctx?total():null,area:()=>area(pts)};
})();
