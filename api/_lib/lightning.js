/* Pure helpers for the lightning relay, shared with the AE-V1 regression tests. Source: NOAA GOES-R
   Geostationary Lightning Mapper Level-2 flashes (GLM-L2-LCFA, one file per 20 s). File names come
   from NOAA's open-data S3 hourly listing (noaa-goes19 = GOES-East, noaa-goes18 = GOES-West); the
   flash centroids of each file are read from the NetCDF4 file itself on S3 (hdf5-glm.js), with
   UCAR THREDDS OPeNDAP text as the fallback. */
'use strict';
const SATS={19:{bucket:'noaa-goes19',region:'east',lon:-75.2},18:{bucket:'noaa-goes18',region:'west',lon:-137.0}};
const NAME=/^OR_GLM-L2-LCFA_G(18|19)_s(\d{4})(\d{3})(\d{2})(\d{2})(\d{2})(\d)_e\d{14}_c\d{14}\.nc$/;
const pad=(n,w=2)=>String(n).padStart(w,'0');
function hourPrefix(t){const d=new Date(t),y=d.getUTCFullYear(),doy=Math.floor((Date.UTC(y,d.getUTCMonth(),d.getUTCDate())-Date.UTC(y,0,1))/86400000)+1;return 'GLM-L2-LCFA/'+y+'/'+pad(doy,3)+'/'+pad(d.getUTCHours())+'/';}
const listUrl=(sat,t)=>'https://'+SATS[sat].bucket+'.s3.amazonaws.com/?list-type=2&prefix='+hourPrefix(t);
function start(name){const m=NAME.exec(name);if(!m)return null;return Date.UTC(+m[2],0,1,+m[4],+m[5],+m[6])+(+m[3]-1)*86400000+(+m[7])*100;}
// S3 ListObjectsV2 XML -> [{name,sat,t}] for well-formed GLM file names only.
function parseList(xml,sat){
 const out=[];for(const m of String(xml).matchAll(/<Key>GLM-L2-LCFA\/\d{4}\/\d{3}\/\d{2}\/([^<]+)<\/Key>/g)){const n=m[1],x=NAME.exec(n);if(!x||+x[1]!==sat)continue;out.push({name:n,sat,t:start(n)});}
 return out;
}
function recent(files,now,minutes=10){return files.filter(f=>f.t>now-minutes*60000&&f.t<=now).sort((a,b)=>a.t-b.t);}
const fileUrl=f=>'https://'+SATS[f.sat].bucket+'.s3.amazonaws.com/'+hourPrefix(f.t)+f.name;
const opendapUrl=f=>'https://thredds.ucar.edu/thredds/dodsC/satellite/goes/'+SATS[f.sat].region+'/grb/GLM/LCFA/current/'+f.name+'.ascii?flash_lat,flash_lon';
// OPeNDAP ASCII response -> {lat:[],lon:[]}.
function parseAscii(text){
 const s=String(text),grab=v=>{const m=new RegExp('^'+v+'\\[(\\d+)\\]\\s*\\n([^\\n]*)','m').exec(s);if(!m)return null;const a=m[2].split(',').map(x=>+x.trim());if(a.length!==+m[1]||a.some(x=>!Number.isFinite(x)))throw Error('lightning: values');return a;};
 if(/flash_lat\[number_of_flashes = 0\]/.test(s)||/number_of_flashes = 0\b/.test(s))return {lat:[],lon:[]};
 const lat=grab('flash_lat'),lon=grab('flash_lon');
 if(!lat||!lon||lat.length!==lon.length)throw Error('lightning: arrays');
 return {lat,lon};
}
// Earth central angle (degrees) from a satellite's sub-point.
const fromSub=(lat,lon,slon)=>{const r=Math.PI/180;return Math.acos(Math.max(-1,Math.min(1,Math.cos(lat*r)*Math.cos((lon-slon)*r))))/r;};
// [{f,lat,lon}] per file -> compact flashes; a flash seen by both satellites in the same 20 s file slot
// within 0.1 degree is kept once.
function combine(parts){
 const seen=new Map(),out=[];
 for(const {f,lat,lon} of parts){
  for(let i=0;i<lat.length;i++){
   const a=Math.round(lat[i]*100)/100,o=Math.round(lon[i]*100)/100;
   if(Math.abs(a)>90||Math.abs(o)>180)continue;
   const k=Math.round(f.t/20000)+':'+Math.round(a*10)+':'+Math.round(o*10),prev=seen.get(k);
   if(prev!==undefined&&prev!==f.sat)continue;
   seen.set(k,f.sat);out.push([a,o,Math.round(f.t/1000)]);
  }
 }
 return out;
}
module.exports={SATS,hourPrefix,listUrl,start,parseList,recent,fileUrl,opendapUrl,parseAscii,fromSub,combine};
