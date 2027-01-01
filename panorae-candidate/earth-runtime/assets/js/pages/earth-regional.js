/* Future Earth, regional CMIP6 projections (EARTH-PRO-001 P3.1). Keys: regtemp (near-surface air temperature change)
   and regprecip (precipitation change), each with its own globe map, status and chart.
   Data: IPCC WGI AR6 Atlas repository, regionally aggregated CMIP6 monthly means over the 58 AR6 reference regions
   (plus world), one run per model (30-35 models), land+sea. Bundled (build_regional.py). CC BY 4.0 (CMIP6 terms of use).
   Per model: anomaly vs 1995-2014 (temperature degC, precipitation % of baseline); then ensemble percentiles across
   models. This is the raw model spread, not the AR6 assessed (observationally constrained) range; W5E5 observations
   (1979-2016) are drawn for comparison and the baseline bias against W5E5 is reported. */
(function(){
'use strict';
const B='assets/data/earth/ar6/',NS='http://www.w3.org/2000/svg',SSPN={ssp126:'SSP1-2.6',ssp245:'SSP2-4.5',ssp370:'SSP3-7.0',ssp585:'SSP5-8.5'};
const SSPC={ssp126:'#1d9bd1',ssp245:'#f0b400',ssp370:'#e4572e',ssp585:'#9e1b32'},V={regtemp:'tas',regprecip:'pr'};
const Q=['5th','17th','median','83rd','95th'];
let meta=null,grid=null,polys=null,ctx=null,layer=null,layerKey=null,panel=null,prev=[],mapFor=null;
let ssp='ssp245',per=2,q=2,region='world',seq=0;
const isOn=k=>!!window.EarthLayerControl?.isOn(k);
const load=()=>meta&&grid&&polys?Promise.resolve():Promise.all([
 fetch(B+'regional.json').then(r=>{if(!r.ok)throw Error('regional.json '+r.status);return r.json();}),
 fetch(B+'regional.i16').then(r=>{if(!r.ok)throw Error('regional.i16 '+r.status);return r.arrayBuffer();}),
 fetch(B+'regions.json').then(r=>{if(!r.ok)throw Error('regions.json '+r.status);return r.json();})]).then(([m,a,p])=>{meta=m;grid=new Int16Array(a);polys=p.polygons;});
// annual percentile p (0..2 = 10/50/90) for variable v, block b (-1 historical, 0..3 SSP), year y, region index r
function ann(v,b,p,y,r){const R=meta.regions.length,hb=3*165*R,sb=3*86*R,off=(v==='tas'?0:hb+4*sb)+(b<0?0:hb+b*sb),ny=b<0?165:86,y0=b<0?1850:2015;
 const k=y-y0;if(k<0||k>=ny)return null;const x=grid[off+(p*ny+k)*R+r];return x===-32768?null:x/meta.scale[v];}
function inRing(x,y,ring){let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [xi,yi]=ring[i],[xj,yj]=ring[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;}
function regionAt(lat,lon){for(const id in polys)if(polys[id].some(r=>inRing(lon,lat,r)))return id;return null;}
const idx=id=>meta.regions.findIndex(r=>r.id===id);
function colour(v,x){if(x==null)return 'rgba(0,0,0,0)';
 if(v==='tas'){const t=Math.max(0,Math.min(1,x/8));const s=[[255,255,204],[254,217,118],[253,141,60],[227,26,28],[128,0,38],[60,0,20]];const f=t*(s.length-1),i=Math.min(s.length-2,Math.floor(f)),u=f-i;return 'rgba('+s[i].map((c,k)=>Math.round(c+(s[i+1][k]-c)*u)).join(',')+',0.78)';}
 const t=Math.max(-1,Math.min(1,x/40));return t<0?'rgba('+Math.round(140+115*(1+t))+','+Math.round(81+174*(1+t))+','+Math.round(10+245*(1+t))+',0.78)':'rgba('+Math.round(255-255*t)+','+Math.round(255-155*t)+','+Math.round(255-155*t)+',0.78)';}
function periodVal(v,id){const i=idx(id);return meta.table[v][ssp][per].q[q][i];}
function drawMap(key){const {C,viewer}=ctx;const v=V[key],W=1440,H=720,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
 for(const id in polys){g.fillStyle=colour(v,periodVal(v,id));for(const ring of polys[id]){g.beginPath();ring.forEach(([x,y],k)=>{const px=(x+180)/360*W,py=(90-y)/180*H;k?g.lineTo(px,py):g.moveTo(px,py);});g.closePath();g.fill();g.strokeStyle='rgba(20,20,20,0.55)';g.lineWidth=1;g.stroke();}}
 const old=layer;layer=viewer.imageryLayers.addImageryProvider(new C.SingleTileImageryProvider({url:cv.toDataURL('image/png'),tileWidth:W,tileHeight:H,rectangle:C.Rectangle.fromDegrees(-180,-90,180,90)}));if(old)viewer.imageryLayers.remove(old,true);layerKey=key;viewer.scene.requestRender();}
function clearMap(){if(layer&&ctx)ctx.viewer.imageryLayers.remove(layer,true);layer=null;layerKey=null;ctx?.viewer.scene.requestRender();}
const sg=(x,d)=>x==null?'unavailable':(x>=0?'+':'')+x.toFixed(d);
function chart(v){const i=idx(region),W=420,H=150,l=36,r=8,T=8,Bm=18,X=y=>l+(y-1850)/(2100-1850)*(W-l-r);
 let lo=Infinity,hi=-Infinity;const push=x=>{if(x!=null){lo=Math.min(lo,x);hi=Math.max(hi,x);}};
 for(let y=1850;y<=2014;y++){push(ann(v,-1,0,y,i));push(ann(v,-1,2,y,i));}for(let b=0;b<4;b++)for(let y=2015;y<=2100;y++){push(ann(v,b,0,y,i));push(ann(v,b,2,y,i));}
 const Y=x=>T+(1-(x-lo)/((hi-lo)||1))*(H-T-Bm),s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 '+W+' '+H);s.setAttribute('width',String(W));s.setAttribute('height',String(H));
 const add=(n,a,t)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(t)e.textContent=t;s.appendChild(e);return e;};
 add('rect',{x:X(1995),y:T,width:X(2014)-X(1995),height:H-T-Bm,fill:'#ffffff','fill-opacity':.07});add('line',{x1:l,x2:W-r,y1:Y(0),y2:Y(0),stroke:'#5a6b80','stroke-dasharray':'2 3'});
 const band=(b,y0,y1,col)=>{const up=[],dn=[],md=[];for(let y=y0;y<=y1;y++){const a=ann(v,b,0,y,i),m=ann(v,b,1,y,i),c=ann(v,b,2,y,i);if(a==null)continue;up.push(X(y)+','+Y(c));dn.unshift(X(y)+','+Y(a));md.push(X(y)+','+Y(m));}
  add('polygon',{points:up.concat(dn).join(' '),fill:col,'fill-opacity':.18});add('polyline',{points:md.join(' '),fill:'none',stroke:col,'stroke-width':1.4});};
 band(-1,1850,2014,'#aab4c0');meta.ssps.forEach((k,b)=>band(b,2015,2100,SSPC[k]));
 const o=meta.obs[v].map(row=>row[i]),oy=meta.obs.years[0];add('polyline',{points:o.map((x,k)=>X(oy+k)+','+Y(x)).join(' '),fill:'none',stroke:'#ffffff','stroke-width':1.2});
 const u=v==='tas'?' °C':' %';for(const x of [lo,0,hi])add('text',{x:2,y:Y(x)+3,fill:'#9aa4b2','font-size':9},(x>=0?'+':'')+x.toFixed(v==='tas'?1:0)+u);
 for(const y of [1850,1900,1950,2000,2050,2100])add('text',{x:X(y),y:H-4,fill:'#9aa4b2','font-size':9,'text-anchor':'middle'},String(y));
 return s;}
function text(v){const i=idx(region),R=meta.regions[i],t=meta.table[v],u=v==='tas'?' °C':' %',d=v==='tas'?2:1,pp=meta.periods[per];
 const rows=meta.ssps.map(k=>{const e=t[k][per];return SSPN[k]+' '+sg(e.q[2][i],d)+u+' (likely '+sg(e.q[1][i],d)+' to '+sg(e.q[3][i],d)+', very likely '+sg(e.q[0][i],d)+' to '+sg(e.q[4][i],d)+'; '+meta.models[v][k]+' models, '+e.agree[i]+' % agree on sign)';});
 const bm=meta.baseline_abs[v].model_median[i],bo=meta.baseline_abs[v].w5e5[i],bias=v==='tas'?sg(bm-bo,2)+' °C':sg((bm/bo-1)*100,0)+' %';
 return {head:R.name+' ('+R.id+', '+R.type.toLowerCase()+')',rows,period:pp[0]+'–'+pp[1],base:'1995–2014 mean: models (median) '+(v==='tas'?bm.toFixed(2)+' °C':bm.toFixed(2)+' mm/day')+', W5E5 observed '+(v==='tas'?bo.toFixed(2)+' °C':bo.toFixed(2)+' mm/day')+' → model bias '+bias};}
async function render(){
 const on=Object.keys(V).filter(isOn),my=++seq;
 for(const k of Object.keys(V))if(!isOn(k))window.EarthStatus?.set(k+'-status','');
 if(!on.length){clearMap();panel?.remove();panel=null;prev=[];return;}
 try{await load();}catch(e){for(const k of on)window.EarthStatus?.fail(k+'-status','Regional projections','IPCC AR6 Atlas CMIP6 (bundled)',e);return;}
 if(my!==seq)return;
 const added=on.filter(k=>!prev.includes(k));prev=on;if(added.length)mapFor=added[added.length-1];if(!on.includes(mapFor))mapFor=on[0];
 drawMap(mapFor);
 if(!panel){panel=document.createElement('section');panel.className='prem-panel reg-panel';document.body.appendChild(panel);}
 const f=document.createDocumentFragment(),h=document.createElement('strong');h.textContent='Regional projections · CMIP6 (IPCC AR6 Atlas)';f.appendChild(h);
 const bar=document.createElement('div');bar.className='rl-bar';
 const sel=(cls,opts,cur,fn)=>{const s=document.createElement('select');s.className=cls;opts.forEach(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;if(String(v)===String(cur))o.selected=true;s.appendChild(o);});s.addEventListener('change',()=>{fn(s.value);void render();});bar.appendChild(s);};
 sel('reg-ssp',meta.ssps.map(k=>[k,SSPN[k]]),ssp,x=>{ssp=x;});sel('reg-per',meta.periods.map((p,k)=>[k,p[0]+'–'+p[1]]),per,x=>{per=+x;});
 sel('reg-q',Q.map((t,k)=>[k,t+' percentile']),q,x=>{q=+x;});sel('reg-region',[['world','World (global mean)']].concat(meta.regions.filter(r=>r.id!=='world').map(r=>[r.id,r.name+' ('+r.id+')'])),region,x=>{region=x;});
 f.appendChild(bar);
 const mp=document.createElement('p');mp.className='reg-map';const mv=V[mapFor];
 mp.textContent='Globe: '+(mv==='tas'?'temperature':'precipitation')+' change, '+SSPN[ssp]+', '+meta.periods[per].join('–')+', '+Q[q]+' percentile of '+meta.models[mv][ssp]+' models, vs 1995–2014. Click a region on the globe or pick it above.';f.appendChild(mp);
 for(const k of on){const v=V[k],tx=text(v);const ti=document.createElement('p');ti.className='fut-title';ti.textContent=(v==='tas'?'Near-surface air temperature change (°C)':'Precipitation change (% of 1995–2014)')+' · '+tx.head;f.append(ti,chart(v));
  const p=document.createElement('p');p.textContent=tx.period+': '+tx.rows.join(' · ')+'. '+tx.base+'. Grey: historical runs (10–90 % band, median); colours: SSPs; white: W5E5 observations 1979–2016.';f.appendChild(p);
  window.EarthStatus?.set(k+'-status',(v==='tas'?'Regional temperature':'Regional precipitation')+' projections · '+tx.head+', '+tx.period+' vs 1995–2014: '+tx.rows.join('; ')+' · '+tx.base+' · globe: '+SSPN[ssp]+' '+Q[q]+' percentile · raw CMIP6 model spread (one run per model), not the AR6 assessed range · IPCC AR6 Atlas repository (Iturbide et al. 2022), CC BY 4.0');}
 if(region==='world'&&on.includes('regtemp')&&window.EarthFuture){const n=document.createElement('p');n.textContent='For the global mean, AR6 assessed (constrained) projections are in the scenario chart (SPM.8); raw CMIP6 medians here are warmer because several models have high climate sensitivity.';f.appendChild(n);}
 panel.replaceChildren(f);
}
async function at(lat,lon){await load();const id=regionAt(lat,lon);if(!id)return {region:null};region=id;void render();const i=idx(id),r=meta.regions[i];
 const o={region:id,name:r.name,ssp:SSPN[ssp],period:meta.periods[per].join('–')};for(const k of Object.keys(V))if(isOn(k)){const e=meta.table[V[k]][ssp][per];o[V[k]]={median:e.q[2][i],likely:[e.q[1][i],e.q[3][i]],n:meta.models[V[k]][ssp]};}return o;}
function sync(C,viewer,on){ctx={C,viewer};void render();}
window.EarthRegional={sync,at,state:()=>({ssp,per,q,region,mapFor}),set(o){if(o.ssp)ssp=o.ssp;if(o.per!=null)per=o.per;if(o.q!=null)q=o.q;if(o.region)region=o.region;return render();},check:(v,id)=>{if(!meta)return null;const i=idx(id),b=meta.ssps.indexOf(ssp);let a=0;for(let y=2081;y<=2100;y++)a+=ann(v,b,1,y,i);let c=0;for(let y=1995;y<=2014;y++)c+=ann(v,-1,1,y,i);return {annMean:a/20,periodMedian:meta.table[v][ssp][2].q[2][i],y2014:ann(v,-1,1,2014,i),y2015:ann(v,b,1,2015,i),base:c/20};},value:(v,id,s,p,qq)=>meta?meta.table[v][s][p].q[qq][idx(id)]:null,regionAt:(a,b)=>polys?regionAt(a,b):null};
})();
