/* Atmospheric CO2 from NOAA Global Monitoring Laboratory (gml.noaa.gov, open CSV, CORS *, US public domain):
   Mauna Loa monthly means since 1958 (with the seasonally adjusted series) and the NOAA global marine surface monthly
   mean since 1979. Panel over the globe with the curves, a hover readout and the latest values; the status line
   gives the latest month, the change from a year earlier and the source. Observed (in situ / flask network). */
(function(){
'use strict';
const GML='https://gml.noaa.gov/webdata/ccgg/trends/co2/';
const NS='http://www.w3.org/2000/svg';
let dataP=null,panel=null;
const csv=t=>t.split('\n').filter(l=>l&&!l.startsWith('#')&&/^\d/.test(l)).map(l=>l.split(',').map(Number));
async function load(){
 if(dataP)return dataP;
 const o={credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(30000)};
 dataP=Promise.all([fetch(GML+'co2_mm_mlo.csv',o),fetch(GML+'co2_mm_gl.csv',{...o,signal:AbortSignal.timeout(30000)})])
  .then(async([a,b])=>{if(!a.ok||!b.ok)throw Error('HTTP '+a.status+'/'+b.status);
   const mlo=csv(await a.text()).filter(r=>r[3]>0).map(r=>({y:r[0],m:r[1],t:r[2],v:r[3],d:r[4]}));
   const gl=csv(await b.text()).filter(r=>r[3]>0).map(r=>({y:r[0],m:r[1],t:r[2],v:r[3],d:r[5]}));
   if(mlo.length<600||gl.length<400)throw Error('series too short');
   return {mlo,gl,at:new Date()};})
  .catch(e=>{dataP=null;throw e;});
 return dataP;
}
const el=(tag,a,p,txt)=>{const n=document.createElementNS(NS,tag);for(const k in a)n.setAttribute(k,a[k]);if(txt!=null)n.textContent=txt;if(p)p.appendChild(n);return n;};
const ym=r=>r.y+'-'+String(r.m).padStart(2,'0');
const yoy=(s,r)=>{const p=s.find(x=>x.y===r.y-1&&x.m===r.m);return p?r.v-p.v:null;};
function build(d){
 const p=document.createElement('section');p.className='prem-panel co2-panel';p.setAttribute('aria-label','Atmospheric CO2 (NOAA GML)');
 const head=document.createElement('header');const h=document.createElement('strong');h.textContent='Atmospheric CO₂ · NOAA GML';head.appendChild(h);
 const x=document.createElement('button');x.type='button';x.textContent='×';x.setAttribute('aria-label','Close CO2 panel');x.onclick=()=>window.EarthLayerControl?.set('co2',false);head.appendChild(x);p.appendChild(head);
 const W=460,H=250,X0=40,X1=450,Y0=14,Y1=222,t0=1958,t1=Math.ceil(d.mlo.at(-1).t),v0=310,v1=Math.ceil((Math.max(...d.mlo.map(r=>r.v))+5)/10)*10;
 const sx=t=>X0+(X1-X0)*(t-t0)/(t1-t0),sy=v=>Y1-(Y1-Y0)*(v-v0)/(v1-v0);
 const svg=el('svg',{viewBox:`0 0 ${W} ${H}`,width:W,height:H,role:'img'},p);
 el('rect',{x:X0,y:Y0,width:X1-X0,height:Y1-Y0,fill:'#0c1420',stroke:'#4a5a70'},svg);
 for(let v=320;v<=v1;v+=20){el('line',{x1:X0,x2:X1,y1:sy(v),y2:sy(v),stroke:'#223044'},svg);el('text',{x:X0-4,y:sy(v)+3,'font-size':8,fill:'#9fb0c8','text-anchor':'end'},svg,v);}
 for(let t=1960;t<=t1;t+=10)el('text',{x:sx(t),y:Y1+11,'font-size':8,fill:'#9fb0c8','text-anchor':'middle'},svg,t);
 el('text',{x:X0+2,y:Y0-4,'font-size':8,fill:'#9fb0c8'},svg,'ppm');
 const line=(s,k,col,w)=>el('polyline',{points:s.map(r=>sx(r.t).toFixed(1)+','+sy(r[k]).toFixed(1)).join(' '),fill:'none',stroke:col,'stroke-width':w},svg);
 line(d.mlo,'v','#ff7a6e',1);line(d.mlo,'d','#ffd24f',1.6);line(d.gl,'v','#5fb4ff',1);
 [['Mauna Loa monthly','#ff7a6e'],['Mauna Loa seasonally adjusted','#ffd24f'],['Global marine surface','#5fb4ff']].forEach(([t,c],i)=>el('text',{x:X0+6,y:Y0+12+i*11,'font-size':9,fill:c},svg,t));
 const cur=el('line',{x1:X0,x2:X0,y1:Y0,y2:Y1,stroke:'#fff','stroke-width':.8,visibility:'hidden'},svg);
 const read=document.createElement('p');read.className='prem-read';const L=d.mlo.at(-1),G=d.gl.at(-1);
 const base=()=>`Latest: Mauna Loa ${L.v.toFixed(2)} ppm (${ym(L)}, ${yoy(d.mlo,L)!=null?(yoy(d.mlo,L)>=0?'+':'')+yoy(d.mlo,L).toFixed(2)+' ppm on a year earlier':'no year-earlier value'}) · global ${G.v.toFixed(2)} ppm (${ym(G)}). Move over the chart to read a month.`;
 read.textContent=base();p.appendChild(read);
 svg.addEventListener('pointermove',e=>{const b=svg.getBoundingClientRect(),xx=(e.clientX-b.left)*W/b.width;if(xx<X0||xx>X1)return;const t=t0+(xx-X0)/(X1-X0)*(t1-t0);
  const m=d.mlo.reduce((a,r)=>Math.abs(r.t-t)<Math.abs(a.t-t)?r:a),g=d.gl.reduce((a,r)=>Math.abs(r.t-t)<Math.abs(a.t-t)?r:a);
  cur.setAttribute('x1',sx(m.t));cur.setAttribute('x2',sx(m.t));cur.setAttribute('visibility','visible');
  read.textContent=`${ym(m)}: Mauna Loa ${m.v.toFixed(2)} ppm (seasonally adjusted ${m.d.toFixed(2)})`+(Math.abs(g.t-m.t)<.05?` · global ${g.v.toFixed(2)} ppm`:' · global series starts 1979');});
 svg.addEventListener('pointerleave',()=>{cur.setAttribute('visibility','hidden');read.textContent=base();});
 const src=document.createElement('p');src.className='prem-src';src.textContent='Source: NOAA Global Monitoring Laboratory — Mauna Loa (Scripps until 1974, NOAA since) and the global marine surface network. Observed monthly means; recent months are preliminary.';p.appendChild(src);
 return p;
}
async function sync(want){
 const stat=m=>window.EarthStatus?.set('co2-status',m);
 if(!want){panel?.remove();panel=null;stat('');return;}
 if(panel)return;
 stat('Atmospheric CO₂: loading the NOAA GML monthly series (gml.noaa.gov)…');
 try{const d=await load();if(panel||!window.EarthLayerControl?.isOn('co2'))return;panel=build(d);document.body.appendChild(panel);
  const L=d.mlo.at(-1),first=d.mlo[0],dy=yoy(d.mlo,L);
  stat('Atmospheric CO₂: Mauna Loa '+L.v.toFixed(2)+' ppm in '+ym(L)+(dy!=null?' ('+(dy>=0?'+':'')+dy.toFixed(2)+' ppm on a year earlier)':'')+', '+(L.v-first.v).toFixed(1)+' ppm above '+ym(first)+' · global mean '+d.gl.at(-1).v.toFixed(2)+' ppm ('+ym(d.gl.at(-1))+') · NOAA GML · observed, recent months preliminary');}
 catch(e){window.EarthStatus?.fail('co2-status','Atmospheric CO₂','NOAA GML (gml.noaa.gov)',e);}
}
window.EarthCO2={sync,shown:()=>!!panel,latest:async()=>{const d=await load();return {mlo:d.mlo.at(-1),gl:d.gl.at(-1),n:d.mlo.length};}};
})();
