/* Coronal mass ejections (Space Weather page), two sources shown separately:
   - Forecast at Earth, live: NOAA SWPC WSA-Enlil solar wind model time series at Earth (services.swpc.noaa.gov, public
     domain). 'cloud' is the model's CME-material tracer; a CME arrival is where it rises above 1 %. Speed v_r (km/s),
     density (per cm3). Model forecast, not a measurement.
   - Observed CMEs: SOHO/LASCO CME catalog (CDAW Data Center: NASA, The Catholic University of America, NRL; SOHO is an
     ESA-NASA project), bundled snapshot of the last published months (the catalog is compiled with a delay of months).
   No API key is used (NASA DONKI via api.nasa.gov needs one). */
(function(){
'use strict';
const ENLIL='https://services.swpc.noaa.gov/json/enlil_time_series.json',NS='http://www.w3.org/2000/svg';
let panel=null,busy=false,cat=null,live=null;
const isOn=()=>!!window.EarthLayerControl?.isOn('cme');
const stat=m=>window.EarthStatus?.set('cme-status',m);
const fmt=t=>t.toISOString().slice(0,16).replace('T',' ')+' UTC';
async function load(){
 const [c,e]=await Promise.allSettled([cat||fetch('assets/data/earth/cme-cdaw.json',{signal:AbortSignal.timeout(20000)}).then(r=>{if(!r.ok)throw Error('catalog '+r.status);return r.json();}),
  fetch(ENLIL,{signal:AbortSignal.timeout(45000),cache:'no-store'}).then(r=>{if(!r.ok)throw Error('SWPC '+r.status);return r.json();})]);
 if(c.status==='fulfilled')cat=c.value;
 live=e.status==='fulfilled'?e.value.map(x=>({t:new Date(x.time_tag+'Z'),v:x.v_r,n:x.earth_particles_per_cm3,c:x.cloud})).filter(x=>Number.isFinite(x.v)).sort((a,b)=>a.t-b.t):{error:e.reason};
 return c.status==='fulfilled'||e.status==='fulfilled';
}
function arrivals(S){const out=[];let on=null;for(const x of S){if(x.c>0.01&&!on)on={start:x.t,vmax:x.v,nmax:x.n,cmax:x.c};else if(on&&x.c>0.01){on.vmax=Math.max(on.vmax,x.v);on.nmax=Math.max(on.nmax,x.n);on.cmax=Math.max(on.cmax,x.c);}else if(on){on.end=x.t;out.push(on);on=null;}}if(on){on.end=S[S.length-1].t;out.push(on);}return out;}
async function render(){
 if(!isOn()){panel?.remove();panel=null;stat('');return;}
 if(busy)return;busy=true;
 try{await load();if(!isOn())return;
  if(!panel){panel=document.createElement('section');panel.className='prem-panel cme-panel';document.body.appendChild(panel);}
  const frag=document.createDocumentFragment(),h=document.createElement('strong');h.textContent='Coronal mass ejections';frag.appendChild(h);
  let sl='',sc='';
  if(Array.isArray(live)&&live.length){const S=live,now=new Date(),t0=S[0].t,t1=S[S.length-1].t,W=420,H=110,l=38,r=8,X=t=>l+(t-t0)/(t1-t0)*(W-l-r),vmax=Math.max(800,...S.map(x=>x.v)),Y=v=>6+(1-(v-200)/(vmax-200))*(H-22);
   const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 '+W+' '+H);s.setAttribute('width',String(W));s.setAttribute('height',String(H));
   const add=(n,a,t)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(t)e.textContent=t;s.appendChild(e);return e;};
   const A=arrivals(S);for(const a of A)add('rect',{x:X(a.start),y:6,width:Math.max(2,X(a.end)-X(a.start)),height:H-28,fill:'#ff5a5a','fill-opacity':.22});
   for(const v of [200,400,600,800].filter(v=>v<=vmax))add('text',{x:2,y:Y(v)+3,fill:'#9aa4b2','font-size':9},v+' km/s');
   add('polyline',{points:S.map(x=>X(x.t)+','+Y(x.v)).join(' '),fill:'none',stroke:'#ffd166','stroke-width':1.5});
   if(now>t0&&now<t1)add('line',{x1:X(now),x2:X(now),y1:6,y2:H-22,stroke:'#cfd6df','stroke-dasharray':'2 2'});
   for(let d=new Date(Date.UTC(t0.getUTCFullYear(),t0.getUTCMonth(),t0.getUTCDate()+1));d<t1;d=new Date(d.getTime()+864e5))add('text',{x:X(d),y:H-4,fill:'#9aa4b2','font-size':8,'text-anchor':'middle'},d.toISOString().slice(5,10));
   const ti=document.createElement('p');ti.className='fut-title';ti.textContent='Forecast at Earth: WSA-Enlil solar wind speed (yellow), CME material (red)';frag.append(ti,s);
   const fut=A.filter(a=>a.end>now);
   sl=fut.length?fut.map(a=>'CME material from '+fmt(a.start)+' to '+fmt(a.end)+', up to '+Math.round(a.vmax)+' km/s and '+a.nmax.toFixed(1)+' /cm³').join('; '):'No CME material at Earth in the model run ('+fmt(t0)+' to '+fmt(t1)+')';
   const p=document.createElement('p');p.textContent=sl+'. Peak speed '+Math.round(Math.max(...S.map(x=>x.v)))+' km/s. Model forecast (NOAA SWPC WSA-Enlil), not a measurement.';frag.appendChild(p);}
  else{sl='WSA-Enlil forecast unavailable'+(live&&live.error?' ('+(live.error.message||live.error)+')':'');const p=document.createElement('p');p.textContent=sl+'.';frag.appendChild(p);}
  if(cat){const E=cat.events,halo=E.filter(e=>e[1]==='Halo'),fast=E.filter(e=>e[3]).sort((a,b)=>b[3]-a[3])[0],last=halo.slice(-6).reverse();
   const ti=document.createElement('p');ti.className='fut-title';ti.textContent='Observed CMEs: SOHO/LASCO catalog '+cat.months[0]+' to '+cat.months[cat.months.length-1]+' (updated '+cat.catalog_last_updated+')';frag.appendChild(ti);
   const ol=document.createElement('ol');for(const e of last){const li=document.createElement('li');li.textContent=e[0].slice(0,16).replace('T',' ')+' UTC · full halo · '+(e[3]?e[3]+' km/s':'speed not measured')+(e[4]?' · '+e[4]:'');ol.appendChild(li);}frag.appendChild(ol);
   sc=E.length+' CMEs catalogued '+cat.months[0]+' to '+cat.months[cat.months.length-1]+', '+halo.length+' full halos (can be Earth-directed), fastest '+fast[3]+' km/s on '+fast[0].slice(0,10);
   const p=document.createElement('p');p.textContent=sc+'. The catalog is compiled by hand and lags by months; recent CMEs appear here later.';frag.appendChild(p);}
  panel.replaceChildren(frag);
  stat('Coronal mass ejections · forecast: '+sl+' (NOAA SWPC WSA-Enlil, live) · observed: '+(sc||'catalog unavailable')+' (SOHO/LASCO CME catalog, CDAW: NASA, CUA, NRL) · no API key used');}
 catch(e){window.EarthStatus?.fail('cme-status','Coronal mass ejections','SWPC WSA-Enlil / CDAW catalog',e);}
 finally{busy=false;}
}
function sync(C,viewer,on){void render();}
window.EarthCme={sync,detect:arrivals,arrivals:()=>Array.isArray(live)?arrivals(live):null,catalog:()=>cat};
})();
