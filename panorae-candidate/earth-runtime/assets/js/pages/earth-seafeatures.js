/* Named seafloor features (EARTH-PRO-001 P4.2), key seafeatures. IHO-IOC GEBCO Gazetteer of Undersea Feature Names
   (IHO DCDB / NOAA NCEI; citation: "IHO-IOC GEBCO Gazetteer of Undersea Feature Names, www.gebco.net"), bundled
   snapshot: 5,477 features (points, lines, polygons) with name, generic type and GEBCO feature id.
   Drawing: outlines/lines by feature class, points as dots; labels show from a camera height that grows with the
   feature's real extent, are hidden when their anchor is behind the globe limb, and are placed largest-first with no
   screen overlap. Positions are as published; nothing is moved to make room. Click: containing polygon or nearest
   line/point within 60 km. */
(function(){
'use strict';
const SRC='assets/data/earth/seafeatures.json';
const CLS=[[/Trench|Trough|Deep|Hole|Fracture Zone|Escarpment/,'#ff7a6b','trench/fracture'],[/Ridge|Rise|Spur|Plateau|Bank|Shelf|Terrace|Reef|Sill|Saddle/,'#ffb347','ridge/rise'],
 [/Basin|Abyssal Plain|Plain|Fan|Apron|Gap|Passage/,'#6fb7ff','basin/plain'],[/Seamount|Guyot|Knoll|Hill|Pinnacle|Peak|Mound|Volcano|Caldera/,'#ffe066','seamount/hill'],[/Canyon|Valley|Seachannel|Channel|Moat|Gully/,'#9bf0c6','canyon/channel']];
let data=null,ctx=null,grp=null,labels=null,placed=0,busy=false,lastKey='';
const isOn=()=>!!window.EarthLayerControl?.isOn('seafeatures');
const cls=t=>{for(const c of CLS)if(c[0].test(t))return c;return [null,'#cfd6df','other'];};
const load=()=>data?Promise.resolve(data):fetch(SRC).then(r=>{if(!r.ok)throw Error('seafeatures.json '+r.status);return r.json();}).then(j=>data=j);
const title=f=>{const t=data.types[f[1]];return (f[2]?f[2]+' ':'')+t;};
// camera height (m) below which a label may show: grows with the feature's extent
const showBelow=f=>Math.min(2.2e7,Math.max(f[0]===0?3e6:3.5e6,f[4]*9000));
// placement priority (display only): the classes Phase 4 names first (trenches, basins, ridges), then by real extent
const W={'trench/fracture':2,'basin/plain':1.6,'ridge/rise':1.3};const prio=f=>(f[4]+50)*(W[cls(data.types[f[1]])[2]]||1)*(/Trench|Abyssal Plain|Basin|Ridge$/.test(data.types[f[1]])?1.5:1);
function build(C,viewer){
 grp=new C.PrimitiveCollection();const inst=[],pts=new C.PointPrimitiveCollection();
 for(const f of data.f){const col=C.Color.fromCssColorString(cls(data.types[f[1]])[1]);
  if(f[0]===0)pts.add({position:C.Cartesian3.fromDegrees(f[5],f[6],2500),pixelSize:5,color:col,outlineColor:C.Color.BLACK,outlineWidth:1,distanceDisplayCondition:new C.DistanceDisplayCondition(0,showBelow(f)*1.6)});
  else for(const part of f[7]){if(part.length<2)continue;const ring=f[0]===2&&(part[0][0]!==part[part.length-1][0]||part[0][1]!==part[part.length-1][1])?part.concat([part[0]]):part;
   inst.push(new C.GeometryInstance({geometry:new C.PolylineGeometry({positions:C.Cartesian3.fromDegreesArrayHeights(ring.flatMap(c=>[c[0],c[1],2500])),width:f[0]===1?2.2:1.4,arcType:C.ArcType.GEODESIC,vertexFormat:C.PolylineColorAppearance.VERTEX_FORMAT}),attributes:{color:C.ColorGeometryInstanceAttribute.fromColor(col.withAlpha(f[0]===1?.95:.8)),distanceDisplayCondition:new C.DistanceDisplayConditionGeometryInstanceAttribute(0,showBelow(f)*1.6)}}));}}
 grp.add(new C.Primitive({geometryInstances:inst,appearance:new C.PolylineColorAppearance({translucent:true}),asynchronous:false}));grp.add(pts);
 labels=new C.LabelCollection();
 for(const f of data.f)labels.add({position:C.Cartesian3.fromDegrees(f[5],f[6],3000),text:title(f),font:'12px sans-serif',fillColor:C.Color.fromCssColorString(cls(data.types[f[1]])[1]),outlineColor:C.Color.BLACK,outlineWidth:3,style:C.LabelStyle.FILL_AND_OUTLINE,verticalOrigin:C.VerticalOrigin.CENTER,horizontalOrigin:C.HorizontalOrigin.CENTER,disableDepthTestDistance:Number.POSITIVE_INFINITY,show:false,id:{seafeature:f[3]}});
 grp.add(labels);viewer.scene.primitives.add(grp);viewer.scene.postRender.addEventListener(declutter);
}
// Hide labels behind the limb, then place the largest features first with no overlapping boxes.
function declutter(){
 if(!grp||!labels||!ctx)return;const {C,viewer}=ctx,cam=viewer.camera,h=cam.positionCartographic.height;
 const key=C.Matrix4.toArray(cam.viewMatrix).map(v=>v.toFixed(3)).join(',')+viewer.canvas.clientWidth;if(key===lastKey)return;lastKey=key;
 const occ=new C.EllipsoidalOccluder(C.Ellipsoid.WGS84,cam.positionWC),boxes=[],W=viewer.canvas.clientWidth,H=viewer.canvas.clientHeight;
 const order=data.order||(data.order=data.f.map((f,i)=>i).sort((a,b)=>prio(data.f[b])-prio(data.f[a])));let n=0;
 for(const i of order){const f=data.f[i],l=labels.get(i);let show=false;
  if(h<showBelow(f)&&occ.isPointVisible(l.position)){const s=C.SceneTransforms.worldToWindowCoordinates(viewer.scene,l.position);
   if(s&&s.x>0&&s.y>0&&s.x<W&&s.y<H){const w=l.text.length*6.6+6,bh=16,b=[s.x-w/2,s.y-bh/2,s.x+w/2,s.y+bh/2];
    if(!boxes.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1])){boxes.push(b);show=true;n++;}}}
  if(l.show!==show)l.show=show;}
 placed=n;
}
function inRing(x,y,r){let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [xi,yi]=r[i],[xj,yj]=r[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;}
const D=Math.PI/180,km=(a,b,c,d)=>{const h=Math.sin((c-a)*D/2)**2+Math.cos(a*D)*Math.cos(c*D)*Math.sin((d-b)*D/2)**2;return 12742*Math.asin(Math.min(1,Math.sqrt(h)));};
async function at(lat,lon){await load();let best=null,bd=60;const inside=[];
 for(const f of data.f){
  if(f[0]===2){if(f[7].some(r=>inRing(lon,lat,r)))inside.push(f);continue;}
  const P=f[0]===0?[[f[5],f[6]]]:f[7].flat();for(const c of P){const d=km(lat,lon,c[1],c[0]);if(d<bd){bd=d;best=f;}}}
 inside.sort((a,b)=>a[4]-b[4]);   // smallest containing polygon is the most specific
 const fmt=f=>({name:title(f),type:data.types[f[1]],id:f[3],cls:cls(data.types[f[1]])[2]});
 return {within:inside.slice(0,2).map(fmt),near:best?{...fmt(best),km:Math.round(bd)}:null};}
async function sync(C,viewer,on){ctx={C,viewer};const want=isOn();
 if(!want){if(grp){viewer.scene.postRender.removeEventListener(declutter);viewer.scene.primitives.remove(grp);grp=null;labels=null;lastKey='';viewer.scene.requestRender();}window.EarthStatus?.set('seafeatures-status','');return;}
 if(grp||busy)return;busy=true;
 try{await load();if(!isOn()){busy=false;return;}build(C,viewer);viewer.scene.requestRender();
  const c={};for(const f of data.f){const k=cls(data.types[f[1]])[2];c[k]=(c[k]||0)+1;}
  window.EarthStatus?.set('seafeatures-status','Undersea feature names: '+data.f.length.toLocaleString('en')+' named features ('+Object.entries(c).map(([k,v])=>v+' '+k).join(', ')+') · labels appear with zoom in order of feature size, none drawn behind the globe or overlapping · positions as published · IHO-IOC GEBCO Gazetteer of Undersea Feature Names, www.gebco.net (IHO DCDB / NOAA NCEI), snapshot '+data.retrieved);}
 catch(e){window.EarthStatus?.fail('seafeatures-status','Undersea feature names','GEBCO gazetteer (bundled)',e);}
 finally{busy=false;}}
// Independent check of what is on screen: pairwise box overlaps and anchors behind the limb among shown labels.
function audit(){if(!labels||!ctx)return null;const {C,viewer}=ctx,occ=new C.EllipsoidalOccluder(C.Ellipsoid.WGS84,viewer.camera.positionWC),B=[],shown=[];let behind=0;
 for(let i=0;i<labels.length;i++){const l=labels.get(i);if(!l.show)continue;shown.push(l.text);if(!occ.isPointVisible(l.position))behind++;
  const s=C.SceneTransforms.worldToWindowCoordinates(viewer.scene,l.position);if(!s)continue;const w=l.text.length*6.6+6;B.push([s.x-w/2,s.y-8,s.x+w/2,s.y+8]);}
 let overlaps=0;for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i],b=B[j];if(a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1])overlaps++;}
 return {shown,overlaps,behind};}
window.EarthSeaFeatures={sync,at,audit,placed:()=>placed,shown:()=>!!grp,labelsShown:()=>labels?Array.from({length:labels.length},(_,i)=>labels.get(i)).filter(l=>l.show).map(l=>l.text):[]};
})();
