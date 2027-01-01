/* Earth clouds core: pure functions shared by the browser and the AE-V1 regression tests.
   Geostationary infrared tiles from NASA GIBS are colour-mapped brightness temperatures. The GIBS
   colour map is inverted to temperature, and a pixel counts as cloud only when it is clearly colder
   than the NOAA GFS model surface temperature below it. Low, warm clouds and fog are not detected:
   that is a limit of infrared imagery, stated in the interface. */
(function(root){
'use strict';
/* GIBS colour-map XML, read in any attribute order (XML does not fix the order):
   [{title, entries:[{r,g,b,value,transparent,nodata}]}]. A band "[a,b)" or "(a,b]" gives its
   midpoint, "[a]" gives a, and an open end ("-INF"/"+INF") gives the finite bound. */
const xmlAttrs=tag=>{const o={};for(const m of tag.matchAll(/([A-Za-z_:][\w:.-]*)\s*=\s*"([^"]*)"/g))o[m[1]]=m[2];return o;};
function band(text){
 const v=/^\s*[\[(]([^,\])]*)(?:,([^\])]*))?[\])]\s*$/.exec(text||'');if(!v)return NaN;
 const lo=parseFloat(v[1]),hi=v[2]===undefined?lo:parseFloat(v[2]);
 return Number.isFinite(lo)&&Number.isFinite(hi)?(lo+hi)/2:Number.isFinite(lo)?lo:hi;
}
function colorMaps(xml){
 const maps=[];
 for(const m of String(xml).matchAll(/<ColorMap\b([^>]*)>([\s\S]*?)<\/ColorMap>/g)){
  const entries=[];
  for(const e of m[2].matchAll(/<ColorMapEntry\b([^>]*?)\/?>/g)){
   const a=xmlAttrs(e[1]),rgb=/^(\d+),(\d+),(\d+)$/.exec(a.rgb||'');if(!rgb)continue;
   entries.push({r:+rgb[1],g:+rgb[2],b:+rgb[3],value:band(a.value),transparent:a.transparent==='true',nodata:a.nodata==='true'});
  }
  maps.push({title:xmlAttrs(m[1]).title||'',entries});
 }
 return maps;
}
// Infrared window colour map -> [{r,g,b,t}] with t the band midpoint in degC.
function parseColormap(xml){
 const out=[];
 for(const cm of colorMaps(xml))for(const e of cm.entries)if(!e.nodata&&Number.isFinite(e.value))out.push({r:e.r,g:e.g,b:e.b,t:e.value});
 if(out.length<50)throw Error('colormap incomplete');
 return out;
}
/* Nearest colour lookup on a 32x32x32 cube (tiles are resampled, so colours blend between entries).
   The GIBS table uses grey twice: a warm ramp (about -19 to +57 C) and a second ramp for the
   coldest tops (-79 to -70 C). The main table keeps the warm ramp; lut.cold maps a grey level to
   the cold ramp, used only next to coloured pixels below -60 C (see brightnessAt). */
const isGrey=(r,g,b)=>Math.abs(r-g)<10&&Math.abs(g-b)<10&&Math.abs(r-b)<10;
function buildLut(entries){
 const coldGrey=e=>e.r===e.g&&e.g===e.b&&e.t<-60&&e.r<250;
 const main=entries.filter(e=>!coldGrey(e)),cold=entries.filter(coldGrey).sort((a,b)=>b.r-a.r);
 const lut=new Float32Array(32768);
 for(let i=0;i<32768;i++){
  const r=((i>>10)&31)*8+4,g=((i>>5)&31)*8+4,b=(i&31)*8+4;
  let best=Infinity,t=NaN;
  for(const e of main){const d=(e.r-r)**2+(e.g-g)**2+(e.b-b)**2;if(d<best){best=d;t=e.t;}}
  lut[i]=t;
 }
 const ramp=new Float32Array(256).fill(NaN);
 if(cold.length>1)for(let v=0;v<256;v++){
  let k=0;while(k<cold.length-2&&cold[k+1].r>v)k++;
  const a=cold[k],b=cold[k+1],f=Math.max(0,Math.min(1,(a.r-v)/(a.r-b.r||1)));ramp[v]=a.t+(b.t-a.t)*f;
 }
 lut.cold=ramp;
 return lut;
}
const brightness=(lut,r,g,b)=>lut[((r>>3)<<10)|((g>>3)<<5)|(b>>3)];
// Brightness temperature of pixel i in RGBA data of width w, resolving the two grey ramps.
function brightnessAt(lut,d,i,w){
 const r=d[i],g=d[i+1],b=d[i+2],t=brightness(lut,r,g,b);
 if(!lut.cold||!isGrey(r,g,b)||r>=250)return t;
 const n=d.length;
 const col=(i>>2)%w;
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2]]){
  if(col+dx<0||col+dx>=w)continue;
  const j=i+(dy*w+dx)*4;if(j<0||j>=n||d[j+3]===0)continue;
  const R=d[j],G=d[j+1],B=d[j+2];
  if(!isGrey(R,G,B)&&brightness(lut,R,G,B)<-60){const c=lut.cold[Math.round((r+g+b)/3)];return Number.isFinite(c)?c:t;}
 }
 return t;
}
/* ERDDAP .csv0 "time,lat,lon,value" rows -> regular grid (rows north to south, columns from lon 0).
   Values are returned as in the file (GFS tmpsfc is in kelvin): convert before cloudAlpha, which
   takes degrees Celsius. */
