// Cases for apply_tid_retry.py. node tid_retry_cases.cjs <earth-depthsource.js>
const fs=require('fs'),vm=require('vm');const SRC=fs.readFileSync(process.argv[2],'utf8');
function make(plan){// plan: array of 'ok' | 'net' | 500 | 404 per fetch, then 'ok'
 const calls=[];let i=0;
 const px={GEBCO_LATEST_TID:[255,0,0,255],GEBCO_LATEST_TID_2:[230,0,0,255]};// multibeam, measured
 const ctx={window:{},document:{querySelectorAll:()=>[]},Math,Promise,Error,Map,Set,Object,AbortSignal:{timeout:()=>undefined},
  setTimeout:(f,ms)=>{ctx.waits.push(ms);return setTimeout(f,0);},waits:[],
  createImageBitmap:async b=>b,OffscreenCanvas:class{constructor(){}getContext(){return {drawImage:(b)=>{this.b=b;},getImageData:()=>({data:this.b.px})};}},
  fetch:async u=>{const name=/layers=([A-Z_0-9]+)/.exec(u)[1];calls.push(name);const step=plan[i++]??'ok';
   if(step==='net')throw new TypeError('Failed to fetch');if(typeof step==='number')return {ok:false,status:step};
   return {ok:true,status:200,blob:async()=>({width:49,height:49,px:px[name]})};}};
 vm.createContext(ctx);vm.runInContext(SRC,ctx);return {E:ctx.window.EarthDepthSource,calls,ctx};
}
(async()=>{let bad=0;const ok=(n,c,d)=>{if(!c)bad++;console.log((c?'ok  ':'BAD ')+n+(c?'':' -- '+JSON.stringify(d)));};
 let m=make([]);let v=await m.E.point(10,20);ok('both answer: multibeam TID 11, measured',v&&v.code===11&&v.measured===true&&m.calls.length===2,v);
 v=await m.E.point(10,20);ok('second query of the same cell: cached, no request',v&&v.code===11&&m.calls.length===2,m.calls);
 m=make(['net']);v=await m.E.point(10,20);ok('one DNS/reset failure: retried after ~2 s and answered',v&&v.code===11&&m.calls.length===3&&m.ctx.waits.includes(2000),{v,c:m.calls});
 m=make([503]);v=await m.E.point(10,20);ok('HTTP 503 once: retried and answered',v&&v.code===11&&m.calls.length===3,m.calls);
 m=make(['net','net','net','net']);v=await m.E.point(10,20);ok('fails twice on both layers: null (panel says unavailable), at most 2 tries per layer',v===null&&m.calls.length<=4,m.calls);
 const n0=m.calls.length;m.ctx.fetch;// recovery: next query fetches again (failure not cached)
 const plan2=make(['net','net','net','net']);v=await plan2.E.point(10,20);const before=plan2.calls.length;v=await plan2.E.point(10,20);
 ok('after a failure the same cell is asked again and answers once GEBCO is back (failure not cached)',v&&v.code===11&&plan2.calls.length>before,plan2.calls);
 m=make([404,404]);v=await m.E.point(10,20);ok('HTTP 404: no retry, null',v===null&&m.calls.length===2&&!m.ctx.waits.includes(2000),m.calls);
 m=make([]);for(let k=0;k<300;k++)await m.E.point(-80+k*0.01,0);const c1=m.calls.length;await m.E.point(-80,0);ok('cache bounded at 256 cells (oldest evicted)',m.calls.length===c1+2,[c1,m.calls.length]);
 ok('layer wrapped by EarthSurface.reliable when present, unchanged without it',/window\.EarthSurface\?\.reliable\?window\.EarthSurface\.reliable\(C,provider\):provider/.test(SRC));
 console.log('bad',bad);process.exitCode=bad?1:0;})();
