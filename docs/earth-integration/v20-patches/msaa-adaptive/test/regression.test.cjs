// Regression for the adaptive anti-aliasing patch against Panorae V20 earth-platform-cesium.js (integration-v20/msaa-adaptive):
// on a software WebGL renderer the scene uses 1 MSAA sample; hardware renderers and any failure keep the default.
// Plain Node, no packages, no network. WebGL is mocked.
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const src=f=>fs.readFileSync(path.join(__dirname,'..','src',f),'utf8');
const BASE=src('v20-earth-platform-cesium.js'),PATCHED=src('earth-platform-cesium.js'),PATCH=src('msaa-adaptive-v20.patch');
const V20_SHA256='5932947d8f24e8adc47ca603c21369a9a9322eecac88c894e4235b70ac3dbf3d';
const results=[];
function check(name,cond,detail){const ok=!!cond;results.push({name,ok});console.log((ok?'PASS ':'FAIL ')+name+(ok||!detail?'':'  -- '+detail));}
check('base is the recorded V20 file',crypto.createHash('sha256').update(BASE).digest('hex')===V20_SHA256);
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
const removed=PATCH.split('\n').filter(l=>l.startsWith('-')&&!l.startsWith('---')),added=PATCH.split('\n').filter(l=>l.startsWith('+')&&!l.startsWith('+++'));
check('nothing removed, 12 lines added',removed.length===0&&added.length===12,removed.length+'/'+added.length);
check('adaptAntialiasing is called right after configureBaseEarthScene',/configureBaseEarthScene\(C,viewer\);\r?\n adaptAntialiasing\(viewer\);/.test(PATCHED));
check('V20 base has no adaptAntialiasing (control)',!/adaptAntialiasing/.test(BASE));
// behaviour: extract the constant and the function, run with mocked WebGL
const i=PATCHED.indexOf('const SOFTWARE_GL='),j=PATCHED.indexOf('function configureBaseEarthScene');
const code=PATCHED.slice(i,j);
function run(renderer,{noExt=false,throws=false}={}){
 const scene={msaaSamples:4,context:{_gl:{getExtension:n=>{if(throws)throw Error('lost');return noExt?null:{UNMASKED_RENDERER_WEBGL:0x9246};},getParameter:p=>p===0x9246?renderer:null}}};
 const ctx={String};vm.createContext(ctx);vm.runInContext(code+';adaptAntialiasing(viewer);',Object.assign(ctx,{viewer:{scene}}));return scene.msaaSamples;}
const SW=['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)','ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11)','llvmpipe (LLVM 17.0.6, 256 bits)','softpipe'];
const HW=['ANGLE (NVIDIA, NVIDIA GeForce RTX 5090 (0x00002B85) Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)','Apple GPU','Adreno (TM) 740','Mali-G78','ANGLE (AMD, AMD Radeon RX 7900 XTX Direct3D11 vs_5_0 ps_5_0, D3D11)'];
for(const r of SW)check('software -> 1 sample: '+r.slice(0,40),run(r)===1);
for(const r of HW)check('hardware keeps 4: '+r.slice(0,40),run(r)===4);
check('no debug extension -> keeps 4',run(SW[0],{noExt:true})===4);
check('WebGL throws -> keeps 4, no exception',run(SW[0],{throws:true})===4);
const failed=results.filter(r=>!r.ok).map(r=>r.name);
fs.writeFileSync(path.join(__dirname,'results.json'),JSON.stringify({pass:failed.length===0,count:results.length,failed},null,1));
console.log(results.length+' checks, '+failed.length+' failed');process.exit(failed.length?1:0);
