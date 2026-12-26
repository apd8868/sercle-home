/* Earth wind core: pure functions for the NOAA GFS 10 m wind field, shared by the browser and the
   AE-V1 regression tests. The field is a regular latitude/longitude grid of model values; between
   grid points it is interpolated bilinearly, nothing else is invented. */
(function(root){
'use strict';
const D=Math.PI/180;
/* ERDDAP .csv0 rows "time,lat,lon,u,v" from a query [(t)][(90):s:(-90)][(0):s:(359.5)].
   Returns a grid with rows north to south and columns eastward from longitude 0. */
function parseCsv0(text){
 const lines=text.trim().split(/\r?\n/);
 if(!lines.length)throw Error('wind empty');
 const rows=lines.map(l=>l.split(','));
 const time=rows[0][0];
 const lats=[],lons=[],seenLat=new Set(),seenLon=new Set();
 for(const r of rows){
  if(r.length!==5||r[0]!==time)throw Error('wind schema');
  const la=+r[1],lo=+r[2];
  if(!seenLat.has(la)){seenLat.add(la);lats.push(la);}
  if(!seenLon.has(lo)){seenLon.add(lo);lons.push(lo);}
 }
 const nlat=lats.length,nlon=lons.length;
 if(nlat<3||nlon<3||nlat*nlon!==rows.length)throw Error('wind grid incomplete');
 const dlat=lats[1]-lats[0],dlon=lons[1]-lons[0];
 if(!(dlat<0)||!(dlon>0))throw Error('wind grid order');
 // Rows must be latitude-major with longitude inner, on a uniform grid (no missing rows).
 for(let i=0;i<nlat;i++)if(Math.abs(lats[i]-(lats[0]+i*dlat))>1e-6)throw Error('wind grid spacing');
 for(let i=0;i<nlon;i++)if(Math.abs(lons[i]-(lons[0]+i*dlon))>1e-6)throw Error('wind grid spacing');
 for(let i=0;i<rows.length;i++)if(+rows[i][1]!==lats[Math.floor(i/nlon)]||+rows[i][2]!==lons[i%nlon])throw Error('wind grid order');
 const u=new Float32Array(nlat*nlon),v=new Float32Array(nlat*nlon);
 let bad=0;
 for(let i=0;i<rows.length;i++){
  const uu=+rows[i][3],vv=+rows[i][4];
  if(!Number.isFinite(uu)||!Number.isFinite(vv)||Math.hypot(uu,vv)>150){u[i]=NaN;v[i]=NaN;bad++;}else{u[i]=uu;v[i]=vv;}
 }
 if(bad>rows.length*.02)throw Error('wind values invalid');
 return {time,lat0:lats[0],dlat,lon0:lons[0],dlon,nlat,nlon,u,v,wraps:Math.abs(lons[0]+nlon*dlon-360-lons[0])<1e-6};
}
/* Upper-air relay JSON (api/earth-upper-wind) -> the same field shape as parseCsv0, plus level (hPa).
   Values are integers in units of scale m/s; null cells become NaN. */
function parseRelay(j){
 if(!j||typeof j!=='object')throw Error('relay schema');
 const {time,level,lat0,dlat,lon0,dlon,nlat,nlon,scale}=j;
 if(typeof time!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\dZ?/.test(time)||![200,250,300,500,700,850].includes(level))throw Error('relay schema');
 if(![lat0,dlat,lon0,dlon,scale].every(Number.isFinite)||!(dlat<0)||!(dlon>0)||!(scale>0)||!(nlat>=3)||!(nlon>=3))throw Error('relay grid');
 if(!Array.isArray(j.u)||!Array.isArray(j.v)||j.u.length!==nlat*nlon||j.v.length!==nlat*nlon)throw Error('relay grid incomplete');
 const u=new Float32Array(nlat*nlon),v=new Float32Array(nlat*nlon);let bad=0;
 for(let i=0;i<u.length;i++){
  const a=j.u[i],b=j.v[i];
  if(!Number.isFinite(a)||!Number.isFinite(b)||Math.hypot(a*scale,b*scale)>150){u[i]=v[i]=NaN;bad++;}else{u[i]=a*scale;v[i]=b*scale;}
 }
 if(bad>u.length*.02)throw Error('relay values invalid');
 // Model run (optional): kept only when it is an ISO time not after the valid time; otherwise left out.
 const run=typeof j.run==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?Z$/.test(j.run)&&Date.parse(j.run)<=Date.parse(time)?j.run:undefined;
 return {time,level,...(run?{run}:{}),lat0,dlat,lon0,dlon,nlat,nlon,u,v,wraps:Math.abs(nlon*dlon-360)<1e-6};
}
/* Ocean-currents relay JSON -> the same field shape as parseRelay (m/s). Land cells are null and
   stay NaN; at least 40 % of cells must be ocean values. */
function parseCurrents(j){
 if(!j||typeof j!=='object'||j.kind!=='currents')throw Error('currents schema');
 const {time,lat0,dlat,lon0,dlon,nlat,nlon,scale}=j;
 if(typeof time!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\dZ?/.test(time))throw Error('currents schema');
 if(![lat0,dlat,lon0,dlon,scale].every(Number.isFinite)||!(dlat<0)||!(dlon>0)||!(scale>0)||!(nlat>=3)||!(nlon>=3))throw Error('currents grid');
 if(!Array.isArray(j.u)||!Array.isArray(j.v)||j.u.length!==nlat*nlon||j.v.length!==nlat*nlon)throw Error('currents grid incomplete');
 const u=new Float32Array(nlat*nlon),v=new Float32Array(nlat*nlon);let ocean=0;
 for(let i=0;i<u.length;i++){
  const a=j.u[i],b=j.v[i];
  if(a===null||b===null||!Number.isFinite(a)||!Number.isFinite(b)||Math.hypot(a*scale,b*scale)>5){u[i]=v[i]=NaN;}else{u[i]=a*scale;v[i]=b*scale;ocean++;}
 }
 if(ocean<u.length*.4)throw Error('currents values invalid');
 return {time,kind:'currents',lat0,dlat,lon0,dlon,nlat,nlon,u,v,wraps:Math.abs(nlon*dlon-360)<1e-6};
}
// Weighted sum over corners with weight > 0 only, so an invalid neighbour does not void an exact hit.
function blend(a,idx,w){let s=0;for(let k=0;k<4;k++){if(w[k]===0)continue;const x=a[idx[k]];if(!Number.isFinite(x))return NaN;s+=x*w[k];}return s;}
// Bilinear sample of u and v (m/s) at a point; longitude wraps on global grids; outside the grid's
// latitude range, or next to an invalid cell that carries weight, the result is null.
function sample(f,lat,lon){
 // A finer regional grid (f.detail, GFS native 0.5°) wins inside its bounds; over its outer 2° it is
 // blended linearly into the coarse field, so values (and the particle flow) have no seam at the edge.
 if(f.detail){
  const D=f.detail,d=sample(D,lat,lon);
  if(d){
   const x=(((lon-D.lon0)%360)+360)%360,edge=Math.min(D.lat0-lat,lat-(D.lat0+(D.nlat-1)*D.dlat),x,(D.nlon-1)*D.dlon-x);
   const w=Math.max(0,Math.min(1,edge/2));
   if(w>=1)return d;
   const g=sample({...f,detail:null},lat,lon);
   return g?{u:w*d.u+(1-w)*g.u,v:w*d.v+(1-w)*g.v}:d;
  }
 }
 const y=(lat-f.lat0)/f.dlat;
 if(y<0||y>f.nlat-1)return null;
 let x=((lon-f.lon0)%360+360)%360/f.dlon;
 const r0=Math.min(f.nlat-2,Math.floor(y)),fy=y-r0;
 let c0=Math.floor(x),fx=x-c0;
 let c1=c0+1;
 // On the east edge of a non-wrapping grid the right-hand column carries no weight.
 if(c1>=f.nlon){if(f.wraps)c1-=f.nlon;else if(c0===f.nlon-1&&fx<1e-9)c1=c0;else return null;}
 if(c0>=f.nlon){if(!f.wraps)return null;c0-=f.nlon;}
 const i00=r0*f.nlon+c0,i01=r0*f.nlon+c1,i10=(r0+1)*f.nlon+c0,i11=(r0+1)*f.nlon+c1;
 const idx=[i00,i01,i10,i11],w=[(1-fx)*(1-fy),fx*(1-fy),(1-fx)*fy,fx*fy];
 const u=blend(f.u,idx,w),v=blend(f.v,idx,w);
 return Number.isFinite(u)&&Number.isFinite(v)?{u,v}:null;
}
// Speed (m/s) and meteorological direction: the compass bearing the wind blows FROM.
function speedDirection(u,v){
 const speed=Math.hypot(u,v);
 // Calm air has no direction.
 const from=speed>0?(Math.atan2(-u,-v)/D+360)%360:NaN;
 return {speed,from};
}
const COMPASS=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
const compass=deg=>!Number.isFinite(deg)?'':COMPASS[Math.round(((deg%360)+360)%360/22.5)%16];
// Move a particle by (u,v) for dt seconds of model wind, scaled by k (visual time compression).
function advect(lat,lon,u,v,dt,k){
 const m=dt*k,dLat=v*m/111320,dLon=u*m/(111320*Math.max(.05,Math.cos(lat*D)));
 // Longitude normalised to [-180, 180); latitude held just short of the poles.
 return {lat:Math.max(-89.9,Math.min(89.9,lat+dLat)),lon:((lon+dLon+180)%360+360)%360-180};
}
const api={parseCsv0,parseRelay,parseCurrents,sample,speedDirection,compass,advect};
if(typeof module==='object'&&module.exports)module.exports=api;else root.EarthWindCore=api;
})(typeof window!=='undefined'?window:globalThis);
