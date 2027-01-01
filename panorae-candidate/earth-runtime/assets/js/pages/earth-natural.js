/* Natural-feature names on the globe: oceans and seas, lakes, major rivers (with their courses),
   mountain ranges, peaks, deserts, plateaus, canyons and valleys, and named undersea features
   (IHO-IOC GEBCO Gazetteer of Undersea Feature Names, www.gebco.net). Data: Natural Earth (public
   domain), built into assets/data/earth/natural-features.json. Names only; no heights. Loaded on
   first use and shown with the place-name layer. */
(function(){
'use strict';
const SRC='assets/data/earth/natural-features.json';
const WATER='#a8d8ff',STYLE={
 ocean:{color:WATER,font:'italic 600 17px Arial',scale:1},
 sea:{color:WATER,font:'italic 500 14px Arial',scale:.88},
 lake:{color:WATER,font:'italic 500 13px Arial',scale:.82},
 river:{color:'#8ccaff',font:'italic 500 13px Arial',scale:.82},
 range:{color:'#ecd5a6',font:'600 13px Arial',scale:.88},
 land:{color:'#e6d9bf',font:'500 13px Arial',scale:.82},
 canyon:{color:'#f4c79a',font:'600 13px Arial',scale:.88},
 peak:{color:'#ffe6b8',font:'500 12px Arial',scale:.82},
 // Undersea features (IHO-IOC GEBCO gazetteer): ridges, trenches, basins, fracture zones; cooler blue than sea names.
 undersea:{color:'#9cc4dc',font:'italic 500 12px Arial',scale:.82}};
// Camera distance (m) within which a name shows: oceans from far away, minor features only close in.
function range(cls,rank){
 if(cls==='ocean')return [2.5e6,4.5e7];
 if(rank<=1)return [0,1.2e7];
 if(rank<=3)return [1.5e5,5e6];
 return [0,1.8e6];
}
const lineRange=rank=>rank<=2?1.2e7:rank<=4?5e6:2.2e6;
let data=null,loading=null,labels=[],lines=[],lang='',built=null,want=false;
// Undersea names (class undersea, 727 features) are not all kept as entities: every label entity costs work in every
// frame even when out of range (measured on software WebGL: 8.4 -> 4.8 frames/s with all of them). Only those near the
// view and within their display distance are created, at most SEA_MAX, nearest first, refreshed when the camera stops.
// They float 100 m above the ellipsoid (above the sea surface everywhere; the geoid stays within about +-110 m).
const SEA_MAX=120;let sea=[],seaShown=new Map(),seaOff=null;
function load(){
 if(data)return Promise.resolve(data);
 loading=loading||fetch(SRC,{credentials:'same-origin'}).then(r=>r.ok?r.json():Promise.reject(Error('natural features '+r.status))).then(d=>(data=d)).catch(e=>{loading=null;throw e;});
 return loading;
}
// Exact site code first, then by script/primary language (zh-Hant, zh-HK -> zh-TW; ja-JP -> ja).
function langIndex(code){
 const L=data.langs||[],c=String(code||'en');let i=L.indexOf(c);if(i>=0)return i;
 const lc=c.toLowerCase();if(lc.startsWith('zh'))return L.indexOf(/hant|tw|hk|mo/.test(lc)?'zh-TW':'zh-CN');
 i=L.indexOf(lc.split('-')[0]);return i<0?0:i;
}
function clear(){for(const {entity} of labels)built?.entities.remove(entity);for(const e of lines)built?.entities.remove(e);seaClear();if(seaOff)seaOff();seaOff=null;sea=[];labels=[];lines=[];lang='';built=null;}
function nameFor(l,code){const i=Math.max(0,langIndex(code));const n=l[4][i]||l[4][0];return l[0]==='peak'?'▲ '+n:n;}
function build(C,viewer){
 for(const [rank,coords] of data.rivers){
  lines.push(viewer.entities.add({polyline:{positions:C.Cartesian3.fromDegreesArray(coords.flat()),width:rank<=2?2:1.4,clampToGround:true,
   material:C.Color.fromCssColorString('#5fb2ff').withAlpha(rank<=2?.7:.5),distanceDisplayCondition:new C.DistanceDisplayCondition(0,lineRange(rank))}}));
 }
 for(const l of data.labels){
  if(l[0]==='undersea'){sea.push(l);continue;}
  const [cls,lon,lat,rank]=l,s=STYLE[cls]||STYLE.land;
  const entity=viewer.entities.add({position:C.Cartesian3.fromDegrees(lon,lat,0),label:{text:'',font:s.font,scale:s.scale,
   fillColor:C.Color.fromCssColorString(s.color).withAlpha(.92),outlineColor:C.Color.BLACK.withAlpha(.72),outlineWidth:3,style:C.LabelStyle.FILL_AND_OUTLINE,
   heightReference:C.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:0,distanceDisplayCondition:new C.DistanceDisplayCondition(...range(cls,rank))}});
  window.EarthHorizon(viewer).label(entity);
  labels.push({entity,l});
 }
}
function seaClear(){for(const e of seaShown.values())built?.entities.remove(e);seaShown.clear();}
function seaUpdate(C,viewer){
 if(!want||built!==viewer||!sea.length){seaClear();return;}
 const cam=viewer.camera.positionCartographic,h=cam.height,lo0=cam.longitude,la0=cam.latitude,R=6371000,pick=[];
 for(const l of sea){
  const la=l[2]*Math.PI/180,dl=l[1]*Math.PI/180-lo0,x=Math.sin((la-la0)/2)**2+Math.cos(la)*Math.cos(la0)*Math.sin(dl/2)**2;
  const d=2*R*Math.asin(Math.min(1,Math.sqrt(x))),far=range('undersea',l[3])[1];
  if(Math.hypot(h,d)<=far&&d<=Math.max(1.5e6,2.5*h))pick.push([d,l]);
 }
 pick.sort((a,b)=>a[0]-b[0]);const keep=new Set(pick.slice(0,SEA_MAX).map(x=>x[1])),s=STYLE.undersea;
 for(const [l,e] of seaShown)if(!keep.has(l)){viewer.entities.remove(e);seaShown.delete(l);}
 for(const l of keep)if(!seaShown.has(l))seaShown.set(l,window.EarthHorizon(viewer).label(viewer.entities.add({position:C.Cartesian3.fromDegrees(l[1],l[2],100),label:{text:nameFor(l,lang),font:s.font,scale:s.scale,
  fillColor:C.Color.fromCssColorString(s.color).withAlpha(.92),outlineColor:C.Color.BLACK.withAlpha(.72),outlineWidth:3,style:C.LabelStyle.FILL_AND_OUTLINE,
  disableDepthTestDistance:0,distanceDisplayCondition:new C.DistanceDisplayCondition(...range('undersea',l[3]))}})));
 viewer.scene.requestRender();
}
async function sync(C,viewer,on,code){
 want=!!on;
 if(!on){for(const {entity} of labels)entity.show=false;for(const e of lines)e.show=false;seaClear();viewer.scene.requestRender();return;}
 try{await load();}catch(_){return;}
 // Switched off (or to another viewer) while the data loaded: do nothing now.
 if(!want)return;
 if(built&&built!==viewer)clear();
 if(!labels.length){build(C,viewer);built=viewer;seaOff=viewer.camera.moveEnd.addEventListener(()=>seaUpdate(C,viewer));}
 if(code!==lang){lang=code;for(const {entity,l} of labels)entity.label.text=nameFor(l,code);seaClear();}
 seaUpdate(C,viewer);
 for(const {entity} of labels)entity.show=true;for(const e of lines)e.show=true;
 viewer.scene.requestRender();
}
// Nearest named feature for the location query, from the same file: summits within 10 km, canyons and valleys within
// 40 km, lakes within 25 km of the label point; undersea features (IHO-IOC GEBCO gazetteer, all at least 150 km long)
// by their mapped outline in undersea-shapes.json (loaded on the first query): inside an area, or within 50 km of a
// line, area edge or point group. Lakes use their Natural Earth outline (lake-shapes.json): inside, or within 10 km of
// the shore. A feature with no outline (file unreadable or no entry) falls back to its label-point radius (undersea
// 250 km, lake 25 km). Distance is scaled by the class radius, so a near summit wins over a far trench. Names only.
// Seas and oceans (marine-shapes.json) count only when the click is inside their polygon, and rank below every other
// class (TIER): any trench, ridge, basin, lake or peak in range wins; a sea wins over an ocean.
// Mountain ranges (range-shapes.json, Natural Earth 1:10m generalized outlines) and land regions (land-shapes.json:
// deserts, plateaus, plains, peninsulas, deltas, ...) count only inside. Their tiers start at 1, so any peak, lake,
// canyon or undersea feature within its radius (score km/radius < 1) wins; then range (1) over land region (1.01)
// over sea (1.02) over ocean (2). Land regions return their Natural Earth region class as kind.
// Rivers (river-shapes.json: Natural Earth 1:50m centrelines of the 38 labelled rivers, as drawn) count within 5 km of
// their course only (score km/5), so a river near the click wins over the range or region around it.
// Canyons and valleys (canyon-shapes.json, Natural Earth 1:10m Valley and Gorge polygons) count inside or within 5 km
// of their outline at tier 0.99 + km/5 (gorges and valleys alike: their outlines are coarse), below near point features.
// Coasts (coast-shapes.json, Natural Earth 1:10m Coast regions) are query-only: no globe label, names in the file
// (record field 8, in the order of data.langs). Their outlines are coarse (coastal towns lie a few km outside), so a
// coast counts within 7 km: score 1.004 + km/1400 (below 1.01), above seas and land regions, below ranges and near point features.
const NEAR={undersea:250,peak:10,canyon:40,lake:25,river:0,range:0,land:0,sea:0,ocean:0},SHAPE_KM=50,SHAPE_R={undersea:50,lake:10,river:5,canyon:5,range:0,land:0,sea:0,ocean:0},TIER={valley:0.99,range:1,coast:1.004,island:1.015,land:1.01,sea:1.02,ocean:2};
const MARINE='assets/data/earth/marine-shapes.json',SHAPES={undersea:'assets/data/earth/undersea-shapes.json',lake:'assets/data/earth/lake-shapes.json',river:'assets/data/earth/river-shapes.json',canyon:'assets/data/earth/canyon-shapes.json',coast:'assets/data/earth/coast-shapes.json',island:'assets/data/earth/island-shapes.json',group:'assets/data/earth/group-shapes.json',range:'assets/data/earth/range-shapes.json',land:'assets/data/earth/land-shapes.json',sea:MARINE,ocean:MARINE};
const shapes={};
function loadShapes(cls){const u=SHAPES[cls];return shapes[u]||(shapes[u]=fetch(u,{credentials:'same-origin'}).then(r=>r.ok?r.json():Promise.reject(Error(cls+' shapes '+r.status))).then(d=>{const m=new Map();for(const f of d.features){let a=90,b=-90,x0=Infinity,x1=-Infinity,wrap=false;for(const fl of f[4].concat(f[5]||[]))for(let i=1;i<fl.length;i+=2){if(fl[i]<a)a=fl[i];if(fl[i]>b)b=fl[i];const x=fl[i-1];if(x<x0)x0=x;if(x>x1)x1=x;if(i>1&&Math.abs(x-fl[i-3])>180)wrap=true;}f.band=[a,b];f.lonb=wrap||x1-x0>180?null:[x0,x1];m.set(f[0]+'|'+f[1]+'|'+f[2],f);}return m;}).catch(e=>{shapes[u]=null;throw e;}));}
// km from (lat,lon) to a shape, and the area of the smallest enclosing area part when inside (km 0).
// Edges are straight in longitude/latitude as in GeoJSON (the short way across 180 degrees), sampled about every 1 km;
// distances are great-circle, so they hold at the poles and across the antimeridian. A segment whose end points are
// both farther than its length + SHAPE_KM cannot be near and is skipped. Inside test: ray casting with longitudes
// unwrapped around the click; a ring that still jumps more than 180 degrees wraps all longitudes (a polar cap stored
// closed along +-180 degrees, as Natural Earth does) and is tested in plain longitude/latitude. Holes (f[5], lake islands) count
// for distance, and a click inside one is not inside. Single-point parts count as points; an unclosed area ring gets its closing edge.
// True when (lat,lon) is provably farther than km from outline f (its latitude band, then its longitude extent).
function far(f,lat,lon,km){const g=km/111.19;if(lat<f.band[0]-g||lat>f.band[1]+g)return true;const b=f.lonb;if(!b)return false;
 const m=Math.max(Math.abs(lat),Math.abs(f.band[0]),Math.abs(f.band[1]));if(m>80)return false;
 const d=lon>=b[0]&&lon<=b[1]?0:Math.min(((b[0]-lon)%360+360)%360,((lon-b[1])%360+360)%360);return d*111.19*Math.cos(m*Math.PI/180)>km;}
function gc(a,b,c,d){const R=Math.PI/180,x=Math.sin((c-a)*R/2)**2+Math.cos(a*R)*Math.cos(c*R)*Math.sin((d-b)*R/2)**2;return 12742*Math.asin(Math.min(1,Math.sqrt(x)));}
function shapeKm(lat,lon,f,insideOnly){
 // Ray casting at exactly +-90 would run along a cap's polar edge: hold the test latitude just inside.
 const ry=Math.max(-89.9999999,Math.min(89.9999999,lat));
 let best=Infinity,area=Infinity,hole=false;const W=x=>lon+((x-lon)%360+540)%360-180;
 // f[5] (optional): holes of an area feature (lake islands).
 const parts=f[4].map(p=>[p,false]).concat((f[5]||[]).map(p=>[p,true]));
 for(const [flat,isHole] of parts){const pts=[];for(let i=0;i+1<flat.length;i+=2)pts.push([flat[i],flat[i+1]]);
  if(f[3]==='m'||pts.length===1){for(const [x,y] of pts)best=Math.min(best,gc(lat,lon,y,x));continue;}
  const ring=f[3]==='a';if(ring&&pts.length>2){const a=pts[0],b=pts[pts.length-1];if(a[0]!==b[0]||a[1]!==b[1])pts.push(a);}
  if(!insideOnly)for(let i=1;i<pts.length;i++){const [ax,ay]=pts[i-1];let [bx,by]=pts[i];bx=ax+((bx-ax)%360+540)%360-180;
   const da=gc(lat,lon,ay,ax),db=gc(lat,lon,by,bx),L=gc(ay,ax,by,bx);best=Math.min(best,da,db);
   if(Math.min(da,db)>L+SHAPE_KM)continue;const n=Math.min(2000,Math.ceil(L));for(let k=1;k<n;k++){const t=k/n;best=Math.min(best,gc(lat,lon,ay+(by-ay)*t,ax+(bx-ax)*t));}}
  if(ring&&pts.length>3){let q=pts.map(([x,y])=>[W(x),y]);if(q.some((v,i)=>i&&Math.abs(v[0]-q[i-1][0])>180))q=pts;
   let c=false,s=0;for(let i=0,j=q.length-1;i<q.length;j=i++){const [xi,yi]=q[i],[xj,yj]=q[j];s+=(xj*yi-xi*yj)*Math.cos((yi+yj)*Math.PI/360);if((yi>ry)!==(yj>ry)&&lon<(xj-xi)*(ry-yi)/(yj-yi)+xi)c=!c;}if(c){if(isHole)hole=true;else area=Math.min(area,Math.abs(s)/2);}}}
 return area<Infinity&&!hole?{km:0,area}:{km:best,area:Infinity};
}
async function nearest(lat,lon,code){
 lon=((lon+180)%360+360)%360-180;// [-180,180): +180 and -180 are the same meridian
 await load();const S={};await Promise.all(Object.keys(SHAPES).map(c=>loadShapes(c).then(m=>{S[c]=m;},()=>{})));const R=Math.PI/180;let best=null,score=Infinity,size=Infinity,bestL=null,scoreL=Infinity,sizeL=Infinity;
 // Lake island holding the click (island-shapes.json field 9 'lake'): its own lake is skipped below.
 let LI=null;if(S.island)for(const f of S.island.values())if(f[9]==='lake'&&!far(f,lat,lon,0)&&shapeKm(lat,lon,f,false).km===0){LI=f;break;}
 for(const l of data.labels){const r=NEAR[l[0]];if(r===undefined)continue;let km,ref='label',rr=r,area=Infinity;
  // Undersea and lake labels use their outline; the label-point radius is used only when the outline file cannot be
  // read or has no entry for that label (all 727 undersea and 199 lake labels shipped have one).
  const f=S[l[0]]?S[l[0]].get(l[4][0]+'|'+l[1]+'|'+l[2]):null;
  // An outline whose latitude band is farther than its radius cannot match (great-circle >= latitude difference).
  // Sea and ocean (radius 0) count only by outline: without one they never match.
  if(!f&&!r)continue;
  if(LI&&l[0]==='lake'&&(l[4][0]===LI[10]||f&&(f[5]||[]).some(h=>h.length===LI[4][0].length&&h[0]===LI[4][0][0]&&h[1]===LI[4][0][1]&&h[2]===LI[4][0][2])))continue;
  if(f){ref='shape';rr=SHAPE_R[l[0]];if(far(f,lat,lon,rr+1))km=Infinity;else{const m=shapeKm(lat,lon,f,rr===0);km=m.km;area=m.area;}}
  else km=6371*Math.acos(Math.min(1,Math.sin(lat*R)*Math.sin(l[2]*R)+Math.cos(lat*R)*Math.cos(l[2]*R)*Math.cos((lon-l[1])*R)));
  // Equal scores (nested areas are all 0 km inside) go to the smaller area: the feature, not its enclosing basin.
  const sc=(TIER[f&&l[0]==='canyon'?'valley':l[0]]||0)+(rr?km/rr:0);
  if(km<=rr){const c=()=>({cls:l[0],km,ref,name:l[4][Math.max(0,langIndex(code))]||l[4][0],en:l[4][0],kind:(l[0]==='land'&&f&&f[6])||undefined});
   if(sc<score||(sc===score&&area<size)){score=sc;size=area;best=c();}
   // best feature that is not undersea, for a click known to be on land (result.land)
   if(l[0]!=='undersea'&&(sc<scoreL||(sc===scoreL&&area<sizeL))){scoreL=sc;sizeL=area;bestL=c();}}}
 if(S.coast)for(const f of S.coast.values()){if(far(f,lat,lon,8))continue;const m=shapeKm(lat,lon,f,false);if(m.km>7)continue;const sc=TIER.coast+m.km/1400;
  const c=()=>({cls:'coast',km:m.km,ref:'shape',name:(f[7]&&f[7][Math.max(0,langIndex(code))])||f[0],en:f[0]});
  if(sc<score||(sc===score&&m.area<size)){score=sc;size=m.area;best=c();}
  if(sc<scoreL||(sc===scoreL&&m.area<sizeL)){scoreL=sc;sizeL=m.area;bestL=c();}}
 // Islands (island-shapes.json, Natural Earth 1:10m Island regions) are query-only like coasts: inside or within 2 km.
 if(S.island)for(const f of S.island.values()){if(far(f,lat,lon,3))continue;const m=shapeKm(lat,lon,f,false);if(m.km>2)continue;const sc=f[9]==='lake'&&m.km===0?TIER.valley-0.005:TIER.island+m.km/1000;
  const c=()=>Object.assign({cls:'island',km:m.km,ref:'shape',name:(f[7]&&f[7][Math.max(0,langIndex(code))])||f[0],en:f[0]},f[9]==='lake'||f[9]==='approx'?{wd:1}:{});
  if(sc<score||(sc===score&&m.area<size)){score=sc;size=m.area;best=c();}
  if(sc<scoreL||(sc===scoreL&&m.area<sizeL)){scoreL=sc;sizeL=m.area;bestL=c();}}
 if(best&&best.cls==='undersea')best.land=bestL;
 // Island groups (group-shapes.json): hulls over sea, so only offered for the panel to use on land (result.group).
 let grp=null,ga=Infinity,gk=Infinity,gf=null,gn=null;const gc2=[];if(S.group)for(const f of S.group.values()){if(far(f,lat,lon,3))continue;if(f[9]&&shapeKm(lat,lon,f.ml||(f.ml=['',0,0,'a',f[9],[]]),true).km===0)continue;const m=shapeKm(lat,lon,f,false);if(m.km>2)continue;
  gc2.push([f,m]);if(m.km<gk||(m.km===gk&&m.area<ga)){gk=m.km;ga=m.area;gf=f;}}
 // A smaller group nested in the chosen hull (its label point inside it) and within 2 km wins over the hull.
 if(gf&&gk===0){for(const [f,m] of gc2){if(f===gf||m.km===0)continue;const hf=gf.ha||(gf.ha=shapeKm(gf[2],gf[1],gf,true).area),hn=f.ha||(f.ha=shapeKm(f[2],f[1],f,true).area);
  if(hn<hf&&shapeKm(f[2],f[1],gf,true).km===0&&(!gn||m.km<gn[1].km))gn=[f,m];}if(gn){gf=gn[0];gk=gn[1].km;}}
 if(gf)grp={cls:'group',wd:1,km:gk,ref:'shape',name:(gf[7]&&gf[7][Math.max(0,langIndex(code))])||gf[0],en:gf[0]};
 if(grp){if(!best)return grp;if(best.cls==='sea'||best.cls==='ocean'||best.cls==='undersea')best.group=grp;}
 return best;
}
window.EarthNatural={sync,destroy:clear,source:()=>data?.source||'',nearest,labelEntities:()=>want?[...labels.map(x=>x.entity),...seaShown.values()]:[]};
})();
