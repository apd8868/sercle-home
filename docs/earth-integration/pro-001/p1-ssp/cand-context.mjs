// Shared helper: headless Chromium context where every panorae.sercle.com file that exists in the candidate folder
// is served from the candidate (simulation; nothing is deployed). Other requests go to their real hosts.
import {chromium} from 'file:///C:/GitHub/earth-timeline-globe/node_modules/playwright/index.mjs';
import fs from 'fs';import path from 'path';
const TYPES={'.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.html':'text/html','.json':'application/json'};
export async function open({cand=process.env.CAND,lang='zh',gpu=true,viewport={width:1600,height:900}}={}){
 const b=await chromium.launch({headless:true,args:gpu?['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']:[]});
 const ctx=await b.newContext({viewport});
 await ctx.addInitScript(l=>{try{localStorage.setItem('panorae-ui-language',l);}catch(_){}},lang);
 if(cand)await ctx.route(/^https:\/\/panorae\.sercle\.com\/.*/,r=>{const u=new URL(r.request().url());let p=decodeURIComponent(u.pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(cand,p);
  if(fs.existsSync(f)&&fs.statSync(f).isFile()){let body=fs.readFileSync(f);return r.fulfill({status:200,contentType:TYPES[path.extname(f)]||'application/octet-stream',body});}return r.continue();});
 await ctx.route(/^https?:\/\/(?!panorae\.sercle\.com)[^/]*sercle\.com\//,r=>r.request().resourceType()==='document'?r.abort():r.continue());
 const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(String(e.message).slice(0,200)));
 return {b,ctx,p,errors};
}
