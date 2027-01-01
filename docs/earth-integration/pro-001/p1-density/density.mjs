// EARTH-PRO-001 P1.2 label density / overlap / flicker probe (headless simulation).
// CAND=<panorae-candidate> node density.mjs <out-dir>
import {open} from '../tools/cand-context.mjs';import fs from 'fs';
const OUT=process.argv[2]||'out';fs.mkdirSync(OUT,{recursive:true});
const {b,ctx,p,errors}=await open();
await ctx.addInitScript(()=>{let C;Object.defineProperty(window,'Cesium',{configurable:true,get(){return C},set(v){C=v;try{
 const R=v.Scene.prototype.render;v.Scene.prototype.render=function(...a){window.__probeScene=this;return R.apply(this,a)};
 const A=v.EntityCollection.prototype.add;v.EntityCollection.prototype.add=function(...a){(window.__probeEnts||=new Set()).add(this);return A.apply(this,a)};
 const LA=v.LabelCollection.prototype.add;v.LabelCollection.prototype.add=function(...a){(window.__probeLC||=new Set()).add(this);return LA.apply(this,a)};}catch(e){}}});});
await p.goto('https://panorae.sercle.com/',{waitUntil:'domcontentloaded',timeout:90000});
let f=null;for(let i=0;i<60&&!f;i++){await p.waitForTimeout(1000);for(const fr of p.frames())if(await fr.evaluate(()=>!!window.__probeScene&&!!window.__probeEnts).catch(()=>false)){f=fr;break;}}
await p.waitForTimeout(3000);
await f.evaluate(()=>{const i=document.querySelector('[data-layer="labels"]');if(i&&!i.checked)i.click();});await p.waitForTimeout(8000);
const measure=()=>f.evaluate(()=>{const C=window.Cesium,s=window.__probeScene,t=C.JulianDate.now(),cam=s.camera.positionWC,e=s.globe.ellipsoid,inv=e.oneOverRadii;
 const cx=cam.x*inv.x,cy=cam.y*inv.y,cz=cam.z*inv.z,thr=Math.min(1,Math.hypot(cx,cy,cz)-1e-7);const boxes=[];
 for(const ec of window.__probeEnts)for(const en of ec.values){if(!en.label||!en.isShowing)continue;const L=en.label;if(L.show&&L.show.getValue(t)===false)continue;
  const pos=en.position?.getValue(t);if(!pos)continue;const dd=L.distanceDisplayCondition?.getValue(t),dist=C.Cartesian3.distance(pos,cam);if(dd&&(dist<dd.near||dist>dd.far))continue;
  const n=C.Cartesian3.normalize(new C.Cartesian3(pos.x*inv.x,pos.y*inv.y,pos.z*inv.z),new C.Cartesian3());if(cx*n.x+cy*n.y+cz*n.z<=thr)continue;
  const w=C.SceneTransforms.worldToWindowCoordinates(s,pos);if(!w||w.x<0||w.y<0||w.x>s.canvas.clientWidth||w.y>s.canvas.clientHeight)continue;
  const text=String(L.text?.getValue(t)||'');const font=String(L.font?.getValue(t)||'13px');const px=+(font.match(/(\d+)px/)||[0,13])[1];const sc=L.scale?.getValue(t)??1;
  let wd=0;for(const ch of text)wd+=/[\u3000-\u9fff\uac00-\ud7af]/.test(ch)?1:.58;wd=wd*px*sc+6;const ht=px*sc*1.2+4;
  boxes.push({text,x:w.x-wd/2,y:w.y-ht/2,w:wd,h:ht,id:en.id});}
 let backLC=0;for(const lc of window.__probeLC||[]){if(lc.isDestroyed()||!lc.show)continue;for(let i=0;i<lc.length;i++){const L=lc.get(i);if(!L.show||(L.id&&L.id.constructor&&L.id.constructor.name==="Entity")||L.id instanceof C.Entity)continue;const pos=L.position;
  const dd=L.distanceDisplayCondition,dist=C.Cartesian3.distance(pos,cam);if(dd&&(dist<dd.near||dist>dd.far))continue;
  const n=C.Cartesian3.normalize(new C.Cartesian3(pos.x*inv.x,pos.y*inv.y,pos.z*inv.z),new C.Cartesian3());if(cx*n.x+cy*n.y+cz*n.z<=thr){backLC++;continue;}
  const w=C.SceneTransforms.worldToWindowCoordinates(s,pos);if(!w||w.x<0||w.y<0||w.x>s.canvas.clientWidth||w.y>s.canvas.clientHeight)continue;
  const text=String(L.text||''),px=+((L.font||'').match(/(\d+)px/)||[0,13])[1],sc=L.scale??1;let wd=0;for(const ch of text)wd+=/[\u3000-\u9fff\uac00-\ud7af]/.test(ch)?1:.58;wd=wd*px*sc+6;const ht=px*sc*1.2+4;
  const oy=(L.pixelOffset?.y||0)-(L.verticalOrigin===1?ht/2:0);boxes.push({text,x:w.x-wd/2,y:w.y-ht/2+oy,w:wd,h:ht,id:'lc'+i+text});}}
 let pairs=0;const sample=[];for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],c=boxes[j];if(a.x<c.x+c.w&&c.x<a.x+a.w&&a.y<c.y+c.h&&c.y<a.y+a.h){pairs++;if(sample.length<6)sample.push(a.text+'×'+c.text);}}
 return {drawn:boxes.length,backLC,overlapPairs:pairs,sample,ids:boxes.map(b=>b.id)};});
const setView=(lon,lat,h)=>f.evaluate(([lon,lat,h])=>{const C=window.Cesium,s=window.__probeScene;s.camera.setView({destination:C.Cartesian3.fromDegrees(lon,lat,h),orientation:{heading:0,pitch:-Math.PI/2,roll:0}});s.requestRender();},[lon,lat,h]);
const VIEWS=[['asia-20000km',110,30,2e7],['asia-11500km',110,30,1.15e7],['asia-6000km',110,30,6e6],['asia-3000km',115,32,3e6],['europe-1500km',10,48,1.5e6],['europe-600km',10,48,6e5],['japan-300km',138,36,3e5],['alps-120km',8,46,1.2e5]];
const res={views:[],flicker:[]};
for(const [n,lon,lat,h] of VIEWS){await setView(lon,lat,h);await p.waitForTimeout(2500);const r=await measure();delete r.ids;res.views.push({n,...r});console.log(n,JSON.stringify(r));await p.screenshot({path:`${OUT}/${n}.jpg`,type:'jpeg',quality:65});}
// flicker: 24 small steps of 0.25 deg east at 6000 km and 1500 km; count labels whose visibility reverses within 3 steps
for(const [n,lat,h] of [['pan-6000km',30,6e6],['pan-1500km',48,1.5e6]]){const seq=[];for(let k=0;k<24;k++){await setView(100+k*.25,lat,h);await p.waitForTimeout(350);seq.push(new Set((await measure()).ids));}
 let rev=0;const all=new Set(seq.flatMap(s=>[...s]));for(const id of all){const v=seq.map(s=>s.has(id));for(let k=1;k<v.length-1;k++){if(v[k]!==v[k-1]){for(let m=k+1;m<Math.min(v.length,k+4);m++)if(v[m]===v[k-1]){rev++;break;}}}}
 res.flicker.push({n,labels:all.size,reversals:rev});console.log(n,'labels',all.size,'reversals',rev);}
fs.writeFileSync(`${OUT}/density.json`,JSON.stringify({when:new Date().toISOString(),kind:'headless simulation',cand:!!process.env.CAND,errors,...res},null,1));await b.close();
