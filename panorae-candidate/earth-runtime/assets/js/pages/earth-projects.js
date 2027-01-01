/* Research projects (EARTH-PRO-001 P5.4). A project keeps, in one record per version: raw data (as fetched, with
   source and retrieval time), parameters, computed results, charts (SVG text), the workflow log (ordered steps that
   can be replayed), citations, CRS, timestamps and the Panorae/model versions used. Storage is this browser only
   (IndexedDB "panorae-research"); nothing is sent anywhere. The unified Sercle Account is NOT connected: an adapter
   interface is reserved (setAdapter) and the placeholder adapter reports itself unavailable. Versions are append-only;
   saving never overwrites an earlier version. */
(function(root){
'use strict';
const DB='panorae-research',STORE='versions',VERSION='Panorae EARTH-PRO-001 candidate';
let db=null;
function open(){if(db)return Promise.resolve(db);return new Promise((res,rej)=>{const r=indexedDB.open(DB,1);
 r.onupgradeneeded=()=>{const s=r.result.createObjectStore(STORE,{keyPath:['project','version']});s.createIndex('project','project');};
 r.onsuccess=()=>{db=r.result;res(db);};r.onerror=()=>rej(r.error||Error('IndexedDB unavailable'));});}
const tx=(mode,fn)=>open().then(d=>new Promise((res,rej)=>{const t=d.transaction(STORE,mode),s=t.objectStore(STORE);let out;const q=fn(s);if(q)q.onsuccess=()=>{out=q.result;};t.oncomplete=()=>res(out);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error||Error('aborted'));}));
const uid=()=>'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const local={name:'This browser (IndexedDB)',available:true,
 async put(rec){await tx('readwrite',s=>s.add(rec));return rec;},
 async versions(project){const all=await tx('readonly',s=>s.index('project').getAll(project));return (all||[]).sort((a,b)=>a.version-b.version);},
 async list(){const all=await tx('readonly',s=>s.getAll());const m=new Map();for(const r of all||[]){const p=m.get(r.project);if(!p||r.version>p.version)m.set(r.project,r);}
  return [...m.values()].map(r=>({project:r.project,name:r.name,version:r.version,saved:r.saved,versions:(all.filter(x=>x.project===r.project)).length})).sort((a,b)=>b.saved.localeCompare(a.saved));},
 async remove(project){const vs=await local.versions(project);await tx('readwrite',s=>{let q;for(const v of vs)q=s.delete([project,v.version]);return q;});return vs.length;}};
// reserved for the unified Sercle Account; deliberately not connected in this candidate
const sercleAccount={name:'Sercle Account (reserved, not connected)',available:false,put:()=>Promise.reject(Error('Sercle Account storage is not connected in this candidate')),versions:()=>Promise.resolve([]),list:()=>Promise.resolve([]),remove:()=>Promise.reject(Error('not connected'))};
let store=local;
function setAdapter(a){for(const k of ['put','versions','list','remove'])if(typeof a[k]!=='function')throw Error('adapter needs '+k+'()');store=a;return a.name;}
// a working project in memory
function create(name){return {project:uid(),name:name||'Untitled study',version:0,created:new Date().toISOString(),crs:'EPSG:4326 (WGS 84)',
 software:{panorae:VERSION,userAgent:typeof navigator!=='undefined'?navigator.userAgent:''},region:null,data:[],params:{},results:{},charts:[],workflow:[],citations:[]};}
// record one workflow step; op names map to replay handlers
function step(p,op,params,note){p.workflow.push({n:p.workflow.length+1,op,params:JSON.parse(JSON.stringify(params||{})),time:new Date().toISOString(),note:note||''});return p;}
function addData(p,{name,source,retrieved,licence,model,values}){p.data.push({name,source,retrieved:retrieved||new Date().toISOString(),licence:licence||'',model:model||'',values});
 if(source&&!p.citations.includes(source))p.citations.push(source);return p;}
async function save(p,label){const prev=await store.versions(p.project);const version=(prev.length?prev[prev.length-1].version:0)+1;
 const rec=JSON.parse(JSON.stringify(Object.assign({},p,{version,label:label||'',saved:new Date().toISOString()})));await store.put(rec);p.version=version;return {project:p.project,version,saved:rec.saved,storage:store.name};}
async function load(project,version){const vs=await store.versions(project);if(!vs.length)throw Error('no such project in '+store.name);const r=version==null?vs[vs.length-1]:vs.find(v=>v.version===version);if(!r)throw Error('no version '+version);return JSON.parse(JSON.stringify(r));}
// replay the workflow with registered handlers; returns the results so they can be compared with the saved ones
const handlers={};const register=(op,fn)=>{handlers[op]=fn;};
async function replay(p){const ctx={data:{},results:{}};for(const s of p.workflow){const h=handlers[s.op];if(!h)throw Error('no replay handler for step '+s.n+' ('+s.op+')');await h(s.params,ctx,p);}return ctx.results;}
const api={create,step,addData,save,load,replay,register,setAdapter,adapters:{local,sercleAccount},storage:()=>store.name,list:()=>store.list(),versions:id=>store.versions(id),remove:id=>store.remove(id),VERSION};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.EarthProjects=api;
})(typeof window!=='undefined'?window:globalThis);
