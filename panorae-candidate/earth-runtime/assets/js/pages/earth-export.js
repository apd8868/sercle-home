/* Research exports (EARTH-PRO-001 P5.3). Pure writers, no network: CSV, JSON, GeoJSON, GeoTIFF (float32, EPSG:4326),
   NetCDF-3 classic (CF-1.8), KML, KMZ (zip, stored), chart SVG/PNG, HTML report. Every file carries provenance:
   source(s), retrieval time, CRS, Panorae version, parameters. Values are written as given (no rounding beyond the
   float type named in the file). Works in the browser (window.EarthExport) and in Node (module.exports) for tests. */
(function(root){
'use strict';
const VERSION='Panorae EARTH-PRO-001 candidate';
const te=s=>new TextEncoder().encode(s);
// ---------- provenance
function prov(meta={}){return {generator:VERSION,created:new Date().toISOString(),crs:meta.crs||'EPSG:4326 (WGS 84 lon/lat, degrees)',
 sources:meta.sources||[],parameters:meta.parameters||{},notes:meta.notes||'',title:meta.title||'Panorae research export'};}
// ---------- CSV (RFC 4180) with a commented provenance header
function csv(cols,rows,meta){const q=v=>{if(v==null||(typeof v==='number'&&!Number.isFinite(v)))return '';const s=String(v);return /[",\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};
 const P=prov(meta),head=['# '+P.title,'# generator: '+P.generator,'# created: '+P.created,'# crs: '+P.crs].concat(P.sources.map(s=>'# source: '+s),Object.entries(P.parameters).map(([k,v])=>'# parameter '+k+': '+JSON.stringify(v)));
 return head.join('\r\n')+'\r\n'+cols.map(q).join(',')+'\r\n'+rows.map(r=>r.map(q).join(',')).join('\r\n')+'\r\n';}
function json(data,meta){return JSON.stringify({provenance:prov(meta),data},null,1);}
function geojson(features,meta){return JSON.stringify({type:'FeatureCollection',provenance:prov(meta),features},null,1);}
// ---------- GeoTIFF: single band float32, north-up, pixel-is-area, EPSG:4326. grid: {w,h,west,north,dx,dy,values(Float32Array, row-major from north), nodata}
function geotiff(g,meta){const {w,h}=g,P=prov(meta),desc=JSON.stringify(P);
 const tags=[];const T=(id,type,vals)=>tags.push({id,type,vals});// types: 2 ASCII,3 SHORT,4 LONG,12 DOUBLE
 const nod=g.nodata==null?'-9999':String(g.nodata);
 T(256,3,[w]);T(257,3,[h]);T(258,3,[32]);T(259,3,[1]);T(262,3,[1]);T(270,2,desc);T(273,4,[0]);T(277,3,[1]);T(278,3,[h]);T(279,4,[w*h*4]);
 T(284,3,[1]);T(305,2,VERSION);T(339,3,[3]);
 T(33550,12,[g.dx,g.dy,0]);T(33922,12,[0,0,0,g.west,g.north,0]);
 // GeoKeyDirectory: version 1.1.0, 4 keys: GTModelType=2 (geographic), GTRasterType=1 (area), GeographicType=4326, GeogAngularUnits=9102
 T(34735,3,[1,1,0,4, 1024,0,1,2, 1025,0,1,1, 2048,0,1,4326, 2054,0,1,9102]);T(42113,2,nod);
 tags.sort((a,b)=>a.id-b.id);const sz={2:1,3:2,4:4,12:8};
 const cnt=t=>t.type===2?te(t.vals).length+1:t.vals.length;
 let off=8,ifd=2+tags.length*12+4;const extra=[];let extraLen=0;
 for(const t of tags){const n=cnt(t)*sz[t.type];if(n>4){t.off=off+ifd+extraLen;extraLen+=n+(n&1);}}
 const dataOff=off+ifd+extraLen;tags.find(t=>t.id===273).vals=[dataOff];
 const buf=new ArrayBuffer(dataOff+w*h*4),v=new DataView(buf),u8=new Uint8Array(buf);
 v.setUint16(0,0x4949);v.setUint16(2,42,true);v.setUint32(4,8,true);v.setUint16(8,tags.length,true);
 const put=(p,t)=>{if(t.type===2){const b=te(t.vals);u8.set(b,p);u8[p+b.length]=0;}else t.vals.forEach((x,i)=>{if(t.type===3)v.setUint16(p+i*2,x,true);else if(t.type===4)v.setUint32(p+i*4,x,true);else v.setFloat64(p+i*8,x,true);});};
 tags.forEach((t,i)=>{const e=10+i*12;v.setUint16(e,t.id,true);v.setUint16(e+2,t.type,true);v.setUint32(e+4,cnt(t),true);
  if(t.off!=null){v.setUint32(e+8,t.off,true);put(t.off,t);}else put(e+8,t);});
 v.setUint32(10+tags.length*12,0,true);
 const nd=g.nodata==null?-9999:g.nodata;for(let i=0;i<w*h;i++){const x=g.values[i];v.setFloat32(dataOff+i*4,x==null||Number.isNaN(x)?nd:x,true);}
 return new Uint8Array(buf);}
// ---------- NetCDF-3 classic (CDF-1), big-endian. spec: {dims:{name:len}, vars:[{name,dims:[..],type:'f4'|'f8',attrs:{},data:Float32Array|Float64Array|Array}], attrs:{}}
function netcdf(spec,meta){const P=prov(meta),ga=Object.assign({Conventions:'CF-1.8',title:P.title,source:P.sources.join(' | '),history:P.created+' '+P.generator,crs:P.crs,parameters:JSON.stringify(P.parameters)},spec.attrs||{});
 const out=[];let len=0;const B=n=>{const b=new DataView(new ArrayBuffer(n));out.push(b);len+=n;return b;};
 const i32=x=>B(4).setInt32(0,x);const pad=n=>{const p=(4-n%4)%4;if(p)B(p);};
 const name=s=>{const b=te(s);i32(b.length);const d=B(b.length);b.forEach((x,i)=>d.setUint8(i,x));pad(b.length);};
 const attrs=a=>{const k=Object.keys(a).filter(k=>a[k]!=null&&a[k]!=='');if(!k.length){i32(0);i32(0);return;}i32(12);i32(k.length);
  for(const n of k){name(n);const v=a[n];if(typeof v==='number'){i32(6);i32(1);B(8).setFloat64(0,v);}else if(Array.isArray(v)){i32(6);i32(v.length);const d=B(8*v.length);v.forEach((x,i)=>d.setFloat64(i*8,x));}
   else{const b=te(String(v));i32(2);i32(b.length);const d=B(b.length);b.forEach((x,i)=>d.setUint8(i,x));pad(b.length);}}};
 const dn=Object.keys(spec.dims);
 const header=()=>{out.length=0;len=0;const m=B(4);[0x43,0x44,0x46,1].forEach((x,i)=>m.setUint8(i,x));i32(0);
  i32(10);i32(dn.length);for(const d of dn){name(d);i32(spec.dims[d]);}attrs(ga);
  i32(11);i32(spec.vars.length);for(const v of spec.vars){name(v.name);i32(v.dims.length);v.dims.forEach(d=>i32(dn.indexOf(d)));attrs(v.attrs||{});
   const n=v.dims.reduce((a,d)=>a*spec.dims[d],1),es=v.type==='f8'?8:4;v._n=n;v._vs=n*es+((4-(n*es)%4)%4);i32(v.type==='f8'?6:5);i32(v._vs);v._beg=B(4);}
  return len;};
 const hl=header();let off=hl;for(const v of spec.vars){v._beg.setInt32(0,off);off+=v._vs;}
 const buf=new Uint8Array(off);let p=0;for(const d of out){buf.set(new Uint8Array(d.buffer),p);p+=d.byteLength;}
 const dv=new DataView(buf.buffer);for(const v of spec.vars){let q=v._beg.getInt32(0);const f=v.attrs&&v.attrs._FillValue!=null?v.attrs._FillValue:(v.type==='f8'?9.969209968386869e36:9.96921e36);
  for(let i=0;i<v._n;i++){const x=v.data[i];const y=x==null||Number.isNaN(x)?f:x;if(v.type==='f8'){dv.setFloat64(q,y);q+=8;}else{dv.setFloat32(q,y);q+=4;}}}
 return buf;}
// ---------- KML / KMZ
const xe=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function kml(features,meta){const P=prov(meta);const c=a=>a.map(p=>p[0]+','+p[1]+(p[2]!=null?','+p[2]:'')).join(' ');
 const geo=g=>g.type==='Point'?`<Point><coordinates>${c([g.coordinates])}</coordinates></Point>`:g.type==='LineString'?`<LineString><tessellate>1</tessellate><coordinates>${c(g.coordinates)}</coordinates></LineString>`:
  g.type==='Polygon'?`<Polygon><outerBoundaryIs><LinearRing><coordinates>${c(g.coordinates[0])}</coordinates></LinearRing></outerBoundaryIs>${g.coordinates.slice(1).map(r=>`<innerBoundaryIs><LinearRing><coordinates>${c(r)}</coordinates></LinearRing></innerBoundaryIs>`).join('')}</Polygon>`:'';
 const pm=features.map(f=>{const pr=f.properties||{};return `<Placemark><name>${xe(pr.name||'')}</name><ExtendedData>${Object.entries(pr).map(([k,v])=>`<Data name="${xe(k)}"><value>${xe(typeof v==='object'?JSON.stringify(v):v)}</value></Data>`).join('')}</ExtendedData>${geo(f.geometry)}</Placemark>`;}).join('\n');
 return `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${xe(P.title)}</name><description>${xe(JSON.stringify(P))}</description>\n${pm}\n</Document></kml>\n`;}
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
const crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;};
function zip(files){// [{name,data:Uint8Array}] stored (method 0)
 const parts=[],cd=[];let off=0;const d=new Date(),dt=((d.getFullYear()-1980)<<9|(d.getMonth()+1)<<5|d.getDate()),tm=(d.getHours()<<11|d.getMinutes()<<5|(d.getSeconds()>>1));
 for(const f of files){const n=te(f.name),c=crc32(f.data),h=new DataView(new ArrayBuffer(30));
  [[0,0x04034b50,4],[4,20,2],[6,0x0800,2],[8,0,2],[10,tm,2],[12,dt,2],[14,c,4],[18,f.data.length,4],[22,f.data.length,4],[26,n.length,2],[28,0,2]].forEach(([p,v,s])=>s===4?h.setUint32(p,v,true):h.setUint16(p,v,true));
  parts.push(new Uint8Array(h.buffer),n,f.data);const e=new DataView(new ArrayBuffer(46));
  [[0,0x02014b50,4],[4,20,2],[6,20,2],[8,0x0800,2],[10,0,2],[12,tm,2],[14,dt,2],[16,c,4],[20,f.data.length,4],[24,f.data.length,4],[28,n.length,2],[30,0,2],[32,0,2],[34,0,2],[36,0,2],[38,0,4],[42,off,4]].forEach(([p,v,s])=>s===4?e.setUint32(p,v,true):e.setUint16(p,v,true));
  cd.push(new Uint8Array(e.buffer),n);off+=30+n.length+f.data.length;}
 const cdl=cd.reduce((a,b)=>a+b.length,0),end=new DataView(new ArrayBuffer(22));
 [[0,0x06054b50,4],[8,files.length,2],[10,files.length,2],[12,cdl,4],[16,off,4]].forEach(([p,v,s])=>s===4?end.setUint32(p,v,true):end.setUint16(p,v,true));
 const all=parts.concat(cd,[new Uint8Array(end.buffer)]),out=new Uint8Array(all.reduce((a,b)=>a+b.length,0));let p=0;for(const a of all){out.set(a,p);p+=a.length;}return out;}
const kmz=(features,meta)=>zip([{name:'doc.kml',data:te(kml(features,meta))}]);
// ---------- charts: serialise an existing <svg>; PNG via canvas in the browser
function svgText(svg,meta){const c=svg.cloneNode(true);c.setAttribute('xmlns','http://www.w3.org/2000/svg');const P=prov(meta);
 const d=c.ownerDocument.createElementNS('http://www.w3.org/2000/svg','desc');d.textContent=JSON.stringify(P);c.insertBefore(d,c.firstChild);
 if(!c.querySelector('rect[data-bg]')){const r=c.ownerDocument.createElementNS('http://www.w3.org/2000/svg','rect');r.setAttribute('data-bg','1');r.setAttribute('width','100%');r.setAttribute('height','100%');r.setAttribute('fill','#0c111a');c.insertBefore(r,d.nextSibling);}
 return new XMLSerializer().serializeToString(c);}
function png(svg,scale=2){return new Promise((res,rej)=>{const s=svgText(svg,{}),img=new Image(),vb=svg.viewBox.baseVal;const w=(vb&&vb.width)||svg.clientWidth||600,h=(vb&&vb.height)||svg.clientHeight||400;
 img.onload=()=>{const cv=document.createElement('canvas');cv.width=w*scale;cv.height=h*scale;cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);cv.toBlob(b=>b?res(b):rej(Error('png failed')),'image/png');};
 img.onerror=()=>rej(Error('svg render failed'));img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);});}
// ---------- HTML report (self-contained)
function report({title,sections=[],meta}){const P=prov(Object.assign({title},meta));
 const body=sections.map(s=>`<section><h2>${xe(s.heading)}</h2>${s.text?`<p>${xe(s.text)}</p>`:''}${s.svg||''}${s.table?`<table><tr>${s.table.cols.map(c=>`<th>${xe(c)}</th>`).join('')}</tr>${s.table.rows.map(r=>`<tr>${r.map(v=>`<td>${xe(v??'')}</td>`).join('')}</tr>`).join('')}</table>`:''}</section>`).join('\n');
 return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${xe(P.title)}</title><style>body{font:14px/1.5 system-ui,sans-serif;max-width:900px;margin:2em auto;padding:0 1em;color:#111}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:2px 6px;text-align:right}svg{max-width:100%;height:auto;background:#0c111a}.prov{font-size:12px;color:#555}</style></head><body><h1>${xe(P.title)}</h1>
<p class="prov">Generated ${xe(P.created)} by ${xe(P.generator)} · CRS ${xe(P.crs)}</p>${body}
<h2>Sources and citations</h2><ul>${P.sources.map(s=>`<li>${xe(s)}</li>`).join('')}</ul><h2>Parameters</h2><pre>${xe(JSON.stringify(P.parameters,null,1))}</pre></body></html>\n`;}
function download(name,data,type){const b=data instanceof Blob?data:new Blob([data],{type});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1000);return b.size;}
const api={VERSION,prov,csv,json,geojson,geotiff,netcdf,kml,kmz,zip,crc32,svgText,png,report,download};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.EarthExport=api;
})(typeof window!=='undefined'?window:globalThis);
