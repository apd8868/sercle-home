/* Pure conversion of NOAA AOML near-real-time geostrophic surface currents (CoastWatch Caribbean
   ERDDAP, daily, from satellite altimetry, 64.5S-64.5N) into the compact JSON the Earth page reads.
   Shared by the relay function and the AE-V1 regression tests. */
'use strict';
const {read}=require('./netcdf3.js');
const {isoTime}=require('./upper-wind.js');
const U='u_current',V='v_current';
// Fixed upstream query: newest day, 1-degree grid (stride 5 of 0.2 degrees), whole globe.
const UPSTREAM='https://cwcgom.aoml.noaa.gov/erddap/griddap/miamicurrents.nc?'+[U,V].map(n=>n+'%5B(last)%5D%5B(-64.5):5:(64.5)%5D%5B(-179.5):5:(179.5)%5D').join(',');
function convert(buffer){
 const f=read(buffer),u=f.vars[U],v=f.vars[V];
 if(!u||!v||u.dims.join()!==v.dims.join()||u.dims.length!==3||u.shape[0]!==1)throw Error('currents: variables');
 const [tName,latName,lonName]=u.dims;
 const lat=f.data(latName),lon=f.data(lonName),nlat=lat.length,nlon=lon.length;
 if(nlat<3||nlon<3||u.shape[1]!==nlat||u.shape[2]!==nlon)throw Error('currents: grid');
 const dlat=lat[1]-lat[0],dlon=lon[1]-lon[0];
 if(!(dlat>0)||!(dlon>0))throw Error('currents: grid order');
 for(let i=1;i<nlat;i++)if(Math.abs(lat[i]-lat[i-1]-dlat)>1e-3)throw Error('currents: irregular latitude');
 for(let i=1;i<nlon;i++)if(Math.abs(lon[i]-lon[i-1]-dlon)>1e-3)throw Error('currents: irregular longitude');
 const time=isoTime(f.vars[tName]?.attrs.units,f.data(tName)[0]);
 const uu=f.data(U),vv=f.data(V),qu=[],qv=[];let ocean=0;
 // Rows north to south (as the Earth page's sampler expects); land and missing cells are null.
 for(let r=nlat-1;r>=0;r--)for(let c=0;c<nlon;c++){
  const a=uu[r*nlon+c],b=vv[r*nlon+c];
  if(!Number.isFinite(a)||!Number.isFinite(b)||Math.hypot(a,b)>5){qu.push(null);qv.push(null);}
  else{qu.push(Math.round(a*1000));qv.push(Math.round(b*1000));ocean++;}
 }
 if(ocean<nlat*nlon*.4)throw Error('currents: too few ocean values');
 return {source:'NOAA AOML near-real-time geostrophic currents (altimetry) via CoastWatch Caribbean ERDDAP',kind:'currents',units:'m/s',scale:.001,time,lat0:lat[nlat-1],dlat:-dlat,lon0:lon[0],dlon,nlat,nlon,u:qu,v:qv};
}
module.exports={convert,UPSTREAM};
