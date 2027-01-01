/* Weather, observed upper-air soundings (EARTH-PRO-001 P4.5). Key: raob.
   Data: NOAA NCEI Integrated Global Radiosonde Archive v2.2 (IGRA2), "data-y2d" (year to date) station files,
   US Government work (public domain), read directly (CORS open) from www.ncei.noaa.gov. Station list bundled
   (raob-stations.json: IGRA2 stations with a current-year file). One sounding = one balloon launch: pressure,
   geopotential height, temperature, relative humidity, dewpoint depression, wind, exactly as archived (tenths).
   Nothing is interpolated onto a grid or extrapolated; the only computed value is the 0 degC level, linearly
   interpolated between the two reported levels that bracket it, and it is labelled as computed. */
(function(){
'use strict';
const BASE='https://www.ncei.noaa.gov/data/integrated-global-radiosonde-archive/access/data-y2d/';
const SRC='NOAA NCEI IGRA v2.2 (radiosonde archive, year-to-date files)';
const NS='http://www.w3.org/2000/svg',STD=[1000,925,850,700,500,400,300,250,200,150,100,50];
let st=null,ctx=null,pts=null,panel=null,busy=false,seq=0,last=null,cache=new Map();
const isOn=()=>!!window.EarthLayerControl?.isOn('raob');
const loadStations=()=>st?Promise.resolve(st):fetch('assets/data/earth/raob-stations.json').then(r=>{if(!r.ok)throw Error('raob-stations.json '+r.status);return r.json();}).then(j=>st=j);
const km=(a,b,c,d)=>{const r=Math.PI/180,x=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 12742*Math.asin(Math.sqrt(x));};
// --- zip (single deflate entry) via the central directory, inflated with the browser's DecompressionStream
async function unzip(buf){const v=new DataView(buf);let e=-1;for(let i=buf.byteLength-22;i>=Math.max(0,buf.byteLength-65557);i--)if(v.getUint32(i,true)===0x06054b50){e=i;break;}
 if(e<0)throw Error('not a zip file');const cd=v.getUint32(e+16,true);if(v.getUint32(cd,true)!==0x02014b50)throw Error('bad zip directory');
 const method=v.getUint16(cd+10,true),size=v.getUint32(cd+20,true),lo=v.getUint32(cd+42,true),start=lo+30+v.getUint16(lo+26,true)+v.getUint16(lo+28,true);
 const raw=new Uint8Array(buf,start,size);if(method===0)return new TextDecoder().decode(raw);if(method!==8)throw Error('zip method '+method);
 return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();}
async function fileFor(id){let r=await fetch(BASE+id+'-data-beg'+new Date().getUTCFullYear()+'.txt.zip');
 if(r.status===404){const idx=await (await fetch(BASE)).text(),m=idx.match(new RegExp('href="('+id+'-data-beg\\d{4}\\.txt\\.zip)"'));if(!m)throw Error('no current IGRA2 file for '+id);r=await fetch(BASE+m[1]);}
 if(!r.ok)throw Error('IGRA2 '+id+' HTTP '+r.status);return {buf:await r.arrayBuffer(),mod:r.headers.get('last-modified')};}
const num=(s,div)=>{const n=parseInt(s,10);return Number.isNaN(n)||n<=-8888?null:n/div;};
// the most recent sounding in an IGRA2 data file (header lines start with '#', then NUMLEV data lines)
function lastSounding(txt){const h=txt.lastIndexOf('\n#');const i=h<0?txt.indexOf('#'):h+1;const L=txt.slice(i).split('\n');const H=L[0];
 const y=+H.slice(13,17),mo=+H.slice(18,20),d=+H.slice(21,23),hr=+H.slice(24,26),n=+H.slice(32,36);
 const lev=[];for(const l of L.slice(1,1+n)){if(l.length<51)continue;
  const p=num(l.slice(9,15),100),z=num(l.slice(16,21),1),t=num(l.slice(22,27),10),rh=num(l.slice(28,33),10),dp=num(l.slice(34,39),10),wd=num(l.slice(40,45),1),ws=num(l.slice(46,51),10);
  lev.push({type:l.slice(0,2),p,z,t,rh,td:t!=null&&dp!=null?+(t-dp).toFixed(1):null,wd,ws});}
 return {time:new Date(Date.UTC(y,mo-1,d,hr===99?0:hr)),hourKnown:hr!==99,lev};}
function freezing(lev){const s=lev.filter(l=>l.t!=null&&l.z!=null).sort((a,b)=>a.z-b.z);
 for(let i=1;i<s.length;i++){const a=s[i-1],b=s[i];if(a.t>0&&b.t<=0)return Math.round(a.z+(b.z-a.z)*a.t/(a.t-b.t));}return s.length&&s[0].t<=0?0:null;}
async function sounding(s){if(cache.has(s[0]))return cache.get(s[0]);const {buf,mod}=await fileFor(s[0]);const S=lastSounding(await unzip(buf));S.mod=mod;S.station=s;cache.set(s[0],S);return S;}
const iso=t=>t.toISOString().slice(0,16).replace('T',' ')+' UTC';
const atStd=(lev,p)=>lev.find(l=>l.p!=null&&Math.abs(l.p-p)<.05);
function chart(S){const W=400,Hh=300,m={l:40,r:10,t:10,b:28},lp=p=>m.t+(Math.log(1050)-Math.log(p))/(Math.log(1050)-Math.log(100))*(Hh-m.t-m.b);
 const L=S.lev.filter(l=>l.p!=null&&l.p>=100),T=L.filter(l=>l.t!=null),D=L.filter(l=>l.td!=null);
 const all=T.map(l=>l.t).concat(D.map(l=>l.td));if(!all.length)return null;const lo=Math.floor(Math.min(...all)/10)*10,hi=Math.ceil(Math.max(...all)/10)*10;
 const sx=t=>m.l+(t-lo)/(hi-lo||1)*(W-m.l-m.r),svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox',`0 0 ${W} ${Hh}`);svg.setAttribute('class','raob-chart');
 const el=(n,a,txt)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(txt!=null)e.textContent=txt;svg.appendChild(e);return e;};
 for(const p of [1000,850,700,500,300,200,100]){el('line',{x1:m.l,x2:W-m.r,y1:lp(p),y2:lp(p),stroke:'#2a3646'});el('text',{x:m.l-4,y:lp(p)+4,'text-anchor':'end',fill:'#9fb0c4','font-size':10},p);}
 for(let t=lo;t<=hi;t+=10){el('line',{x1:sx(t),x2:sx(t),y1:m.t,y2:Hh-m.b,stroke:t===0?'#5b7fa8':'#1f2a38'});el('text',{x:sx(t),y:Hh-m.b+13,'text-anchor':'middle',fill:'#9fb0c4','font-size':10},t);}
 el('text',{x:(W+m.l)/2,y:Hh-3,'text-anchor':'middle',fill:'#9fb0c4','font-size':10},'°C (pressure in hPa, log scale)');
 const path=(A,k)=>A.sort((a,b)=>b.p-a.p).map((l,i)=>(i?'L':'M')+sx(l[k]).toFixed(1)+' '+lp(l.p).toFixed(1)).join('');
 el('path',{d:path(T,'t'),stroke:'#ff6b57',fill:'none','stroke-width':1.8});if(D.length)el('path',{d:path(D,'td'),stroke:'#4fc3a1',fill:'none','stroke-width':1.6});
 el('text',{x:m.l+6,y:m.t+12,fill:'#ff6b57','font-size':11},'temperature');el('text',{x:m.l+6,y:m.t+26,fill:'#4fc3a1','font-size':11},'dewpoint');
 return svg;}
function show(S,dkm){panel?.remove();const s=S.station,p=document.createElement('div');p.className='prem-panel raob-panel';
 const h=document.createElement('h3');h.textContent='Radiosonde sounding · '+s[4]+' ('+s[0]+')';
 const close=document.createElement('button');close.type='button';close.className='prem-close';close.textContent='×';close.setAttribute('aria-label','Close');close.onclick=()=>{p.remove();if(panel===p)panel=null;};
 const meta=document.createElement('p');meta.className='raob-meta';const age=(Date.now()-S.time)/36e5;
 meta.textContent=`Launch ${iso(S.time)}${S.hourKnown?'':' (hour not reported)'} · ${Math.round(age)} h ago · ${s[1].toFixed(2)}°, ${s[2].toFixed(2)}° · station ${s[3]} m · ${S.lev.length} reported levels`+(dkm!=null?` · ${dkm} km from the click`:'');
 p.append(close,h,meta);const c=chart(S);if(c)p.append(c);
 const tb=document.createElement('table');tb.className='raob-table';tb.innerHTML='<tr><th>hPa</th><th>height m</th><th>T °C</th><th>Td °C</th><th>RH %</th><th>wind</th></tr>';
 for(const P of STD){const l=atStd(S.lev,P);if(!l)continue;const tr=document.createElement('tr');
  [P,l.z??'–',l.t??'–',l.td??'–',l.rh??'–',l.ws!=null&&l.wd!=null?l.wd+'° '+l.ws.toFixed(1)+' m/s':'–'].forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.appendChild(td);});tb.appendChild(tr);}
 p.append(tb);const fz=freezing(S.lev),x=document.createElement('p');x.className='raob-derived';
 x.textContent='0 °C level: '+(fz==null?'not crossed in this sounding':fz===0?'at or below the surface':fz.toLocaleString('en')+' m (computed: linear between the two reported levels that bracket 0 °C)')+'. Dewpoint = temperature − reported dewpoint depression. Values as archived; missing levels are left blank.';
 const src=document.createElement('p');src.className='prem-src';src.textContent='Source: '+SRC+' · observed · file updated '+(S.mod?new Date(S.mod).toISOString().slice(0,16).replace('T',' ')+' UTC':'unknown')+' · soundings reach the archive with a delay of about 1–4 days · US Government work (public domain).';
 p.append(x,src);document.body.appendChild(p);panel=p;}
