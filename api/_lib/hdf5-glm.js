/* Minimal, dependency-free reader for the two float32 variables the lightning relay needs
   (flash_lat, flash_lon) from NOAA GOES-R GLM L2 LCFA NetCDF4 files as published on the NOAA open-data
   S3 buckets. It supports only what those files use and refuses anything else:
   HDF5 superblock v2/v3, v2 object headers (with continuation blocks), dense link storage in a
   fractal heap (direct blocks, reached directly or through indirect blocks), rank-1 float32
   little-endian datasets, chunked layout v3 indexed by a v1 B-tree, and the shuffle + deflate filters.
   Every read is bounds-checked, structure signatures are verified, inflated output is capped, every
   structure is visited at most once under a fixed work budget, chunks must be whole and must cover
   every value exactly once, so a malformed or unexpected file throws instead of returning values. */
'use strict';
const zlib=require('zlib');
const MAX_OUT=4*1024*1024,MAX_DEPTH=8,MAX_WORK=20000;
function reader(buf){
 const need=(o,n)=>{if(!Number.isSafeInteger(o)||o<0||o+n>buf.length)throw Error('hdf5: out of range');};
 const u=(o,n)=>{need(o,n);let v=0;for(let i=n-1;i>=0;i--)v=v*256+buf[o+i];return v;};
 const sig=(o,s)=>{need(o,s.length);if(buf.toString('latin1',o,o+s.length)!==s)throw Error('hdf5: expected '+s);};
 // One work budget and one visited set per file: every structure is visited at most once and the
 // total number of structures is capped, so cycles and fan-out chains throw instead of hanging.
 let work=0;const seen=new Set();
 const visit=(a,kind)=>{if(++work>MAX_WORK)throw Error('hdf5: too many structures');const k=kind+a;if(seen.has(k))throw Error('hdf5: cycle at '+kind);seen.add(k);};
 return {buf,need,u,sig,visit};
}
function superblock(r){
 r.sig(0,'\x89HDF\r\n\x1a\n');const v=r.buf[8];if(v!==2&&v!==3)throw Error('hdf5: superblock v'+v+' unsupported');
 if(r.buf[9]!==8||r.buf[10]!==8)throw Error('hdf5: 8-byte offsets/lengths only');
 return r.u(12+8+8+8,8);// base, extension, EOF, then root object header address
}
function messages(r,addr){
 r.sig(addr,'OHDR');let o=addr+4;if(r.buf[o]!==2)throw Error('hdf5: object header v2 only');const fl=r.buf[o+1];o+=2;
 if(fl&0x20)o+=16;if(fl&0x10)o+=4;const sz=1<<(fl&3),len=r.u(o,sz);o+=sz;
 const out=[];let blocks=0;
 const walk=(p,end)=>{r.need(p,end-p);while(p+4<=end){const t=r.buf[p],s=r.u(p+1,2);p+=4;if(fl&4)p+=2;if(p+s>end)break;
  out.push({t,s,o:p});if(t===0x10){if(++blocks>64)throw Error('hdf5: too many continuation blocks');const ca=r.u(p,8),cl=r.u(p+8,8);r.visit(ca,'OCHK');r.sig(ca,'OCHK');walk(ca+4,ca+cl-4);}p+=s;}};
 walk(o,o+len);return out;
}
function links(r,rootAddr){
 const ms=messages(r,rootAddr),out={};
 for(const m of ms)if(m.t===6)linkMsg(r,m.o,out);
 const li=ms.find(m=>m.t===2);
 if(li){const fl=r.buf[li.o+1];let p=li.o+2;if(fl&1)p+=8;const heap=r.u(p,8);if(heap!==0xffffffffffffffff&&heap<r.buf.length)heapLinks(r,heap,out);}
 return out;
}
function linkMsg(r,p,out){
 if(r.buf[p]!==1)return -1;const fl=r.buf[p+1];let q=p+2,lt=0;if(fl&8)lt=r.buf[q++];if(fl&4)q+=8;if(fl&0x10)q++;
 const ls=1<<(fl&3),nl=r.u(q,ls);q+=ls;r.need(q,nl);const name=r.buf.toString('utf8',q,q+nl);q+=nl;
 if(lt===0){out[name]=r.u(q,8);q+=8;}else q+=2+r.u(q,2);return q;
}
function heapLinks(r,heap,out){
 r.sig(heap,'FRHP');const h=heap+5,flags=r.buf[h+4];let q=h+2+2+1+4+8*12;
 const tw=r.u(q,2),start=r.u(q+2,8),maxDirect=r.u(q+10,8),maxBits=r.u(q+18,2),root=r.u(q+22,8),rows=r.u(q+30,2);
 const offB=Math.ceil(maxBits/8),ck=flags&2?4:0;
 const direct=(a)=>{r.visit(a,'FHDB');r.sig(a,'FHDB');if(r.u(a+5,8)!==heap)throw Error('hdf5: heap mismatch');let p=a+5+8+offB+ck,n=0;
  while(p<r.buf.length&&r.buf[p]===1){const nx=linkMsg(r,p,out);if(nx<0||++n>4096)break;p=nx;}};
 const indirect=(a,nrows,depth)=>{if(depth>MAX_DEPTH)throw Error('hdf5: heap too deep');if(nrows>64)throw Error('hdf5: heap rows');r.visit(a,'FHIB');r.sig(a,'FHIB');if(r.u(a+5,8)!==heap)throw Error('hdf5: heap mismatch');
  let p=a+5+8+offB;const maxDirectRows=Math.log2(maxDirect)-Math.log2(start)+2;
  for(let row=0;row<nrows;row++){const size=row<2?start:start*2**(row-1);for(let c=0;c<tw;c++){const ch=r.u(p,8);p+=8;if(ch===0xffffffffffffffff||ch===0)continue;
   if(row<maxDirectRows)direct(ch);else indirect(ch,Math.log2(size/start)-Math.log2(tw)+1|0,depth+1);}}};
 if(rows===0)direct(root);else indirect(root,rows,0);
}
function floats(r,addr){
 const ms=messages(r,addr),ds=ms.find(m=>m.t===1),dt=ms.find(m=>m.t===3),ly=ms.find(m=>m.t===8),fp=ms.find(m=>m.t===0xb);
 if(!ds||!dt||!ly)throw Error('hdf5: incomplete dataset');
 if(r.buf[ds.o]!==2||r.buf[ds.o+1]!==1)throw Error('hdf5: rank-1 dataspace v2 only');const n=r.u(ds.o+4,8);if(n>1e6)throw Error('hdf5: too many values');
 if((r.buf[dt.o]&15)!==1||r.u(dt.o+4,4)!==4||(r.buf[dt.o+1]&1))throw Error('hdf5: float32 little-endian only');
 if(r.buf[ly.o]!==3||r.buf[ly.o+1]!==2||r.buf[ly.o+2]!==2)throw Error('hdf5: chunked layout v3 rank 1 only');
 if(n===0)return new Float32Array(0);
 const tree=r.u(ly.o+3,8),cdim=r.u(ly.o+3+8,4),esz=r.u(ly.o+3+8+4,4);if(esz!==4)throw Error('hdf5: element size');
 if(cdim<1||cdim>MAX_OUT/4)throw Error('hdf5: chunk dimension');const maxChunks=Math.ceil(n/cdim);
 let shuffle=-1,deflate=-1;
 if(fp){if(r.buf[fp.o]!==2)throw Error('hdf5: filter pipeline v2 only');let p=fp.o+2;for(let i=0;i<r.buf[fp.o+1];i++){const id=r.u(p,2),nv=r.u(p+4,2);p+=6;if(id>=256){const nl=r.u(p-4,2);p+=nl;}p+=4*nv;
  if(id===2)shuffle=i;else if(id===1)deflate=i;else throw Error('hdf5: filter '+id+' unsupported');}}
 if(shuffle>=0&&deflate>=0&&shuffle>deflate)throw Error('hdf5: filter order');
 const out=new Float32Array(n),chunks=[],covered=new Uint8Array(maxChunks);
 const tree1=(a,depth)=>{if(depth>MAX_DEPTH)throw Error('hdf5: B-tree too deep');r.visit(a,'TREE');r.sig(a,'TREE');if(r.buf[a+4]!==1)throw Error('hdf5: not a chunk B-tree');
  const lvl=r.buf[a+5],k=r.u(a+6,2);let p=a+8+16;for(let i=0;i<k;i++){const size=r.u(p,4),mask=r.u(p+4,4),off=r.u(p+8,8);p+=8+16;const child=r.u(p,8);p+=8;
   if(lvl===0){if(chunks.length>=maxChunks)throw Error('hdf5: too many chunks');chunks.push({size,mask,off,child});}else tree1(child,depth+1);}};
 tree1(tree,0);
 for(const c of chunks){r.need(c.child,c.size);let raw=r.buf.subarray(c.child,c.child+c.size);
  if(c.off%cdim||c.off>=n)throw Error('hdf5: chunk offset');const slot=c.off/cdim;if(covered[slot])throw Error('hdf5: duplicate chunk');covered[slot]=1;
  if(deflate>=0&&!(c.mask&(1<<deflate)))raw=zlib.inflateSync(raw,{maxOutputLength:MAX_OUT});
  // HDF5 always stores whole chunks (edge chunks padded), so a short or long chunk is corrupt.
  if(raw.length!==cdim*4)throw Error('hdf5: chunk size');const m=cdim;let data=raw;
  if(shuffle>=0&&!(c.mask&(1<<shuffle))){data=Buffer.alloc(raw.length);for(let b=0;b<4;b++)for(let j=0;j<m;j++)data[j*4+b]=raw[b*m+j];}
  for(let j=0;j<m&&c.off+j<n;j++)out[c.off+j]=data.readFloatLE(j*4);}
 // Every value must come from a chunk: never return the zero fill as data.
 if(covered.some(x=>!x))throw Error('hdf5: values not covered by chunks');
 return out;
}
// Returns {flash_lat:Float32Array, flash_lon:Float32Array} or throws.
function readGlmFlashes(buf){
 const r=reader(Buffer.isBuffer(buf)?buf:Buffer.from(buf));const L=links(r,superblock(r));
 if(!L.flash_lat||!L.flash_lon)throw Error('hdf5: flash variables not found');
 const lat=floats(r,L.flash_lat),lon=floats(r,L.flash_lon);if(lat.length!==lon.length)throw Error('hdf5: length mismatch');
 return {flash_lat:lat,flash_lon:lon};
}
module.exports={readGlmFlashes};