function parseScalarCsv0(text){
 const rows=text.trim().split(/\r?\n/).map(l=>l.split(','));
 if(!rows.length||rows[0].length!==4)throw Error('scalar schema');
 const time=rows[0][0],lats=[],lons=[],sl=new Set(),so=new Set();
 for(const r of rows){if(r.length!==4||r[0]!==time)throw Error('scalar schema');const a=+r[1],o=+r[2];if(!sl.has(a)){sl.add(a);lats.push(a);}if(!so.has(o)){so.add(o);lons.push(o);}}
 const nlat=lats.length,nlon=lons.length;
 if(nlat<3||nlon<3||nlat*nlon!==rows.length)throw Error('scalar grid incomplete');
 const dlat=lats[1]-lats[0],dlon=lons[1]-lons[0];
 if(!(dlat<0)||!(dlon>0))throw Error('scalar grid order');
 for(let i=0;i<nlat;i++)if(Math.abs(lats[i]-(lats[0]+i*dlat))>1e-6)throw Error('scalar grid spacing');
 for(let i=0;i<nlon;i++)if(Math.abs(lons[i]-(lons[0]+i*dlon))>1e-6)throw Error('scalar grid spacing');
 for(let i=0;i<rows.length;i++)if(+rows[i][1]!==lats[Math.floor(i/nlon)]||+rows[i][2]!==lons[i%nlon])throw Error('scalar grid order');
 const v=new Float32Array(rows.length);for(let i=0;i<rows.length;i++){const x=+rows[i][3];v[i]=Number.isFinite(x)?x:NaN;}
 return {time,lat0:lats[0],dlat,lon0:lons[0],dlon,nlat,nlon,v,wraps:Math.abs(nlon*dlon-360)<1e-6};
}
// Bilinear sample; longitude wraps only on a global grid; NaN outside the grid or next to an
// invalid cell that carries weight.
function sampleScalar(f,lat,lon){
 const y=(lat-f.lat0)/f.dlat;if(!(y>=0&&y<=f.nlat-1))return NaN;
 const x=((lon-f.lon0)%360+360)%360/f.dlon,r0=Math.min(f.nlat-2,Math.floor(y)),fy=y-r0,fx=x-Math.floor(x);
 let c0=Math.floor(x),c1=c0+1;
 if(f.wraps===false){if(c0>f.nlon-1||(c0===f.nlon-1&&fx>0))return NaN;if(c1>f.nlon-1)c1=c0;}
 c0%=f.nlon;c1%=f.nlon;
 const idx=[r0*f.nlon+c0,r0*f.nlon+c1,(r0+1)*f.nlon+c0,(r0+1)*f.nlon+c1],w=[(1-fx)*(1-fy),fx*(1-fy),(1-fx)*fy,fx*fy];
 let s=0;for(let k=0;k<4;k++){if(w[k]===0)continue;const v=f.v[idx[k]];if(!Number.isFinite(v))return NaN;s+=v*w[k];}
 return s;
}
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
/* Cloud opacity 0..1 from brightness temperature bt and surface temperature tsfc (both degC).
   Without a surface temperature only very cold tops (deep cloud) are shown. */
function cloudAlpha(bt,tsfc){
 if(!Number.isFinite(bt))return 0;
 if(!Number.isFinite(tsfc))return smooth(-25,-55,bt);
 return smooth(12,36,tsfc-bt);
}
// Latitude and longitude of a pixel centre in a Web Mercator tile.
function pixelLatLon(z,x,y,px,py,size=256){
 const n=2**z,lon=(x+(px+.5)/size)/n*360-180,m=Math.PI*(1-2*(y+(py+.5)/size)/n);
 return {lat:Math.atan(Math.sinh(m))*180/Math.PI,lon};
}
/* 0..1 weight by great-circle distance from the sub-satellite point (a geostationary satellite sits
   over the equator). Beyond about 60 degrees the slant path makes the infrared read colder than the
   scene (limb cooling), which would show as false cloud, so the image fades out from inner to outer. */
function diskWeight(lat,lon,subLon,inner=50,outer=60){
 const D=Math.PI/180,c=Math.acos(Math.max(-1,Math.min(1,Math.cos(lat*D)*Math.cos((lon-subLon)*D))))/D;
 return Math.max(0,Math.min(1,(outer-c)/(outer-inner)));
}
/* Morphological closing (3x3 max, then 3x3 min) of an opacity grid in place. Tiles are resampled
   by GIBS, so palette colours blend at colour-zone edges and read as warm specks inside cloud;
   closing fills holes up to 2 px without growing cloud edges. */
