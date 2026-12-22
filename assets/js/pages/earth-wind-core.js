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
 if(typeof time!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\dZ?/.test(time)||![250,500,850].includes(level))throw Error('relay schema');
 if(![lat0,dlat,lon0,dlon,scale].every(Number.isFinite)||!(dlat<0)||!(dlon>0)||!(scale>0)||!(nlat>=3)||!(nlon>=3))throw Error('relay grid');
 if(!Array.isArray(j.u)||!Array.isArray(j.v)||j.u.length!==nlat*nlon||j.v.length!==nlat*nlon)throw Error('relay grid incomplete');
 const u=new Float32Array(nlat*nlon),v=new Float32Array(nlat*nlon);let bad=0;
 for(let i=0;i<u.length;i++){
  const a=j.u[i],b=j.v[i];
  if(!Number.isFinite(a)||!Number.isFinite(b)||Math.hypot(a*scale,b*scale)>150){u[i]=v[i]=NaN;bad++;}else{u[i]=a*scale;v[i]=b*scale;}
 }
 if(bad>u.length*.02)throw Error('relay values invalid');
 return {time,level,lat0,dlat,lon0,dlon,nlat,nlon,u,v,wraps:Math.abs(nlon*dlon-360)<1e-6};
}
// Bilinear sample of u and v (m/s) at a point; longitude wraps, latitude clamps. NaN cells give null.
function sample(f,lat,lon){
 const y=(lat-f.lat0)/f.dlat;
 if(y<0||y>f.nlat-1)return null;
 let x=((lon-f.lon0)%360+360)%360/f.dlon;
 const r0=Math.min(f.nlat-2,Math.floor(y)),fy=y-r0;
 let c0=Math.floor(x),fx=x-c0;
 let c1=c0+1;
 if(c1>=f.nlon){if(!f.wraps)return null;c1-=f.nlon;}
 if(c0>=f.nlon){if(!f.wraps)return null;c0-=f.nlon;}
 const i00=r0*f.nlon+c0,i01=r0*f.nlon+c1,i10=(r0+1)*f.nlon+c0,i11=(r0+1)*f.nlon+c1;
 const w00=(1-fx)*(1-fy),w01=fx*(1-fy),w10=(1-fx)*fy,w11=fx*fy;
 const u=f.u[i00]*w00+f.u[i01]*w01+f.u[i10]*w10+f.u[i11]*w11;
 const v=f.v[i00]*w00+f.v[i01]*w01+f.v[i10]*w10+f.v[i11]*w11;
 return Number.isFinite(u)&&Number.isFinite(v)?{u,v}:null;
}
// Speed (m/s) and meteorological direction: the compass bearing the wind blows FROM.
function speedDirection(u,v){
 const speed=Math.hypot(u,v);
 const from=(Math.atan2(-u,-v)/D+360)%360;
 return {speed,from};
}
const COMPASS=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
const compass=deg=>COMPASS[Math.round(((deg%360)+360)%360/22.5)%16];
// Move a particle by (u,v) for dt seconds of model wind, scaled by k (visual time compression).
function advect(lat,lon,u,v,dt,k){
 const m=dt*k,dLat=v*m/111320,dLon=u*m/(111320*Math.max(.05,Math.cos(lat*D)));
 let nlon=lon+dLon;if(nlon>180)nlon-=360;else if(nlon<-180)nlon+=360;
 return {lat:lat+dLat,lon:nlon};
}
const api={parseCsv0,parseRelay,sample,speedDirection,compass,advect};
if(typeof module==='object'&&module.exports)module.exports=api;else root.EarthWindCore=api;
})(typeof window!=='undefined'?window:globalThis);
