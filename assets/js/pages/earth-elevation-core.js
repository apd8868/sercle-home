/* Earth elevation core: pure functions shared by the browser and the AE-V1 regression tests.
   Vertical datum: heights from Terrain Tiles and NOAA are orthometric (metres above mean sea
   level, EGM96 geoid). Cesium places geometry on the WGS84 ellipsoid, so the renderer adds the
   geoid undulation N: ellipsoid height h = H + N. The bundled N grid is EGM96 at 1 degree
   (NGA, public domain), bilinear; error against the 15' grid: median 0.2 m, p99 2.1 m. */
(function(root){
'use strict';
const D=Math.PI/180,MAX_LAT=85.0511;
function tileXY(lat,lon,z,size=256){
 const n=2**z,la=Math.max(-MAX_LAT,Math.min(MAX_LAT,lat))*D;
 const L=((lon+180)%360+360)%360,fx=L/360*n,fy=(1-Math.log(Math.tan(la)+1/Math.cos(la))/Math.PI)/2*n;
 const x=Math.min(n-1,Math.max(0,Math.floor(fx))),y=Math.min(n-1,Math.max(0,Math.floor(fy)));
 return {x,y,px:(fx-x)*size,py:(fy-y)*size};
}
// Terrarium encoding: (R*256 + G + B/256) - 32768 metres.
const terrarium=(r,g,b)=>r*256+g+b/256-32768;
function decodeTerrarium(rgba,n=65536){
 const out=new Float32Array(n);
 for(let i=0,j=0;i<n;i++,j+=4)out[i]=terrarium(rgba[j],rgba[j+1],rgba[j+2]);
 return out;
}
function bilinear(t,px,py,size=256){
 const m=size-1,x0=Math.min(m,Math.max(0,Math.floor(px-.5))),y0=Math.min(m,Math.max(0,Math.floor(py-.5)));
 const x1=Math.min(m,x0+1),y1=Math.min(m,y0+1),fx=Math.min(1,Math.max(0,px-.5-x0)),fy=Math.min(1,Math.max(0,py-.5-y0));
 const a=t[y0*size+x0],b=t[y0*size+x1],c=t[y1*size+x0],d=t[y1*size+x1];
 return (a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy;
}
// Geoid undulation N (metres) from a 181x360 Int16 grid in centimetres, rows 90..-90, columns -180..179.
function geoid(grid,lat,lon){
 if(!grid)return 0;
 const y=Math.min(180,Math.max(0,90-lat)),x=(((lon+180)%360)+360)%360;
 const r0=Math.min(179,Math.floor(y)),c0=Math.floor(x)%360,c1=(c0+1)%360,fy=y-r0,fx=x-Math.floor(x);
 const v=(r,c)=>grid[r*360+c]/100;
 return (v(r0,c0)*(1-fx)+v(r0,c1)*fx)*(1-fy)+(v(r0+1,c0)*(1-fx)+v(r0+1,c1)*fx)*fy;
}
/* Which surface to draw for a raw DEM height (orthometric metres).
   ocean: true / false from the coastline land mask, null when the mask is unavailable.
   Land below sea level (Dead Sea, Death Valley, polders) keeps its real negative height.
   Ocean is drawn at the sea surface, or at the sea floor in seafloor mode.
   Without a mask, negative heights fall back to the sea surface (the old behaviour). */
function surfaceHeight(raw,ocean,seafloor){
 if(raw>=0)return raw;
 if(ocean===false)return raw;
 return seafloor?raw:0;
}
/* Classify a point for the query panel. Values are reported as measured by the source;
   nothing is interpolated beyond the source's own grid. */
function classify(elevation,ocean){
 if(elevation==null||!isFinite(elevation))return {kind:'none'};
 if(ocean===true)return elevation<0?{kind:'ocean',depth:-elevation,seabed:elevation}:{kind:'coast',elevation};
 if(ocean===false)return elevation<0?{kind:'below-sea-land',elevation}:{kind:'land',elevation};
 return elevation<0?{kind:'unknown-negative',elevation}:{kind:'land',elevation};
}
// Ground resolution (metres per pixel) of a Web Mercator 256 px tile at zoom z and latitude.
const groundResolution=(lat,z)=>156543.034*Math.cos(Math.max(-MAX_LAT,Math.min(MAX_LAT,lat))*D)/2**z;
const api={tileXY,terrarium,decodeTerrarium,bilinear,geoid,surfaceHeight,classify,groundResolution};
if(typeof module==='object'&&module.exports)module.exports=api;else root.EarthElevationCore=api;
})(typeof window!=='undefined'?window:globalThis);
