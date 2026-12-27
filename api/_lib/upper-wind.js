/* Pure conversion of a UCAR THREDDS NCSS netCDF subset of NOAA GFS isobaric wind into the compact
   JSON the Earth page reads. Shared by the relay function and the AE-V1 regression tests. */
'use strict';
const {read}=require('./netcdf3.js');
const LEVELS=[200,250,300,500,700,850];
// Grid spacing in degrees. 2 is the original grid, kept as default, control and fallback; 1 is the native GFS
// one-degree grid (approved 2026-12-26, PANORAE-EARTH-009). Both come from the same fixed dataset.
const GRIDS=[1,2];
const U='u-component_of_wind_isobaric',V='v-component_of_wind_isobaric';
// "Hour since 2026-11-22T00:00:00Z" (or the CF/UDUNITS form "hours since 2026-11-22 00:00:00")
// + value -> ISO time (whole minutes).
function isoTime(units,value){
 const m=/^(hour|hours|minute|minutes|second|seconds) since (\d{4}-\d\d-\d\d[T ]\d\d:\d\d(?::\d\d)?(?:Z| ?UTC)?)$/i.exec(String(units||'').trim());
 if(!m||!Number.isFinite(value))throw Error('upper wind: time units');
 const unit=/^hour/i.test(m[1])?3600000:/^minute/i.test(m[1])?60000:1000;
 const base=Date.parse(m[2].replace(' ','T').replace(/ ?UTC$/,'').replace(/Z?$/,'Z'));if(!Number.isFinite(base))throw Error('upper wind: time base');
 return new Date(Math.round((base+value*unit)/60000)*60000).toISOString().replace('.000','');
}
function convert(buffer,level,grid=2){
 if(!LEVELS.includes(level))throw Error('upper wind: level');
 if(!GRIDS.includes(grid))throw Error('upper wind: grid');
 const f=read(buffer),u=f.vars[U],v=f.vars[V];
 if(!u||!v||u.dims.join()!==v.dims.join())throw Error('upper wind: variables');
 const [tName,zName,latName,lonName]=u.dims;
 if(u.dims.length!==4||u.shape[0]!==1||u.shape[1]!==1)throw Error('upper wind: shape');
 const z=f.data(zName)[0];if(Math.abs(z-level*100)>.5)throw Error('upper wind: wrong level');
 const lat=f.data(latName),lon=f.data(lonName),nlat=lat.length,nlon=lon.length;
 if(nlat<3||nlon<3||u.shape[2]!==nlat||u.shape[3]!==nlon)throw Error('upper wind: grid');
 const dlat=lat[1]-lat[0],dlon=lon[1]-lon[0];
 if(!(dlat<0)||!(dlon>0))throw Error('upper wind: grid order');
 for(let i=1;i<nlat;i++)if(Math.abs(lat[i]-lat[i-1]-dlat)>1e-3)throw Error('upper wind: irregular latitude');
 for(let i=1;i<nlon;i++)if(Math.abs(lon[i]-lon[i-1]-dlon)>1e-3)throw Error('upper wind: irregular longitude');
 if(Math.abs(-dlat-grid)>1e-3||Math.abs(dlon-grid)>1e-3)throw Error('upper wind: wrong grid spacing');
 const time=isoTime(f.vars[tName]?.attrs.units,f.data(tName)[0]);
 // Model run (reference time) when the file carries it: run === time is the analysis, otherwise a forecast of
 // (time - run) hours. UCAR "Best" serves the newest run, so the present hour is usually a 0-9 h forecast.
 let run=null;
 // THREDDS names it after the time dimension (time -> reftime, time1 -> reftime1).
 const rName=['ref'+tName,'reftime'].find(k=>f.vars[k]);
 if(rName){const r=f.data(rName);if(r.length!==1)throw Error('upper wind: reftime');run=isoTime(f.vars[rName].attrs.units,r[0]);if(Date.parse(run)>Date.parse(time))throw Error('upper wind: run after valid time');}
 const uu=f.data(U),vv=f.data(V),qu=[],qv=[];let bad=0;
 for(let i=0;i<uu.length;i++){
  const a=uu[i],b=vv[i];
  if(!Number.isFinite(a)||!Number.isFinite(b)||Math.hypot(a,b)>150){qu.push(null);qv.push(null);bad++;}
  else{qu.push(Math.round(a*100));qv.push(Math.round(b*100));}
 }
 if(bad>uu.length*.02)throw Error('upper wind: values invalid');
 return {source:'NOAA GFS via UCAR THREDDS',level,units:'m/s',scale:.01,time,...(run?{run}:{}),lat0:lat[0],dlat,lon0:lon[0],dlon,nlat,nlon,u:qu,v:qv};
}
// Fixed upstream query: the only things a caller chooses are one of LEVELS and one of GRIDS.
function upstreamUrl(level,grid=2){
 if(!LEVELS.includes(level))throw Error('upper wind: level');
 if(!GRIDS.includes(grid))throw Error('upper wind: grid');
 return 'https://thredds.ucar.edu/thredds/ncss/grid/grib/NCEP/GFS/Global_onedeg/Best?var='+U+'&var='+V+'&north=90&south=-90&west=0&east=359&horizStride='+grid+'&vertCoord='+level*100+'&time=present&accept=netcdf3';
}
module.exports={LEVELS,GRIDS,convert,upstreamUrl,isoTime};
