/* Ocean interior from the World Ocean Atlas 2023 (NOAA NCEI, public domain): annual objectively analysed 1 degree
   climatology at 10 standard depths (0 to 5000 m), bundled in assets/data/earth/woa/. 'woatemp' sea water
   temperature (decadal average 1955-2022, -2..30 deg C), 'woaoxygen' dissolved oxygen (all years, 0..350 umol/kg).
   A panel chooses the depth; a click reports the value at that depth and the profile through all 10 depths.
   Climatology (long-term mean), not current conditions; no data where the sea floor is shallower than the depth. */
(function(){
'use strict';
const B='assets/data/earth/woa/';
const metaP={};const grids={},layers={},busy={};
const FILE=k=>k.startsWith('glodap')?'glodap.json':'woa23.json';let depth=500,panel=null,ctx=null;
const meta=(k='woatemp')=>{const f=FILE(k);return metaP[f]||(metaP[f]=fetch(B+f,{signal:AbortSignal.timeout(20000)}).then(r=>{if(!r.ok)throw Error('ocean '+r.status);return r.json();}).catch(e=>{metaP[f]=null;throw e;}));};
const grid=k=>grids[k]||(grids[k]=fetch(B+k+'.i16',{signal:AbortSignal.timeout(60000)}).then(r=>{if(!r.ok)throw Error('woa grid '+r.status);return r.arrayBuffer();}).then(b=>new Int16Array(b)).catch(e=>{grids[k]=null;throw e;}));
const KEYS=['woatemp','woaoxygen','glodapph'];
const NAME={woatemp:'Temperature at depth',woaoxygen:'Dissolved oxygen',glodapph:'Ocean pH'};
async function one(C,viewer,k,want,force){
 const stat=m=>window.EarthStatus?.set(k+'-status',m);
 const drop=()=>{if(layers[k]){viewer.imageryLayers.remove(layers[k],true);layers[k]=null;viewer.scene.requestRender();}};
 if(!want){drop();stat('');return;}
 if(busy[k]||(layers[k]&&!force))return;busy[k]=true;
 try{const m=await meta(k),v=m.vars[k],g=m.grid;if(!window.EarthLayerControl?.isOn(k))return;
  drop();layers[k]=viewer.imageryLayers.addImageryProvider(new C.SingleTileImageryProvider({url:B+k+'-'+depth+'.png',tileWidth:g.nlon,tileHeight:g.nlat,rectangle:C.Rectangle.fromDegrees(-180,-90,180,90)}));
  const s=v.stats[depth];
  const dp=k==='glodapph'?3:1,u=v.unit?' '+v.unit:'';
  stat((k==='glodapph'?'GLODAPv2.2016b ':'World Ocean Atlas 2023 ')+v.name+' at '+depth+' m: '+s.min.toFixed(dp)+' to '+s.max.toFixed(dp)+u+' over '+s.ocean_cells+' ocean cells · colour '+v.range[0]+' → '+v.range[1]+u+(k==='glodapph'?' · mapped climatology normalised to 2002 (open-ocean surface pH has fallen by 0.016–0.019 per decade since the late 1980s, IPCC AR6 WG1 ch. 2), 1° grid · GLODAP / NOAA NCEI':' · annual climatology (long-term mean), 1° grid · NOAA NCEI'));
  viewer.scene.requestRender();}
 catch(e){window.EarthStatus?.fail(k+'-status',NAME[k],k==='glodapph'?'GLODAPv2.2016b files':'World Ocean Atlas 2023 files',e);}
 finally{busy[k]=false;}
}
function showPanel(on){
 if(!on){panel?.remove();panel=null;return;}
 if(panel)return;
 const p=document.createElement('section');p.className='ev-panel woa-panel';
 const h=document.createElement('strong');h.textContent='Ocean depth';p.appendChild(h);
 const row=document.createElement('div');row.className='ev-row';const l=document.createElement('label');l.textContent='Depth ';const s=document.createElement('select');
 for(const d of [0,50,100,200,500,1000,2000,3000,4000,5000]){const o=document.createElement('option');o.value=d;o.textContent=d+' m';if(d===depth)o.selected=true;s.appendChild(o);}
 s.onchange=()=>{depth=Number(s.value);if(ctx)for(const k of KEYS)void one(ctx.C,ctx.viewer,k,window.EarthLayerControl?.isOn(k),true);};
 l.appendChild(s);row.appendChild(l);p.appendChild(row);document.body.appendChild(p);panel=p;
}
async function at(k,lat,lon){
 const [m,a]=await Promise.all([meta(k),grid(k)]),v=m.vars[k],g=m.grid;
 const i=Math.max(0,Math.min(g.nlat-1,Math.round(g.lat0-lat))),j=((Math.round(lon-g.lon0)%g.nlon)+g.nlon)%g.nlon,n=g.nlat*g.nlon;
 const profile=v.depths.map((d,q)=>{const x=a[q*n+i*g.nlon+j];return [d,x===-32768?null:+(x*v.scale).toFixed(2)];});
 const out={depth,value:profile.find(p=>p[0]===depth)[1],profile,unit:v.unit,name:v.name,cell:[g.lat0-i,g.lon0+j]};
 if(k==='glodapph'){const o=await grid('glodapomega'),q=v.depths.indexOf(depth),x=o[q*n+i*g.nlon+j];out.omega=x===-32768?null:+(x*0.001).toFixed(2);}
 return out;
}
window.EarthWoa={sync(C,viewer,on){ctx={C,viewer};showPanel(KEYS.some(on));for(const k of KEYS)void one(C,viewer,k,on(k));},at,
 setDepth(d){depth=d;if(ctx)for(const k of KEYS)void one(ctx.C,ctx.viewer,k,window.EarthLayerControl?.isOn(k),true);},shown:k=>!!layers[k]};
})();