function nearest(lat,lon){let b=null,bd=1e9;for(const s of st.stations){const d=km(lat,lon,s[1],s[2]);if(d<bd){bd=d;b=s;}}return {s:b,d:Math.round(bd)};}
// click query: nearest station within 300 km; loads and opens its latest sounding
async function at(lat,lon){if(!isOn())return null;await loadStations();const {s,d}=nearest(lat,lon);if(!s||d>300)return {none:true,km:d,name:s&&s[4]};
 const my=++seq;const S=await sounding(s);if(my!==seq||!isOn())return null;show(S,d);mark(s);last=S;
 const g=l=>l?`${l.t??'–'} °C / ${l.td??'–'} °C`:'not reported',fz=freezing(S.lev);
 return {id:s[0],name:s[4],km:d,time:iso(S.time),levels:S.lev.length,t850:g(atStd(S.lev,850)),t500:g(atStd(S.lev,500)),freezing:fz};}
function mark(s){if(!pts)return;for(let i=0;i<pts.length;i++){const q=pts.get(i),on=q.id===s[0];q.color=ctx.C.Color.fromCssColorString(on?'#ffd166':'#7fb8ff');q.pixelSize=on?9:5;}ctx.viewer.scene.requestRender();}
async function sync(C,viewer,on){ctx={C,viewer};
 if(!isOn()){if(pts){viewer.scene.primitives.remove(pts);pts=null;viewer.scene.requestRender();}panel?.remove();panel=null;last=null;seq++;window.EarthStatus?.set('raob-status','');return;}
 if(pts||busy)return;busy=true;
 try{await loadStations();if(!isOn())return;pts=viewer.scene.primitives.add(new C.PointPrimitiveCollection());
  for(const s of st.stations)pts.add({id:s[0],position:C.Cartesian3.fromDegrees(s[2],s[1],0),pixelSize:5,color:C.Color.fromCssColorString('#7fb8ff'),outlineColor:C.Color.BLACK,outlineWidth:1,disableDepthTestDistance:0});
  viewer.scene.requestRender();
  window.EarthStatus?.set('raob-status','Radiosonde soundings: '+st.stations.length+' IGRA2 stations with launches this year (dots) · click near a station for its latest observed profile of temperature, dewpoint, humidity and wind aloft · '+SRC+', public domain · archive delay about 1–4 days');}
 catch(e){window.EarthStatus?.fail('raob-status','Radiosonde soundings','NOAA NCEI IGRA2 (www.ncei.noaa.gov)',e);}
 finally{busy=false;}}
// for the Research Lab atmospheric profile: nearest station within 1,000 km, independent of the raob layer
async function nearestSounding(lat,lon){await loadStations();const {s,d}=nearest(lat,lon);if(!s||d>1000)return {S:null,km:d,name:s&&s[4]};return {S:await sounding(s),km:d};}
window.EarthRaob={sync,at,nearest:nearestSounding,chart,shown:()=>!!pts,panel:()=>!!panel,last:()=>last,_parse:lastSounding,_freezing:freezing};
})();
