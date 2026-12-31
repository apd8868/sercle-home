// earth-092: + Terrain Tiles seam label (347549e). earth-091: regression of the actual V23 candidate files (site-a, site-b) and the branch files (branch) after ac40541, d1b2332,
// 3a5158b, 8600928 and the review earth-090 fixes. Was earth-089.
// Reads ./src/site-a/*.js, ./src/site-b/*.js and ./src/candidate-files.json. No network, no packages.
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const T0=Date.now();let TL=T0;const res=[];
const check=(n,ok,info)=>{const now=Date.now(),dt=now-TL;TL=now;res.push({n,ok:!!ok,dt});console.log((ok?'PASS ':'FAIL ')+n+(ok?'':'  -- '+String(info===undefined?'':info).slice(0,300))+' [t='+((now-T0)/1000).toFixed(1)+'s]');};
const SRC=path.join(__dirname,'src');const rd=(s,f)=>fs.readFileSync(path.join(SRC,s,f),'utf8');
const inland=f=>!!f&&f.ref==='shape'&&f.km===0&&(f.cls==='lake'||(f.cls==='sea'&&/^Caspian/.test(f.en||'')));
(async()=>{
 // 0 the files tested are the candidate files
 const man=JSON.parse(fs.readFileSync(path.join(SRC,'candidate-files.json'),'utf8'));
 for(const s of ['site-a','site-b','branch'])for(const f of ['earth-query.js','earth-locale.js','earth-currents.js','earth-surface.js','earth-depthsource.js']){
  const b=fs.readFileSync(path.join(SRC,s,f));const h=crypto.createHash('sha256').update(b).digest('hex').slice(0,16);
  if(s!=='branch')check(s+'/'+f+': same bytes and sha256 as candidate-files.json',man[s+'/'+f]&&man[s+'/'+f].sha256===h&&man[s+'/'+f].bytes===b.length,JSON.stringify([man[s+'/'+f],h,b.length]));
  let ok=true,e='';try{new vm.Script(b.toString('utf8'),{filename:f});}catch(x){ok=false;e=String(x);}check(s+'/'+f+': parses',ok,e);}
 for(const s of ['site-a','site-b','branch']){
  const Q=rd(s,'earth-query.js'),L=rd(s,'earth-locale.js'),C=rd(s,'earth-currents.js'),U=rd(s,'earth-surface.js'),G=rd(s,'earth-depthsource.js');
  const lines=Q.split('\n');const a=lines.findIndex(l=>l.includes('const inShape=')),b=lines.findIndex(l=>l.startsWith('  const knownLand='));const SK=a>=0&&b>a?lines.slice(a,b+1).join('\n'):'';
  // 1 land/sea when tiles fail (finding 8 / QA-003 item 2)
  let ok=false,det='';
  try{const K=st=>new Function('state','inland','const ref=state.reference;'+SK+';return surfaceKind;')(st,inland);
   const sh=(cls,en)=>({cls,en,ref:'shape',km:0}),D40={code:40,measured:false},D0={code:0,measured:false},D11={code:11,measured:true};
   const cases=[[{local:null,reference:-86,depthSource:D40,feature:sh('land','Great Basin')},'land'],[{local:null,reference:-86,depthSource:D40,feature:null},null],[{local:null,reference:-60,depthSource:D40,feature:sh('land','Western Desert')},'land'],
    [{local:{kind:'below-sea-land'},reference:-86,depthSource:D40},'land'],[{local:null,reference:3,depthSource:D0,feature:sh('sea','North Sea')},'land'],[{local:null,reference:2,depthSource:D40,feature:sh('sea','North Sea')},null],
    [{local:null,reference:2,depthSource:D11,feature:null},'sea'],[{local:null,reference:-4000,depthSource:D40,feature:sh('ocean','Pacific Ocean')},'sea'],[{local:null,reference:-4000,depthSource:null,feature:null},null],
    [{local:{kind:'land'},reference:183,feature:sh('lake','Lake Superior')},'water'],[{local:null,reference:-28,depthSource:D40,feature:sh('sea','Caspian Sea')},'water'],[{local:{kind:'ocean'},reference:12},'sea'],
    [{local:null,reference:25,depthSource:D11,feature:sh('land','Jutland')},'water'],[{local:null,reference:150,depthSource:D11,feature:null},'water'],[{local:undefined,reference:-4000,depthSource:D11,feature:sh('ocean','Pacific Ocean')},null]];
   const got=cases.map(([st])=>K(st));ok=cases.every(([,e],i)=>got[i]===e);det=JSON.stringify(got);}catch(e){det=String(e);}
  check(s+': land or sea with Terrain Tiles failing: Death Valley/Qattara (GEBCO TID 40) land by outline, unknown without one; coast conflict unknown; measured TID sea; lakes and Caspian water',ok,det);
  const T=k=>'<'+k+'>';const R=(code,st)=>{const rows=[];new Function('state','row','dl','t','inland','fmt','const ref=state.reference;'+SK+';const ds=state.depthSource;const cur=null;const wv=state.waves,sea=state.sst;'+code)(st,(d,x,y,z)=>rows.push(x+'|'+y+'|'+z),null,T,inland,String);return rows;};
  ok=false;det='';
  try{const wl=Q.match(/if\(wv\?\.failed\)\{if\(seaRows\)row\([^;]*;\}/)[0],sl=Q.match(/if\(sea\?\.failed\)\{if\(seaRows\)row\([^;]*;\}/)[0],ul=lines.find(l=>l.includes("t('qSurfaceKind')")),dl=lines.find(l=>l.startsWith('  if(ds&&ds.code!==0')),tl=lines.find(l=>l.startsWith('  if(!ds&&state.dsFailed&&seaRows)'));
   const all=wl+sl+'\n'+ul+'\n'+dl+'\n'+tl;
   const dv=R(all,{local:null,localFailed:true,reference:-86,depthSource:{code:40,measured:false,name:'p'},feature:{cls:'land',en:'Great Basin',ref:'shape',km:0},waves:{failed:true},sst:{failed:true}});
   const unk=R(all,{local:null,localFailed:true,reference:-86,depthSource:null,dsFailed:true,feature:null,waves:{failed:true},sst:{failed:true}});
   const pend=R(all,{local:null,localFailed:true,reference:-86,depthSource:undefined,feature:null,waves:{failed:true},sst:{failed:true}});
   const sea=R(all,{local:{kind:'ocean'},localFailed:false,reference:-4000,depthSource:null,dsFailed:true,feature:null,waves:{failed:true},sst:{failed:true}});
   ok=dv.length===0&&unk.length===1&&unk[0]==='<qSurfaceKind>|<qUnknown>|<qSurfaceNote>'&&pend.length===0&&sea.length===3&&sea.some(x=>x.startsWith('<qWaves>|<qUnavailable>'))&&sea.some(x=>x.startsWith('<qSst>|<qUnavailable>'))&&sea.some(x=>x==='<qDepthSource>|<qUnavailable>|GEBCO_2026 TID');
   det=JSON.stringify({dv,unk,pend,sea});}catch(e){det=String(e);}
  check(s+': panel rows: Death Valley no sea rows and no TID 40 depth-source row; no evidence -> one "Land or sea: unknown" row (not while sources load); real sea -> waves, SST and GEBCO unavailable rows',ok,det);
  // 2 locale: 3 new keys in 7 languages, arrays aligned
  ok=false;det='';
  try{const {keys,values}=new Function(L.slice(L.indexOf('const keys='),L.indexOf('const select='))+';return {keys:typeof keys==="string"?keys.split(" "):keys,values};')();
   const g=Object.keys(values);const i=['qSurfaceKind','qUnknown','qSurfaceNote','qTileSeam'].map(k=>keys.indexOf(k));
   ok=g.length===7&&g.every(x=>values[x].length===keys.length)&&i.every(x=>x>=0)&&g.every(x=>i.every(j=>values[x][j]&&values[x][j]!==values.en[j]||x==='en'))&&values['zh-CN'][i[1]]==='未知'&&values.ja[i[1]]==='不明'&&new Set(keys).size===keys.length;
   det=JSON.stringify(g.map(x=>[x,values[x].length,i.map(j=>values[x][j]).join(' / ').slice(0,60)]));}catch(e){det=String(e);}
  check(s+': locale: qSurfaceKind / qUnknown / qSurfaceNote / qTileSeam in all 7 languages, arrays aligned with the keys, no duplicate key',ok,det);
  // 3 currents failed() state machine (findings 1-2)
  ok=false;det='';
  try{let mode='fail',hold=null,now=1e12;const w={EarthWindCore:{parseCurrents:j=>({time:j.time,u:1}),sample:()=>({u:0.3,v:0.4})}};
   const ctx={window:w,document:{querySelectorAll:()=>[{set textContent(v){},set hidden(v){}}],hidden:false},setInterval:()=>0,AbortSignal,Date:{now:()=>now},Math,Error,
    fetch:()=>mode==='hold'?new Promise((r,j)=>{hold=j;}):mode==='fail'?Promise.reject(new Error('net')):Promise.resolve({ok:true,json:async()=>({time:'2026-12-30T00:00:00Z'})})};
   vm.runInNewContext(C,ctx);const E=w.EarthCurrents;const tick=()=>new Promise(r=>setTimeout(r,20));
   const st=[E.failed()];E.start();await tick();st.push(E.failed());E.stop();st.push(E.failed());now+=3*60000;mode='hold';E.start();await tick();st.push(E.failed());hold(new Error('net'));await tick();st.push(E.failed());now+=3*60000;mode='ok';E.start();await tick();st.push(E.failed());
   ok=JSON.stringify(st)===JSON.stringify([false,true,false,false,true,false]);det=JSON.stringify(st);}catch(e){det=String(e);}
  check(s+': currents failed(): off before load, on after a failure, off when the layer is switched off or reloading, on when the reload fails, off after success',ok,det);
  // 4 terrain tile failure kept 60 s (finding 9)
  ok=false;det='';
  try{let now=5e11;const ctx={mode:'fail',calls:[],Promise,Math,Number,String,Error,Map,Uint8Array,Int16Array,Float32Array,AbortSignal:{timeout:()=>undefined},Date:{now:()=>now},createImageBitmap:async b=>b,OffscreenCanvas:class{getContext(){return {drawImage(){},getImageData:()=>({data:new Uint8ClampedArray(65536*4).fill(255)})};}}};
   ctx.fetch=async u=>{ctx.calls.push(u);if(/egm96/.test(u))return {ok:false};if(ctx.mode==='fail'&&/terrarium/.test(u))throw Error('timeout');return {ok:true,blob:async()=>({})};};
   ctx.document={createElement:()=>({getContext:()=>({})})};ctx.window=ctx;ctx.EarthElevationCore={tileXY:()=>({x:0,y:0,px:1,py:1}),bilinear:t=>t[0],decodeTerrarium:()=>new Float32Array([250]),geoid:()=>0,groundResolution:(lat,z)=>40075016/256/2**z,classify:(h,o)=>({kind:o?'ocean':h<0?'below-sea-land':'land',elevation:h})};
   vm.createContext(ctx);vm.runInContext(U,ctx);const n=()=>ctx.calls.filter(u=>/terrarium/.test(u)).length;
   const v1=await ctx.EarthSurface.elevationAt(10,10,14),c1=n();ctx.mode='ok';now+=30000;const v2=await ctx.EarthSurface.elevationAt(10,10,14),c2=n();now+=31000;const v3=await ctx.EarthSurface.elevationAt(10,10,14),c3=n();
   ok=v1===null&&c1>=10&&v2===null&&c2===c1&&v3&&v3.elevation===250&&c3===c1+1;det=JSON.stringify({c1,c2,c3});}catch(e){det=String(e);}
  check(s+': terrain tile failure kept 60 s, refetched after recovery',ok,det);
  // 5 GEBCO TID retry and cache (QA-003 item 3)
  ok=false;det='';
  try{const mk=plan=>{const calls=[],waits=[];let i=0;const px={GEBCO_LATEST_TID:[255,0,0,255],GEBCO_LATEST_TID_2:[230,0,0,255]};
    const ctx={window:{},document:{querySelectorAll:()=>[]},Math,Promise,Error,Map,Set,Object,AbortSignal:{timeout:()=>undefined},setTimeout:(f,ms)=>{waits.push(ms);return setTimeout(f,0);},createImageBitmap:async b=>b,
     OffscreenCanvas:class{getContext(){return {drawImage:b=>{this.b=b;},getImageData:()=>({data:this.b.px})};}},
     fetch:async u=>{const nm=/layers=([A-Z_0-9]+)/.exec(u)[1];calls.push(nm);const st=plan[i++]??'ok';if(st==='net')throw new TypeError('x');if(typeof st==='number')return {ok:false,status:st};return {ok:true,status:200,blob:async()=>({width:49,height:49,px:px[nm]})};}};
    vm.createContext(ctx);vm.runInContext(G,ctx);return {E:ctx.window.EarthDepthSource,calls,waits};};
   let m=mk(['net']);const a1=await m.E.point(10,20);const c1=m.calls.length;const a2=await m.E.point(10,20);
   const m2=mk(['net','net','net','net']);const b1=await m2.E.point(10,20);const b2=await m2.E.point(10,20);const m3=mk([404,404]);const d1=await m3.E.point(10,20);
   ok=a1&&a1.code===11&&c1===3&&m.waits.includes(2000)&&a2&&m.calls.length===3&&b1===null&&b2&&b2.code===11&&d1===null&&m3.calls.length===2&&/window\.EarthSurface\?\.reliable\?window\.EarthSurface\.reliable\(C,provider\):provider/.test(G);
   det=JSON.stringify({c1,a2:!!a2,b1,b2:!!b2,d1,n3:m3.calls.length});}catch(e){det=String(e);}
  check(s+': GEBCO TID point: one retry after ~2 s, cached when answered, failure not cached (answers after recovery), 404 not retried; tiles wrapped by EarthSurface.reliable',ok,det);
  // 7 review earth-090 fixes
  ok=false;det='';
  try{const dl2=lines.find(l=>l.startsWith('  if(ds&&ds.code!==0'));const R2=st=>{const rows=[];new Function('state','row','dl','t','inland','fmt','const ref=state.reference;'+SK+';const ds=state.depthSource;'+dl2)(st,(d,x,y)=>rows.push(x+'|'+y),null,k=>'<'+k+'>',inland,String);return rows;};
   const load=R2({local:undefined,reference:-2,depthSource:{code:11,measured:true,name:'m'}}),land=R2({local:{kind:'land'},reference:-2,depthSource:{code:11,measured:true,name:'m'}}),sea=R2({local:{kind:'ocean'},reference:-3000,depthSource:{code:null,measured:false,name:'x'}});
   ok=load.length===0&&land.length===0&&sea.length===1&&/<qTidMeasuredOther>/.test(sea[0])&&!/qTidNotMeasured/.test(Q);det=JSON.stringify({load,land,sea});}catch(e){det=String(e);}
  check(s+': depth-source row waits for the terrain tiles (no show-then-hide), and an unidentified TID colour is "type not identified", never "predicted or interpolated"',ok,det);
  ok=false;det='';
  try{const mk=plan=>{const calls=[];let i=0;const px={GEBCO_LATEST_TID:[255,0,0,255],GEBCO_LATEST_TID_2:[230,0,0,255]};
    const ctx={window:{},document:{querySelectorAll:()=>[]},Math,Promise,Error,Map,Set,Object,AbortSignal:{timeout:ms=>({ms})},setTimeout:(f)=>setTimeout(f,0),createImageBitmap:async b=>b,
     OffscreenCanvas:class{getContext(){return {drawImage:b=>{this.b=b;},getImageData:()=>({data:this.b.px})};}},
     fetch:async(u,o)=>{const nm=/layers=([A-Z_0-9]+)/.exec(u)[1];calls.push({nm,u,ms:o&&o.signal&&o.signal.ms});const st=plan[i++]??'ok';if(st==='blank')return {ok:true,status:200,blob:async()=>({width:49,height:49,px:[0,0,0,0]})};return {ok:true,status:200,blob:async()=>({width:49,height:49,px:px[nm]})};}};
    vm.createContext(ctx);vm.runInContext(G,ctx);return {E:ctx.window.EarthDepthSource,calls};};
   let m=mk(['blank','blank']);const b1=await m.E.point(10,20),nb=m.calls.length;const b2=await m.E.point(10,20);
   const m2=mk([]);await m2.E.point(0,180);const na=m2.calls.length;await m2.E.point(0,-180);const bb=/bbox=([^&]+)/.exec(m2.calls[0].u)[1].split(',').map(Number);
   const m3=mk([]);const p90=await m3.E.point(90,0);
   ok=b1===null&&m.calls.length>nb&&b2&&b2.code===11&&m2.calls.length===na&&(bb[0]+bb[2])/2>=-180&&(bb[0]+bb[2])/2<180&&p90&&m3.calls.every(c=>c.ms===10000);
   det=JSON.stringify({b1,again:m.calls.length-nb,na,after:m2.calls.length,bb,timeouts:[...new Set(m3.calls.map(c=>c.ms))]});}catch(e){det=String(e);}
  check(s+': GEBCO point: blank (transparent) answer is no answer and not cached; lon +180 and -180 share one cell (request centred inside the grid); lat 90 inside the grid; 10 s per try (10+2+10 s < 25 s panel limit)',ok,det);
  ok=false;det='';
  try{const i0=U.indexOf('function reliable(');const j0=U.indexOf('\n}\n',i0)+3;const RT=U.slice(U.indexOf('const RETRY_MS='),U.indexOf('\n',U.indexOf('const RETRY_MS=')))+'\n'+U.slice(i0,j0);
   let n=0;const C={RequestState:{CANCELLED:'c',FAILED:'f'}};const prov={requestImage:()=>{n++;return Promise.reject(new Error('reset'));}};
   const env={navigator:{onLine:true},addEventListener:()=>{},setTimeout:(f)=>setTimeout(f,0),Math,Promise};
   const rel=new Function('env','C','prov','with(env){'+RT+';return reliable(C,prov);}')(env,C,prov);
   const req={state:'f',cancelled:false};const pr=rel.requestImage(0,0,1,req);req.cancel=()=>{req.cancelled=true;};req.cancel();let err=null;await pr.catch(e=>{err=e;});
   ok=n===1&&!!err&&/req\.cancelled/.test(U);det=JSON.stringify({requests:n,err:String(err)});}catch(e){det=String(e);}
  check(s+': reliable(): a failed tile request that is cancelled (layer removed) is not retried (Cesium sets .cancelled, state stays FAILED)',ok,det);
  // 8 Terrain Tiles seam label (347549e), cases from the 2026-12-30 antimeridian survey
  ok=false;det='';
  try{const i8=Q.indexOf('function tileSuspect(');const ts=new Function(Q.slice(i8,Q.indexOf('\n}\n',i8)+3)+';return tileSuspect;')();
   const c=[[{lon:-179.9995,reference:-5787,local:{elevation:-1939}},true],[{lon:180,reference:-2533,local:{elevation:-1341}},true],[{lon:179.5,reference:-2533,local:{elevation:0}},true],
    [{lon:-179,reference:-5283,local:{elevation:-5288}},false],[{lon:-179.9995,reference:623,local:{elevation:612}},false],[{lon:-150,reference:-4000,local:{elevation:0}},true],
    [{lon:-150,reference:-10,local:{elevation:0}},false],[{lon:142.2,reference:-10900,local:{elevation:-10850}},false],[{lon:180,reference:undefined,local:{elevation:-1341}},false]];
   const got=c.map(([st])=>ts(st));const lab=/t\('qLocalPreview'\)[^\n]*tileSuspect\(state\)\?' · '\+t\('qTileSeam'\)/.test(Q);
   ok=c.every(([,e],k)=>got[k]===e)&&lab;det=JSON.stringify({got,lab});}catch(e){det=String(e);}
  check(s+': Terrain Tiles reading labelled where known wrong (ocean within 0.5 deg of 180, 0 m tile over deep reference), land and agreeing points unlabelled',ok,det);
  // 6 review earth-087 rows present
  check(s+': GEBCO point() returns null instead of throwing: null counts as failure when EarthDepthSource is present (scenario C 2026-12-30), not when the module is absent',Q.includes('v=>{state.depthSource=ok(v);state.dsFailed=v===FAIL||(v===null&&!!window.EarthDepthSource);}')&&/catch\(_\)\{return null;\}/.test(G),'');
  check(s+': GEBCO TID and Natural Earth failures name the source; knownLand one definition before first use',/if\(!ds&&state\.dsFailed&&seaRows\)row\(dl,t\('qDepthSource'\),t\('qUnavailable'\),'GEBCO_2026 TID'\)/.test(Q)&&/if\(!state\.feature&&state\.featureFailed\)row\(dl,t\('qFeature'\),t\('qUnavailable'\),'Natural Earth'\)/.test(Q)&&(Q.match(/const knownLand=/g)||[]).length===1&&Q.indexOf('const knownLand=')<Q.indexOf('seaRows)'),'');
 }
 const slow=[...res].sort((x,y)=>y.dt-x.dt).slice(0,5).map(r=>[r.n.slice(0,60),r.dt]);console.log('slowest: '+JSON.stringify(slow));
 const failed=res.filter(r=>!r.ok).map(r=>r.n);fs.writeFileSync(path.join(__dirname,'results.json'),JSON.stringify({pass:failed.length===0,count:res.length,failed,seconds:(Date.now()-T0)/1000}));console.log(res.length+' checks, '+failed.length+' failed');
})();
