/* Shared OpenFreeMap vector-tile cache (OpenMapTiles schema, z0–14) for the
   Cesium buildings and roads passes: one request per tile serves both. */
(function(){
'use strict';
const TILEJSON='https://tiles.openfreemap.org/planet';
let template=null;
const cache=new Map();
const limit=()=>matchMedia('(pointer:coarse)').matches?40:90;
function tpl(){
 return template||(template=fetch(TILEJSON,{credentials:'omit'}).then(r=>r.ok?r.json():Promise.reject(Error('tilejson'))).then(j=>j.tiles[0]).catch(e=>{template=null;throw e;}));
}
function get(z,x,y){
 const key=z+'/'+x+'/'+y;
 let p=cache.get(key);
 if(p){cache.delete(key);cache.set(key,p);return p;}
 p=tpl().then(t=>fetch(t.replace('{z}',z).replace('{x}',x).replace('{y}',y),{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)}))
  .then(r=>r.ok?r.arrayBuffer():Promise.reject(Error('tile '+r.status)))
  .then(buf=>new window.EarthMVT.VectorTile(new window.EarthMVT.Pbf(buf)))
  .catch(()=>{cache.delete(key);return null;});
 cache.set(key,p);
 while(cache.size>limit())cache.delete(cache.keys().next().value);
 return p;
}
function tileXY(lat,lon,z){
 const n=2**z,la=lat*Math.PI/180;
 return [Math.floor((lon+180)/360*n),Math.floor((1-Math.log(Math.tan(la)+1/Math.cos(la))/Math.PI)/2*n)];
}
// Tiles around a point, nearest first.
function around(lat,lon,z,r=1){
 const n=2**z,[x,y]=tileXY(lat,lon,z),out=[];
 for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const ty=y+dy;if(ty>=0&&ty<n)out.push([(x+dx+n)%n,ty,Math.abs(dx)+Math.abs(dy)]);}
 return out.sort((a,b)=>a[2]-b[2]).map(([tx,ty])=>[tx,ty]);
}
window.EarthVectorTiles={get,around,tileXY};
})();
