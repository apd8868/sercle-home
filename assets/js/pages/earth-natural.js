/* Natural-feature names on the globe: oceans and seas, lakes, major rivers (with their courses),
   mountain ranges, peaks, deserts, plateaus, canyons and valleys. Data: Natural Earth (public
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
 peak:{color:'#ffe6b8',font:'500 12px Arial',scale:.82}};
// Camera distance (m) within which a name shows: oceans from far away, minor features only close in.
function range(cls,rank){
 if(cls==='ocean')return [2.5e6,4.5e7];
 if(rank<=1)return [0,1.2e7];
 if(rank<=3)return [1.5e5,5e6];
 return [0,1.8e6];
}
const lineRange=rank=>rank<=2?1.2e7:rank<=4?5e6:2.2e6;
let data=null,loading=null,labels=[],lines=[],lang='',built=null,want=false;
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
function clear(){for(const {entity} of labels)built?.entities.remove(entity);for(const e of lines)built?.entities.remove(e);labels=[];lines=[];lang='';built=null;}
function nameFor(l,code){const i=Math.max(0,langIndex(code));const n=l[4][i]||l[4][0];return l[0]==='peak'?'▲ '+n:n;}
function build(C,viewer){
 for(const [rank,coords] of data.rivers){
  lines.push(viewer.entities.add({polyline:{positions:C.Cartesian3.fromDegreesArray(coords.flat()),width:rank<=2?2:1.4,clampToGround:true,
   material:C.Color.fromCssColorString('#5fb2ff').withAlpha(rank<=2?.7:.5),distanceDisplayCondition:new C.DistanceDisplayCondition(0,lineRange(rank))}}));
 }
 for(const l of data.labels){
  const [cls,lon,lat,rank]=l,s=STYLE[cls]||STYLE.land;
  const entity=viewer.entities.add({position:C.Cartesian3.fromDegrees(lon,lat,0),label:{text:'',font:s.font,scale:s.scale,
   fillColor:C.Color.fromCssColorString(s.color).withAlpha(.92),outlineColor:C.Color.BLACK.withAlpha(.72),outlineWidth:3,style:C.LabelStyle.FILL_AND_OUTLINE,
   heightReference:C.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:3e6,distanceDisplayCondition:new C.DistanceDisplayCondition(...range(cls,rank))}});
  labels.push({entity,l});
 }
}
async function sync(C,viewer,on,code){
 want=!!on;
 if(!on){for(const {entity} of labels)entity.show=false;for(const e of lines)e.show=false;viewer.scene.requestRender();return;}
 try{await load();}catch(_){return;}
 // Switched off (or to another viewer) while the data loaded: do nothing now.
 if(!want)return;
 if(built&&built!==viewer)clear();
 if(!labels.length){build(C,viewer);built=viewer;}
 if(code!==lang){lang=code;for(const {entity,l} of labels)entity.label.text=nameFor(l,code);}
 for(const {entity} of labels)entity.show=true;for(const e of lines)e.show=true;
 viewer.scene.requestRender();
}
window.EarthNatural={sync,destroy:clear,source:()=>data?.source||''};
})();
