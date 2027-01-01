// Place names for the Geographic labels layer: Natural Earth 10m country label points and populated places
// (public domain, bundled as assets/data/earth/places.json). Labels are chosen per frame group by zoom band,
// horizon test and a screen-space collision pass, so names never overlap, never show through the globe and do
// not flicker when the camera moves a little (names already on screen keep a priority bonus).
(function(){
'use strict';
const URL='assets/data/earth/places.json';
const LANG={en:0,'zh':1,'zh-CN':1,'zh-TW':2,es:3,fr:4,ja:5,ko:6};
const MAX_SHOWN=110,CACHE=1600,MARGIN=.04,KEEP_BONUS=.9,THROTTLE=110;
let data=null,loading=null,viewer=null,C=null,want=false,lang='en',items=[],labels=null,dots=null,shown=new Set(),
 lastKey='',lastRun=0,pending=false,ready=false,off=null,cached=[];
function load(){return loading||(loading=fetch(URL).then(r=>{if(!r.ok)throw new Error('places '+r.status);return r.json();}).then(j=>(data=j)));}
const BCP={1:'zh-CN',2:'zh-TW',3:'es',4:'fr',5:'ja',6:'ko'};let regionNames=null,regionLang='';
// Countries: short common names from the browser's CLDR data by ISO code (e.g. 中国, not the formal long name);
// Natural Earth names are the fallback when the code or Intl is missing.
function countryName(it,i){
 if(!it.iso)return null;
 try{const code=BCP[i]||'en';if(regionLang!==code){regionNames=new Intl.DisplayNames([code],{type:'region'});regionLang=code;}const v=regionNames.of(it.iso);return v&&v!==it.iso?v:null;}catch(_){return null;}
}
function nameOf(it){const n=it.names,i=LANG[lang]??0;return (it.kind==='country'&&countryName(it,i))||(i&&n[i])||n[0];}
// Natural Earth zoom -> highest camera height (m) at which the name may appear.
const farFor=z=>5e7/2**Math.max(0,z);
function style(it){
 if(it.kind==='country')return {font:'700 15px system-ui,Arial,sans-serif',fill:'#f4efe2',offset:0};
 if(it.kind==='capital')return {font:'600 13px system-ui,Arial,sans-serif',fill:'#ffffff',offset:-10};
 return {font:'500 12px system-ui,Arial,sans-serif',fill:'#e9eef2',offset:-9};
}
function build(){
 const e=viewer.scene.globe.ellipsoid,inv=e.oneOverRadii;
 const mk=(kind,lon,lat,far,near,prio,names)=>{const p=C.Cartesian3.fromDegrees(lon,lat,0);const x=p.x*inv.x,y=p.y*inv.y,z=p.z*inv.z,l=Math.hypot(x,y,z);
  return {kind,lon,lat,far,near,prio,names,pos:p,n:[x/l,y/l,z/l],label:null,dot:null,used:0};};
 items=[];
 for(const [kind,lon,lat,minLabel,iso,names] of data.countries){const it=mk(kind,lon,lat,farFor(minLabel-.6),3.5e5,minLabel*.6,names);it.iso=iso||null;items.push(it);}
 for(const [kind,lon,lat,minZoom,rank,names,,world] of data.places){
  const cap=kind==='capital';
  items.push(mk(kind,lon,lat,farFor(Math.min(minZoom,cap?4.2:minZoom)-.3),0,(cap?2.2:3.2)+rank*.55-(world?.8:0),names));
 }
 labels=viewer.scene.primitives.add(new C.LabelCollection({scene:viewer.scene}));
 dots=viewer.scene.primitives.add(new C.PointPrimitiveCollection());
}
function textWidth(t,px){let w=0;for(const ch of t)w+=/[\u1100-\u11ff\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(ch)?1:.58;return w*px;}
function ensure(it){
 if(it.label)return;
 const s=style(it);
 it.label=labels.add({position:it.pos,text:nameOf(it),font:s.font,fillColor:C.Color.fromCssColorString(s.fill),outlineColor:C.Color.BLACK.withAlpha(.78),
  outlineWidth:3,style:C.LabelStyle.FILL_AND_OUTLINE,verticalOrigin:s.offset?C.VerticalOrigin.BOTTOM:C.VerticalOrigin.CENTER,
  pixelOffset:new C.Cartesian2(0,s.offset?-5:0),disableDepthTestDistance:Number.POSITIVE_INFINITY,show:false});
 if(it.kind!=='country')it.dot=dots.add({position:it.pos,pixelSize:it.kind==='capital'?6:4,color:C.Color.fromCssColorString(it.kind==='capital'?'#ffd36b':'#ffffff'),
  outlineColor:C.Color.BLACK.withAlpha(.8),outlineWidth:1.5,disableDepthTestDistance:Number.POSITIVE_INFINITY,show:false});
 cached.push(it);
 if(cached.length>CACHE){cached.sort((a,b)=>a.used-b.used);for(const old of cached.splice(0,cached.length-CACHE)){if(shown.has(old))continue;labels.remove(old.label);if(old.dot)dots.remove(old.dot);old.label=old.dot=null;}}
}
function hideAll(){for(const it of shown){if(it.label)it.label.show=false;if(it.dot)it.dot.show=false;}shown.clear();}
const scratch={v:null};
function update(force){
 if(!viewer||!want||!items.length)return;
 const sc=viewer.scene,cam=sc.camera,p=cam.positionWC,d=cam.directionWC;
 const key=[p.x,p.y,p.z,d.x,d.y,d.z,sc.canvas.clientWidth,sc.canvas.clientHeight].map(v=>Math.round(v*10)/10).join(',');
 if(!force&&key===lastKey)return;
 const now=performance.now();
 if(!force&&now-lastRun<THROTTLE){if(!pending){pending=true;setTimeout(()=>{pending=false;update(true);sc.requestRender();},THROTTLE);}return;}
 lastKey=key;lastRun=now;
 const inv=sc.globe.ellipsoid.oneOverRadii,cx=p.x*inv.x,cy=p.y*inv.y,cz=p.z*inv.z,r=Math.hypot(cx,cy,cz);
 const thr0=Math.min(1,r-1e-7),thr=Math.min(1,thr0+MARGIN*(1-thr0)),h=cam.positionCartographic.height;
 const W=sc.canvas.clientWidth,H=sc.canvas.clientHeight,cand=[];
 if(!scratch.v)scratch.v=new C.Cartesian2();
 for(const it of items){
  if(h>it.far||h<it.near)continue;
  if(cx*it.n[0]+cy*it.n[1]+cz*it.n[2]<=thr)continue;
  const w=C.SceneTransforms.worldToWindowCoordinates(sc,it.pos,scratch.v);
  if(!w||w.x<-40||w.y<-20||w.x>W+40||w.y>H+20)continue;
  cand.push({it,x:w.x,y:w.y,score:it.prio-(shown.has(it)?KEEP_BONUS:0)});
 }
 cand.sort((a,b)=>a.score-b.score);
 const boxes=[],next=new Set();
 // Natural-feature and undersea names drawn by EarthNatural are obstacles: place names go around them.
 const t=viewer.clock.currentTime;
 for(const en of window.EarthNatural?.labelEntities?.()||[]){
  const L=en.label;if(!en.show||!L||L.show?.getValue(t)===false)continue;
  const pos=en.position?.getValue(t);if(!pos)continue;
  const dd=L.distanceDisplayCondition?.getValue(t);if(dd){const dist=C.Cartesian3.distance(pos,p);if(dist<dd.near||dist>dd.far)continue;}
  const w=C.SceneTransforms.worldToWindowCoordinates(sc,pos,scratch.v);if(!w||w.x<-80||w.y<-30||w.x>W+80||w.y>H+30)continue;
  const px=+(String(L.font?.getValue(t)||'13px').match(/(\d+)px/)||[0,13])[1]*(L.scale?.getValue(t)??1),bw=textWidth(String(L.text?.getValue(t)||''),px)+8,bh=px*1.25+4;
  boxes.push([w.x-bw/2,w.y-bh/2,w.x+bw/2,w.y+bh/2]);
 }
 for(const c of cand){
  if(next.size>=MAX_SHOWN)break;
  const it=c.it,s=style(it),px=+s.font.match(/(\d+)px/)[1],t=nameOf(it),bw=textWidth(t,px)+10,bh=px*1.25+6;
  const x0=c.x-bw/2,y0=s.offset?c.y-bh-6:c.y-bh/2;
  if(x0<0||x0+bw>W||y0<0||y0+bh>H)continue;
  let hit=false;for(const b of boxes)if(x0<b[2]&&b[0]<x0+bw&&y0<b[3]&&b[1]<y0+bh+(s.offset?8:0)){hit=true;break;}
  if(hit)continue;
  boxes.push([x0,y0,x0+bw,y0+bh+(s.offset?8:0)]);next.add(it);
 }
 for(const it of shown)if(!next.has(it)){if(it.label)it.label.show=false;if(it.dot)it.dot.show=false;}
 for(const it of next){ensure(it);it.used=now;it.label.show=true;if(it.dot)it.dot.show=true;}
 shown=next;
}
async function sync(c,v,on,code){
 C=c;want=!!on;if(code)lang=code;
 if(v!==viewer){if(off)off();off=null;viewer=v;items=[];shown=new Set();cached=[];labels=dots=null;}
 if(!want){hideAll();viewer?.scene.requestRender();return ready;}
 try{await load();window.EarthStatus?.clear('places-status');}catch(e){ready=false;loading=null;window.EarthStatus?.fail('places-status','Place names','Natural Earth file (places.json)',e,'showing 21 built-in names');return false;}
 if(!want||viewer!==v)return ready;
 if(!items.length){build();off=viewer.scene.postRender.addEventListener(()=>update(false));}
 for(const it of cached)if(it.label)it.label.text=nameOf(it);
 ready=true;lastKey='';update(true);viewer.scene.requestRender();return true;
}
window.EarthPlaces={sync,ready:()=>ready,source:()=>data?.source||null,shown:()=>[...shown].map(it=>({kind:it.kind,name:nameOf(it),lon:it.lon,lat:it.lat}))};
})();
