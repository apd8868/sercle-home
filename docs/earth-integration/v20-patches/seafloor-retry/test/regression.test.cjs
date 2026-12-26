// Regression for the seafloor retry patch against Panorae V20 earth-platform-cesium.js (integration-v20/gebco-retry):
// the NASA bathymetry and GEBCO providers of the Seafloor layer are wrapped by EarthSurface.reliable, and fall back to the
// plain provider when reliable is not defined. Plain Node, no packages, no network. Cesium is mocked.
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const src=f=>fs.readFileSync(path.join(__dirname,'..','src',f),'utf8');
const BASE=src('v20-earth-platform-cesium.js'),PATCHED=src('earth-platform-cesium.js'),PATCH=src('gebco-retry-v20.patch');
const V20_SHA256='5932947d8f24e8adc47ca603c21369a9a9322eecac88c894e4235b70ac3dbf3d';
const results=[];
function check(name,cond,detail){const ok=!!cond;results.push({name,ok});console.log((ok?'PASS ':'FAIL ')+name+(ok||!detail?'':'  -- '+detail));}
// 1. base file is the V20 file as served
check('base is the recorded V20 file',crypto.createHash('sha256').update(BASE).digest('hex')===V20_SHA256);
// 2. the unified patch applied to the base gives exactly the patched file
function apply(base,patch){const B=base.split('\n'),out=[];let i=0;const L=patch.split('\n');
 for(let k=0;k<L.length;k++){const m=/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(L[k]);if(!m)continue;const start=+m[1]-1;
  while(i<start)out.push(B[i++]);
  for(k++;k<L.length&&!L[k].startsWith('@@');k++){const l=L[k];if(l.startsWith('\\'))continue;
   if(l.startsWith(' ')){if(B[i]!==l.slice(1))throw Error('context mismatch at '+(i+1));out.push(B[i++]);}
   else if(l.startsWith('-')){if(B[i]!==l.slice(1))throw Error('removal mismatch at '+(i+1));i++;}
   else if(l.startsWith('+'))out.push(l.slice(1));}
  k--;}
 while(i<B.length)out.push(B[i++]);return out.join('\n');}
let applied=null;try{applied=apply(BASE,PATCH);}catch(e){console.log(e.message);}
check('patch applies cleanly to V20',applied!==null);
check('patch result equals the patched file',applied===PATCHED);
// 3. the patched file still parses
let parses=true;try{new vm.Script(PATCHED);}catch(e){parses=false;console.log(e.message);}
check('patched file parses',parses);
// 4. only syncSeafloor changes
const removed=PATCH.split('\n').filter(l=>l.startsWith('-')&&!l.startsWith('---')),added=PATCH.split('\n').filter(l=>l.startsWith('+')&&!l.startsWith('+++'));
check('2 lines changed, 5 added in total',removed.length===2&&added.length===5,removed.length+'/'+added.length);
check('changed lines are the two sea-floor providers',removed.every(l=>/seaLayer=|gebcoLayer=/.test(l)));
// 5. behaviour of syncSeafloor with mocks
function extract(code,name){const i=code.indexOf('function '+name+'(){');let j=code.indexOf('{',i),d=0;for(;j<code.length;j++){if(code[j]==='{')d++;else if(code[j]==='}'&&--d===0)break;}return code.slice(i,j+1);}
function run(code,{reliable,seafloorOn=true,kind='open'}){
 const fn=extract(code,'syncSeafloor');const added=[],wrapped=[];
 class P{constructor(o){this.opts=o;this.url=o.url;}}
 const C={UrlTemplateImageryProvider:P,WebMapServiceImageryProvider:P,WebMercatorTilingScheme:class{},Credit:class{constructor(t){this.t=t;}},ImageryLayer:class{constructor(p,o){this.provider=p;this.opts=o;}}};
 let seafloor=!seafloorOn;
 const S={seafloor:()=>seafloor,setSeafloor(v){seafloor=v;},openTerrain:()=>'terrain'};
 if(reliable)S.reliable=(c,p)=>{wrapped.push(p.url);p.wrapped=true;return p;};
 const viewer={scene:{terrainProvider:null,verticalExaggeration:1,requestRender(){}},imageryLayers:{addImageryProvider:p=>{added.push(p);return {provider:p};},add:l=>added.push(l.provider),remove(){}}};
 const ctx={C,viewer,surface:{kind},on:n=>n==='seafloor'?seafloorOn:false,seaLayer:null,gebcoLayer:null,window:{EarthSurface:S},Object,Math};
 vm.createContext(ctx);vm.runInContext('var seaLayer=null,gebcoLayer=null,weatherLayer=null,cloudLayer=null,clarityInput=null;function fadeSeafloor(){}function altitude(){return 1e6;}'+fn+';syncSeafloor();',ctx);
 return {added,wrapped,ctx};}
const w=run(PATCHED,{reliable:true});
check('seafloor on: both providers added',w.added.length===2);
check('seafloor on: NASA bathymetry wrapped by reliable',w.wrapped.some(u=>/gibs\.earthdata\.nasa\.gov.*Bathymetry/.test(u)));
check('seafloor on: GEBCO WMS wrapped by reliable',w.wrapped.some(u=>/wms\.gebco\.net/.test(u)));
check('added providers are the wrapped ones',w.added.every(p=>p.wrapped===true));
const n=run(PATCHED,{reliable:false});
check('without EarthSurface.reliable: same two providers added, unwrapped, no error',n.added.length===2&&n.added.every(p=>!p.wrapped));
const b=run(BASE,{reliable:true});
check('V20 base never calls reliable (control)',b.added.length===2&&b.wrapped.length===0);
const off=run(PATCHED,{reliable:true,seafloorOn:false});
check('seafloor off: nothing added',off.added.length===0);
const s=run(PATCHED,{reliable:true,kind:'ion'});
check('non-open surface: nothing added',s.added.length===0);
const failed=results.filter(r=>!r.ok).map(r=>r.name);
fs.writeFileSync(path.join(__dirname,'results.json'),JSON.stringify({pass:failed.length===0,count:results.length,failed},null,1));
console.log(results.length+' checks, '+failed.length+' failed');process.exit(failed.length?1:0);
