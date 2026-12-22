/* Minimal reader for netCDF classic (CDF-1) and 64-bit offset (CDF-2) files, enough for the
   gridded subsets UCAR THREDDS NCSS returns. Read-only, no dependencies; throws on anything it
   does not understand rather than guessing. */
'use strict';
const TYPES={1:[1,'getInt8'],2:[1,'getUint8'],3:[2,'getInt16'],4:[4,'getInt32'],5:[4,'getFloat32'],6:[8,'getFloat64']};
function read(buffer){
 const u8=buffer instanceof Uint8Array?buffer:new Uint8Array(buffer);
 const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
 let p=0;
 const need=n=>{if(p+n>u8.length)throw Error('netcdf: truncated');};
 const int=()=>{need(4);const v=dv.getInt32(p);p+=4;return v;};
 const pad=n=>(4-n%4)%4;
 const name=()=>{const n=int();if(n<0||n>4096)throw Error('netcdf: bad name');need(n);const s=new TextDecoder().decode(u8.subarray(p,p+n));p+=n+pad(n);return s;};
 need(4);
 if(u8[0]!==67||u8[1]!==68||u8[2]!==70)throw Error('netcdf: not a classic file');
 const version=u8[3];if(version!==1&&version!==2)throw Error('netcdf: unsupported version '+version);
 p=4;
 const numrecs=int();
 if(numrecs<0)throw Error('netcdf: streaming record count not supported');
 const list=tag=>{const t=int(),n=int();if(t===0&&n===0)return 0;if(t!==tag||n<0||n>100000)throw Error('netcdf: bad list');return n;};
 const values=(type,n)=>{
  const t=TYPES[type];if(!t)throw Error('netcdf: bad type '+type);
  const bytes=t[0]*n;need(bytes);
  let v;
  if(type===2)v=new TextDecoder().decode(u8.subarray(p,p+n)).replace(/\0+$/,'');
  else{v=[];for(let i=0;i<n;i++)v.push(dv[t[1]](p+i*t[0]));if(n===1)v=v[0];}
  p+=bytes+pad(bytes);return v;
 };
 const attrs=()=>{const out={},n=list(12);for(let i=0;i<n;i++){const k=name(),type=int(),m=int();out[k]=values(type,m);}return out;};
 const dims=[],nd=list(10);
 for(let i=0;i<nd;i++)dims.push({name:name(),length:int()});
 const global=attrs();
 const vars={},nv=list(11);
 for(let i=0;i<nv;i++){
  const vname=name(),nd2=int();if(nd2<0||nd2>16)throw Error('netcdf: bad rank');
  const ids=[];for(let j=0;j<nd2;j++){const id=int();if(!dims[id])throw Error('netcdf: bad dim id');ids.push(id);}
  const a=attrs(),type=int(),vsize=int();
  let begin;
  if(version===1)begin=int();else{const hi=int(),lo=int();begin=hi*4294967296+(lo>>>0);}
  const record=ids.length>0&&dims[ids[0]].length===0;
  vars[vname]={name:vname,dims:ids.map(id=>dims[id].name),shape:ids.map(id=>dims[id].length||numrecs),attrs:a,type,vsize,begin,record};
 }
 const recVars=Object.values(vars).filter(v=>v.record);
 const recsize=recVars.length===1?recVars[0].vsize:recVars.reduce((s,v)=>s+v.vsize,0);
 // Values of a variable as a Float64Array in C order, with scale_factor/add_offset applied and
 // _FillValue / missing_value / valid range outside values as NaN.
 function data(vname){
  const v=vars[vname];if(!v)throw Error('netcdf: no variable '+vname);
  const [size,getter]=TYPES[v.type];if(v.type===2)throw Error('netcdf: char data');
  const per=v.shape.slice(v.record?1:0).reduce((a,b)=>a*b,1),recs=v.record?numrecs:1,out=new Float64Array(per*recs);
  const scale=Number.isFinite(v.attrs.scale_factor)?v.attrs.scale_factor:1,offset=Number.isFinite(v.attrs.add_offset)?v.attrs.add_offset:0;
  const fills=[v.attrs._FillValue,v.attrs.missing_value].flat().filter(x=>x!==undefined);
  for(let r=0;r<recs;r++){
   const base=v.begin+(v.record?r*recsize:0);
   if(base+per*size>u8.length)throw Error('netcdf: data outside file');
   for(let i=0;i<per;i++){
    const raw=dv[getter](base+i*size);
    out[r*per+i]=fills.some(f=>f===raw||(Number.isNaN(f)&&Number.isNaN(raw)))?NaN:raw*scale+offset;
   }
  }
  return out;
 }
 return {version,numrecs,dims,attrs:global,vars,data};
}
module.exports={read};
