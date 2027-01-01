/* Future Earth: IPCC AR6 WGI Figure SPM.8 series (CEDA, CC BY 4.0), bundled as assets/data/earth/future-ar6.json by
   build_ar6.py. Five scenario layers (SSP1-1.9 ... SSP5-8.5), each with its own status giving that scenario's values in
   the chosen year; four output layers, each with its own chart: temperature (global surface air temperature change vs
   1850-1900), sea level (global mean vs 1900, decadal, to 2100, plus the 2300 assessment), ice (September Arctic
   sea-ice area) and uncertainty (draws the published ranges: 5-95 % for temperature and sea ice, 17-83 % where
   published for sea level, and the SSP5-8.5 low-confidence upper values). Values are as published; a year between
   decadal sea-level values is linearly interpolated and says so. Scenarios are conditional, not forecasts. */
(function(){
'use strict';
// AR6 scenario colours (SSP1-2.6 lightened for the dark background; only the line colour changes).
const SC={ssp119:['SSP1-1.9','#00add0'],ssp126:['SSP1-2.6','#4f7fc4'],ssp245:['SSP2-4.5','#f79420'],ssp370:['SSP3-7.0','#e71d25'],ssp585:['SSP5-8.5','#b3262a']};
const OUT={futtemp:['Temperature anomaly','°C vs 1850–1900'],futsl:['Sea level change','m vs 1900'],futice:['September Arctic sea-ice area','million km²']};
const ALL=[...Object.keys(SC),...Object.keys(OUT),'futunc'];
let dataP=null,panel=null,year=2050,ctx=null;
const data=()=>dataP||(dataP=fetch('assets/data/earth/future-ar6.json',{signal:AbortSignal.timeout(20000)}).then(r=>{if(!r.ok)throw Error('future-ar6 '+r.status);return r.json();}).catch(e=>{dataP=null;throw e;}));
const isOn=k=>!!window.EarthLayerControl?.isOn(k);
const row=(S,y)=>S.find(r=>r[0]===y)||null;
// Sea level: decadal rows; columns named '<SSP> Central', '<SSP> 17%', '<SSP> 83%', 'SSP5-8.5 Low Confidence 83%/95%'.
function sl(j,name,y,what){
 const c=j.sl.cols.indexOf(name+' '+what);if(c<0)return null;const R=j.sl.rows;
 if(y<R[0][0]||y>R[R.length-1][0])return null;
 for(let i=1;i<R.length;i++)if(y<=R[i][0]){const a=R[i-1],b=R[i];return a[c+1]+(b[c+1]-a[c+1])*(y-a[0])/(b[0]-a[0]);}
 return R[0][c+1];
}
const f=(v,d)=>v==null?'unavailable':(+v).toFixed(d);
const sgn=(v,d)=>v==null?'unavailable':(v>=0?'+':'')+(+v).toFixed(d);
function values(j,k,y){
 const n=SC[k][0],t=row(j.tas[k],y),i=row(j.sia[k],y),p=row(j.ph[k],y);
 return {t,i,p,slc:sl(j,n,y,'Central'),sllo:sl(j,n,y,'17%'),slhi:sl(j,n,y,'83%'),interp:y%10!==0};
}
function chart(j,key,picked,unc){
 const NS='http://www.w3.org/2000/svg',W=400,H=118,L=38,R=8,T=8,B=18,y0=1950,y1=2100,X=y=>L+(y-y0)/(y1-y0)*(W-L-R);
 const rng={futtemp:[-0.5,6],futsl:[0,2.5],futice:[0,10]}[key];const Y=v=>T+(1-(v-rng[0])/(rng[1]-rng[0]))*(H-T-B);
 const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 '+W+' '+H);s.setAttribute('width',String(W));s.setAttribute('height',String(H));
 const el=(n,a,t)=>{const e=document.createElementNS(NS,n);for(const q in a)e.setAttribute(q,a[q]);if(t)e.textContent=t;s.appendChild(e);return e;};
 const ticks={futtemp:[0,2,4,6],futsl:[0,0.5,1,1.5,2,2.5],futice:[0,2,4,6,8,10]}[key];
 for(const v of ticks){el('line',{x1:L,x2:W-R,y1:Y(v),y2:Y(v),stroke:'#2a3342'});el('text',{x:2,y:Y(v)+3,fill:'#9aa4b2','font-size':9},String(v));}
 for(const y of [1950,2000,2050,2100])el('text',{x:X(y),y:H-4,fill:'#9aa4b2','font-size':9,'text-anchor':'middle'},String(y));
 const band=(rows,lo,hi,col,op,dash)=>{if(!rows.length)return;const pts=rows.map(r=>X(r[0])+','+Y(Math.max(rng[0],Math.min(rng[1],r[lo])))).concat(rows.slice().reverse().map(r=>X(r[0])+','+Y(Math.max(rng[0],Math.min(rng[1],r[hi])))));el('polygon',{points:pts.join(' '),fill:col,'fill-opacity':op,stroke:dash?col:'none','stroke-dasharray':dash||''});};
 const line=(rows,c,col,w,dash)=>el('polyline',{points:rows.map(r=>X(r[0])+','+Y(Math.max(rng[0],Math.min(rng[1],r[c])))).join(' '),fill:'none',stroke:col,'stroke-width':w,'stroke-dasharray':dash||''});
 if(key==='futsl'){
  line(j.slobs,2,'#cfd6df',1.4);
  for(const k of picked){const n=SC[k][0],col=SC[k][1],cols=j.sl.cols,ci=cols.indexOf(n+' Central');const rows=j.sl.rows.map(r=>[r[0],r[ci+1]]);
   if(unc){const lo=cols.indexOf(n+' 17%'),hi=cols.indexOf(n+' 83%');if(lo>=0&&hi>=0)band(j.sl.rows.map(r=>[r[0],r[lo+1],r[hi+1]]),1,2,col,.25);
    if(k==='ssp585'){const a=cols.indexOf('SSP5-8.5 Low Confidence 83%'),b=cols.indexOf('SSP5-8.5 Low Confidence 95%');line(j.sl.rows.map(r=>[r[0],r[a+1]]),1,col,1,'3 2');line(j.sl.rows.map(r=>[r[0],r[b+1]]),1,col,1,'1 2');}}
   line(rows,1,col,1.8);}
 }else{
  const v=key==='futtemp'?'tas':'sia';
  if(unc)band(j[v].hist,1,3,'#cfd6df',.18);line(j[v].hist,2,'#cfd6df',1.4);
  for(const k of picked){if(unc)band(j[v][k],1,3,SC[k][1],.2);line(j[v][k],2,SC[k][1],1.8);}
 }
 el('line',{x1:X(year),x2:X(year),y1:T,y2:H-B,stroke:'#ffd166','stroke-width':1.5});
 return s;
}
async function render(){
 const picked=Object.keys(SC).filter(isOn),outs=Object.keys(OUT).filter(isOn),unc=isOn('futunc');
 const any=picked.length||outs.length||unc;
 for(const k of ALL)if(!isOn(k))window.EarthStatus?.set(k+'-status','');
 if(!any){panel?.remove();panel=null;return;}
 let j;try{j=await data();}catch(e){for(const k of ALL)if(isOn(k))window.EarthStatus?.fail(k+'-status','IPCC AR6 scenarios','future-ar6.json',e);return;}
 if(!panel){panel=document.createElement('section');panel.className='prem-panel fut-panel';
  const h=document.createElement('strong');h.textContent='IPCC AR6 scenarios (WGI SPM.8)';
  const lab=document.createElement('label');lab.className='fut-year';const sp=document.createElement('span');const r=document.createElement('input');
  r.type='range';r.min='2015';r.max='2100';r.step='1';r.value=String(year);r.setAttribute('aria-label','Projection year');
  r.addEventListener('input',()=>{year=+r.value;sp.textContent=String(year);void render();});sp.textContent=String(year);lab.append(r,sp);
  const body=document.createElement('div');body.className='fut-body';panel.append(h,lab,body);document.body.appendChild(panel);}
 const body=panel.querySelector('.fut-body');body.replaceChildren();
 if(!picked.length&&(outs.length||unc)){const p=document.createElement('p');p.textContent='Tick one or more SSP scenarios to draw their projections.';body.appendChild(p);}
 for(const key of outs){const t=document.createElement('p');t.className='fut-title';t.textContent=OUT[key][0]+' ('+OUT[key][1]+')';body.appendChild(t);body.appendChild(chart(j,key,picked,unc));
  const vals=picked.map(k=>{const v=values(j,k,year);return SC[k][0]+' '+(key==='futtemp'?sgn(v.t?.[2],2)+' °C'+(unc&&v.t?' ('+f(v.t[1],1)+'–'+f(v.t[3],1)+')':''):key==='futice'?f(v.i?.[2],2)+(unc&&v.i?' ('+f(v.i[1],2)+'–'+f(v.i[3],2)+')':''):sgn(v.slc,2)+' m'+(unc&&v.sllo!=null?' (likely '+f(v.sllo,2)+'–'+f(v.slhi,2)+')':''));});
  const p=document.createElement('p');p.textContent=year+': '+(vals.join(' · ')||'no scenario ticked')+(key==='futsl'&&year%10?' (between decadal values, interpolated)':'');body.appendChild(p);
  window.EarthStatus?.set(key+'-status',OUT[key][0]+' chart, '+year+', '+OUT[key][1]+': '+(vals.join(' · ')||'tick a scenario')+' · '+(key==='futtemp'?'1950–2014 historical, 2015–2099 projections':key==='futice'?'September, 1950–2014 historical, 2015–2099 projections':'observed 1950–2020 (gauges, then altimetry), decadal projections 2020–2100; 2300 assessed: SSP1-2.6 '+j.sl2300['SSP1-2.6 lower']+'–'+j.sl2300['SSP1-2.6 upper']+' m, SSP5-8.5 '+j.sl2300['SSP5-8.5 lower']+'–'+j.sl2300['SSP5-8.5 upper']+' m (low-confidence up to '+j.sl2300['SSP5-8.5 low confidence']+' m)')+' · IPCC AR6 WGI SPM.8 data, CEDA, CC BY 4.0');}
 for(const k of picked){const v=values(j,k,year);
  window.EarthStatus?.set(k+'-status',SC[k][0]+' in '+year+': global surface air temperature '+sgn(v.t?.[2],2)+' °C vs 1850–1900 (5–95 %: '+f(v.t?.[1],2)+' to '+f(v.t?.[3],2)+'), global mean sea level '+sgn(v.slc,2)+' m vs 1900'+(v.interp?' (interpolated)':'')+', September Arctic sea ice '+f(v.i?.[2],2)+' million km², ocean surface pH '+f(v.p?.[2],3)+' · conditional scenario, not a forecast · IPCC AR6 WGI SPM.8 data, CEDA, CC BY 4.0');}
 if(unc)window.EarthStatus?.set('futunc-status','Uncertainty shown: shaded 5–95 % ranges for temperature and sea ice, shaded 17–83 % (likely) ranges for sea level where AR6 publishes them (SSP1-2.6, SSP3-7.0), dashed SSP5-8.5 low-confidence 83 % and dotted 95 % values (ice-sheet processes). Ranges are as published in AR6 WGI SPM.8; none are computed here.');
}
function sync(C,viewer,on){ctx={C,viewer};void render();}
window.EarthFuture={sync,setYear:y=>{year=Math.max(2015,Math.min(2100,Math.round(y)));const r=panel?.querySelector('.fut-year input');if(r){r.value=String(year);panel.querySelector('.fut-year span').textContent=String(year);}return render();},year:()=>year,values:async(k,y)=>values(await data(),k,y)};
})();
