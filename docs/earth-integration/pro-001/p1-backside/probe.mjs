// EARTH-PRO-001 P1.1 backside-label probe (headless Chromium = simulation, not a real device).
// node probe.mjs <out-dir> [candidate-pages-folder]
// For fixed camera views, count label entities that are drawn (entity.show && label.show && in the distance band)
// while their anchor is behind the globe limb. Production (no folder) vs candidate (folder routed in place).
import {chromium} from 'file:///C:/GitHub/earth-timeline-globe/node_modules/playwright/index.mjs';
import fs from 'fs';
const [,,OUT,CAND]=process.argv;fs.mkdirSync(OUT,{recursive:true});
const b=await chromium.launch({headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:1600,height:900}});
await ctx.addInitScript(()=>{try{localStorage.setItem('panorae-ui-language','zh');}catch(_){}
 let C;Object.defineProperty(window,'Cesium',{configurable:true,get(){return C},set(v){C=v;try{
  const R=v.Scene.prototype.render;v.Scene.prototype.render=function(...a){window.__probeScene=this;return R.apply(this,a)};
  const A=v.EntityCollection.prototype.add;v.EntityCollection.prototype.add=function(...a){(window.__probeEnts||=new Set()).add(this);return A.apply(this,a)};
 }catch(e){window.__probeErr=String(e)}}});});
if(CAND)await ctx.route(/\/earth-runtime\/assets\/js\/pages\/(earth-[a-z0-9-]+\.js)(\?.*)?$/,r=>{const m=r.request().url().match(/pages\/(earth-[a-z0-9-]+\.js)/);const f=CAND+'/'+m[1];return fs.existsSync(f)?r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(f)}):r.continue();});
await ctx.route(/^https?:\/\/(?!panorae\.sercle\.com)[^/]*sercle\.com\//,r=>r.request().resourceType()==='document'?r.abort():r.continue());
const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(String(e.message).slice(0,200)));
await p.goto('https://panorae.sercle.com/',{waitUntil:'domcontentloaded',timeout:90000});
let f=null;for(let i=0;i<60&&!f;i++){await p.waitForTimeout(1000);for(const fr of p.frames()){if(await fr.evaluate(()=>!!window.__probeScene&&!!window.__probeEnts).catch(()=>false)){f=fr;break;}}}
if(!f){console.log('no viewer; frames',p.frames().map(x=>x.url()));await b.close();process.exit(2);}
await p.waitForTimeout(4000);
const turned=await f.evaluate((LAYERS)=>{const out=[];for(const k of LAYERS){const i=document.querySelector(`[data-layer="${k}"]`);if(i&&!i.checked){i.click();out.push(k)}else out.push(k+(i?':already':':missing'))}return out},(process.env.LAYERS||'labels,earthquakes,volcanoes').split(','));
console.log('layers',turned);await p.waitForTimeout(8000);
const VIEWS=[['full-earth-18E18N',18,18,11.5e6,-90,0],['antimeridian-180E0N',180,0,9e6,-90,0],['north-pole',0,90,8e6,-90,0],['south-pole',0,-90,8e6,-90,0],
 ['tilted-asia-35deg',110,20,4e6,-35,0],['near-ground-alps-20deg',8,45.5,1.2e5,-20,0],['limb-edge-europe',10,30,1.6e7,-90,0],['rotated-heading-120',-60,-10,1.2e7,-90,120]];
const res=[];
for(const [name,lon,lat,h,pitch,head] of VIEWS){
 await f.evaluate(([lon,lat,h,pitch,head])=>{const C=window.Cesium,s=window.__probeScene;s.camera.setView({destination:C.Cartesian3.fromDegrees(lon,lat,h),orientation:{heading:C.Math.toRadians(head),pitch:C.Math.toRadians(pitch),roll:0}});s.requestRender();},[lon,lat,h,pitch,head]);
 await p.waitForTimeout(2500);
 const r=await f.evaluate(()=>{const C=window.Cesium,s=window.__probeScene,t=C.JulianDate.now(),e=s.globe.ellipsoid,cam=s.camera.positionWC,inv=e.oneOverRadii;
  const cx=cam.x*inv.x,cy=cam.y*inv.y,cz=cam.z*inv.z,thr=Math.min(1,Math.hypot(cx,cy,cz)-1e-7);
  const camH=s.camera.positionCartographic.height;let drawnBack=0,drawnFront=0,total=0;const samples=[];
  for(const ec of window.__probeEnts)for(const en of ec.values){if(!en.label)continue;total++;if(!en.isShowing)continue;const ls=en.label.show?en.label.show.getValue(t):true;if(ls===false)continue;
   const pos=en.position?.getValue(t);if(!pos)continue;const dd=en.label.distanceDisplayCondition?.getValue(t);const dist=C.Cartesian3.distance(pos,cam);if(dd&&(dist<dd.near||dist>dd.far))continue;
   const n=C.Cartesian3.normalize(new C.Cartesian3(pos.x*inv.x,pos.y*inv.y,pos.z*inv.z),new C.Cartesian3());
   const back=cx*n.x+cy*n.y+cz*n.z<=thr;const w=C.SceneTransforms.worldToWindowCoordinates(s,pos);const on=w&&w.x>=0&&w.y>=0&&w.x<=s.canvas.clientWidth&&w.y<=s.canvas.clientHeight;
   if(!on)continue;if(back){drawnBack++;if(samples.length<6)samples.push(en.label.text?.getValue(t));}else drawnFront++;}
  return {camH:Math.round(camH),total,drawnFront,drawnBack,samples};});
 const shot=`${OUT}/${name}.jpg`;await p.screenshot({path:shot,type:'jpeg',quality:70});
 res.push({name,...r,shot});console.log(name,JSON.stringify(r));
}
fs.writeFileSync(`${OUT}/probe.json`,JSON.stringify({when:new Date().toISOString(),kind:'headless simulation',candidate:!!CAND,errors,res},null,1));
await b.close();
