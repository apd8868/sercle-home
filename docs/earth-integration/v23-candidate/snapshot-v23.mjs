// Read-only snapshot of the deployed Panorae site: GET only, same origin, follows src/href/import and "assets/..." strings.
import fs from 'fs';import path from 'path';import crypto from 'crypto';
const BASE='https://panorae.sercle.com/';const OUT=process.argv[2];fs.mkdirSync(OUT,{recursive:true});
const seen=new Map(),q=['','earth-runtime/'];const files={};
const norm=(u,from)=>{try{const x=new URL(u,BASE+from);if(x.origin!==new URL(BASE).origin)return null;let p=x.pathname.slice(1);if(p===''||p.endsWith('/'))p+='index.html';return p;}catch{return null;}};
while(q.length&&seen.size<400){let p=q.shift();if(p===''||p.endsWith('/'))p+='index.html';if(seen.has(p))continue;seen.set(p,1);
 let r;try{r=await fetch(BASE+p,{headers:{'User-Agent':'earth-readonly-snapshot/1.0'}});}catch(e){files[p]={error:String(e)};continue;}
 if(!r.ok){files[p]={status:r.status};continue;}const b=Buffer.from(await r.arrayBuffer());
 files[p]={bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex').slice(0,16),type:r.headers.get('content-type')};
 const f=path.join(OUT,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,b);
 if(!/html|javascript|css|json/.test(r.headers.get('content-type')||'')||b.length>3e6)continue;const s=b.toString('utf8');
 const cand=[];for(const m of s.matchAll(/(?:src|href)\s*=\s*["']([^"'#?]+)/g))cand.push(m[1]);
 for(const m of s.matchAll(/(?:import\s*(?:[^'"]*from\s*)?|import\()\s*["']([^"']+)["']/g))cand.push(m[1]);
 for(const m of s.matchAll(/["'`]((?:\.{0,2}\/)?(?:earth-runtime\/)?assets\/(?:js|css|vendor\/earth-runtime)\/[\w\-./]+\.(?:m?js|css))["'`]/g))cand.push(m[1]);
 for(const m of s.matchAll(/["'`]([\w\-./]+\.(?:m?js|css|html))["'`]/g))if(!/^https?:/.test(m[1]))cand.push(m[1]);
 if(p.endsWith('.css'))for(const m of s.matchAll(/url\(\s*["']?([^"')]+\.css)/g))cand.push(m[1]);
 for(const c of cand){const n=norm(c,p);if(n&&!seen.has(n)&&!/\.(png|jpg|svg|woff2?|ico|webp)$/.test(n))q.push(n);}}
fs.writeFileSync(path.join(OUT,'MANIFEST.json'),JSON.stringify({fetched:new Date().toISOString(),base:BASE,files},null,1));
const ok=Object.values(files).filter(x=>x.bytes).length;console.log('fetched',ok,'missing',Object.entries(files).filter(([k,x])=>!x.bytes).map(([k,x])=>k+':'+(x.status||x.error)).slice(0,30).join(' '));