function closeAlpha(a,w,h){
 const pass=(src,dst,f)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=src[y*w+x];for(let dy=-1;dy<=1;dy++){const Y=y+dy;if(Y<0||Y>=h)continue;for(let dx=-1;dx<=1;dx++){const X=x+dx;if(X<0||X>=w)continue;v=f(v,src[Y*w+X]);}}dst[y*w+x]=v;}};
 const t=new Float32Array(a.length);pass(a,t,Math.max);pass(t,a,Math.min);return a;
}
/* NASA GIBS GPM_Precipitation_Rate colour map -> {rain:[...], snow:[...]} entries {r,g,b,rate}
   (rate = band midpoint, mm/h; open-ended top band = its lower bound). */
function parsePrecipColormap(xml){
 const out={rain:[],snow:[]};
 for(const cm of colorMaps(xml)){
  const key=cm.title==='Rain Rate'?'rain':cm.title==='Snow Rate'?'snow':null;if(!key)continue;
  for(const e of cm.entries)if(!e.transparent&&Number.isFinite(e.value))out[key].push({r:e.r,g:e.g,b:e.b,rate:e.value});
 }
 if(out.rain.length<50||out.snow.length<20)throw Error('precip colormap incomplete');
 return out;
}
/* One IMERG tile pixel -> {phase:'rain'|'snow', rate} for an exact (or near, distance^2 <= 48)
   palette colour, {phase:'none', rate:0} for a transparent pixel (below 0.1 mm/h), null otherwise. */
function precipFromPixel(cm,r,g,b,a){
 if(a===0)return {phase:'none',rate:0};
 let best=null,bd=49;
 for(const phase of ['rain','snow'])for(const e of cm[phase]){const d=(e.r-r)**2+(e.g-g)**2+(e.b-b)**2;if(d<bd){bd=d;best={phase,rate:e.rate};}}
 return best;
}
/* A GIBS colour map whose ColorMap has the given title, with value ranges "[a,b)":
   entries {r,g,b,value} (band midpoint). Used for MODIS cloud-top temperature (K). */
function parseRangeColormap(xml,title){
 const cm=colorMaps(xml).find(c=>c.title===title);
 if(!cm)throw Error('colormap '+title+' missing');
 const out=cm.entries.filter(e=>!e.transparent&&Number.isFinite(e.value)).map(e=>({r:e.r,g:e.g,b:e.b,value:e.value}));
 if(out.length<50)throw Error('colormap '+title+' incomplete');
 return out;
}
// Nearest colour-map value for a pixel (distance^2 <= 48), else NaN.
function valueFromPixel(entries,r,g,b){
 let best=NaN,bd=49;
 for(const e of entries){const d=(e.r-r)**2+(e.g-g)**2+(e.b-b)**2;if(d<bd){bd=d;best=e.value;}}
 return best;
}
/* Opacity of a pixel that MODIS already classed as cloud, from its cloud-top temperature (K):
   low warm tops thinner, high cold tops nearly opaque. */
const modisAlpha=k=>Number.isFinite(k)?.5+.45*smooth(285,225,k):0;
// Share of a point covered by none of the geostationary disks (0..1).
/* EUMETSAT cloud mask WMS pixel -> cloud opacity 0..1. The default style paints cloud white
   (255,255,255), clear land green (1,192,1) and clear water blue (1,1,255); resampled edge pixels are
   blends with white, so the smallest channel measures the cloud share of the pixel. */
function maskAlpha(r,g,b,a){if(!a)return 0;return Math.max(0,Math.min(1,(Math.min(r,g,b)-1)/254));}
/* EUMETView msg_fes:ir108 (SEVIRI 10.8 um) pixel grey -> brightness temperature (deg C), for display
   only. The WMS default style has no documented temperature scale, so this line was fitted to GOES-East
   ABI Band 13 (GIBS colour map) over the overlap 10S-15N, 45-20W on 2026-12-24 (Meteosat 11:15, GOES
   11:20 UTC; n=35,656, r=-0.94, residual SD 5.9 C). No temperature value is shown from it. */
const meteosatIrBt=g=>26.6-.329*g;
const gapWeight=(lat,lon,subs)=>1-Math.max(0,...subs.map(s=>diskWeight(lat,lon,s)));
// Weight of a gap-filling disk: only the part of its own disk weight that exceeds every other disk in use,
// so it adds nothing where another satellite already draws fully, and disk + others + gapWeight sum to 1.
const fillWeight=(lat,lon,sub,others)=>Math.max(0,diskWeight(lat,lon,sub)-Math.max(0,...others.map(s=>diskWeight(lat,lon,s))));
const api={maskAlpha,meteosatIrBt,fillWeight,parseRangeColormap,valueFromPixel,modisAlpha,gapWeight,parsePrecipColormap,precipFromPixel,closeAlpha,diskWeight,parseColormap,buildLut,brightness,brightnessAt,parseScalarCsv0,sampleScalar,cloudAlpha,pixelLatLon};
if(typeof module==='object'&&module.exports)module.exports=api;else root.EarthCloudsCore=api;
})(typeof window!=='undefined'?window:globalThis);
