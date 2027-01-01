/* Precipitation anomaly from GPCP v2.3 monthly precipitation (NOAA NCEI Climate Data Record, public domain; merged
   satellite and rain-gauge analysis, 2.5 deg). Anomaly = month minus the mean of the same calendar month 1991-2020,
   in mm/day, for the latest 12 months published (bundled in assets/data/earth/gpcp/, built by build_gpcp.py).
   Brown drier, green wetter than normal, -4..+4 mm/day. A panel chooses the month; a click gives the value, the
   anomaly and the 1991-2020 mean for that cell. GPCP is released about three months after the month ends. */
(function(){
'use strict';
const B='assets/data/earth/gpcp/';
let metaP=null,gridP=null,layer=null,busy=false,month=null,panel=null,ctx=null;
const meta=()=>metaP||(metaP=fetch(B+'gpcp.json',{signal:AbortSignal.timeout(20000)}).then(r=>{if(!r.ok)throw Error('gpcp '+r.status);return r.json();}).catch(e=>{metaP=null;throw e;}));
const grid=()=>gridP||(gridP=fetch(B+'gpcp.i16',{signal:AbortSignal.timeout(30000)}).then(r=>{if(!r.ok)throw Error('gpcp grid '+r.status);return r.arrayBuffer();}).then(b=>new Int16Array(b)).catch(e=>{gridP=null;throw e;}));
async function draw(C,viewer,force){
 const stat=m=>window.EarthStatus?.set('precipanom-status',m);
 if(busy||(layer&&!force))return;busy=true;
 try{const m=await meta();if(!window.EarthLayerControl?.isOn('precipanom'))return;
  const info=m.months.find(x=>x.month===month)||m.months[m.months.length-1];month=info.month;
  if(layer)viewer.imageryLayers.remove(layer,true);
  layer=viewer.imageryLayers.addImageryProvider(new C.SingleTileImageryProvider({url:B+'gpcp-'+month.replace('-','')+'.png',tileWidth:m.grid.nlon,tileHeight:m.grid.nlat,rectangle:C.Rectangle.fromDegrees(-180,-90,180,90)}));
  stat('Precipitation anomaly '+month+': '+info.min+' to +'+info.max+' mm/day against the 1991–2020 mean for that month; global mean '+(info.global_mean_anomaly>=0?'+':'')+info.global_mean_anomaly+' mm/day · brown drier, green wetter, ±4 mm/day, near-normal transparent · GPCP v2.3 monthly, 2.5° · NOAA NCEI Climate Data Record');
  showPanel(m);viewer.scene.requestRender();}
 catch(e){window.EarthStatus?.fail('precipanom-status','Precipitation anomaly','GPCP v2.3 files',e);}
 finally{busy=false;}
}
function showPanel(m){
 if(panel)return;
 const p=document.createElement('section');p.className='ev-panel gpcp-panel';
 const h=document.createElement('strong');h.textContent='Precipitation anomaly (GPCP)';p.appendChild(h);
 const row=document.createElement('div');row.className='ev-row';const l=document.createElement('label');l.textContent='Month ';const s=document.createElement('select');
 for(const x of m.months){const o=document.createElement('option');o.value=x.month;o.textContent=x.month;if(x.month===month)o.selected=true;s.appendChild(o);}
 s.onchange=()=>{month=s.value;if(ctx)void draw(ctx.C,ctx.viewer,true);};
 l.appendChild(s);row.appendChild(l);p.appendChild(row);document.body.appendChild(p);panel=p;
}
function sync(C,viewer,want){
 ctx={C,viewer};
 if(!want){if(layer){viewer.imageryLayers.remove(layer,true);layer=null;viewer.scene.requestRender();}panel?.remove();panel=null;window.EarthStatus?.set('precipanom-status','');return;}
 void draw(C,viewer,false);
}
async function at(lat,lon){
 const [m,a]=await Promise.all([meta(),grid()]),g=m.grid,k=m.months.findIndex(x=>x.month===month),kk=k<0?m.months.length-1:k;
 const i=Math.max(0,Math.min(g.nlat-1,Math.round((g.lat0-lat)/g.res))),j=((Math.round((lon-g.lon0)/g.res)%g.nlon)+g.nlon)%g.nlon,n=g.nlat*g.nlon;
 const v=a[(kk*2)*n+i*g.nlon+j],an=a[(kk*2+1)*n+i*g.nlon+j];
 if(v===-32768||an===-32768)return {month:m.months[kk].month,value:null};
 const val=v/100,ano=an/100,mean=val-ano;
 return {month:m.months[kk].month,value:+val.toFixed(2),anomaly:+ano.toFixed(2),mean:+mean.toFixed(2),percent:mean>=0.5?Math.round(ano/mean*100):null,cell:[g.lat0-i*g.res,g.lon0+j*g.res]};
}
// All bundled months at one cell (for dataset comparison in the Research Lab).
async function series(lat,lon){
 const [m,a]=await Promise.all([meta(),grid()]),g=m.grid,n=g.nlat*g.nlon;
 const i=Math.max(0,Math.min(g.nlat-1,Math.round((g.lat0-lat)/g.res))),j=((Math.round((lon-g.lon0)/g.res)%g.nlon)+g.nlon)%g.nlon;
 return {cell:[g.lat0-i*g.res,g.lon0+j*g.res],res:g.res,unit:m.unit,months:m.months.map((x,k)=>{const v=a[(k*2)*n+i*g.nlon+j];return [x.month,v===-32768?null:v/100];})};
}
window.EarthGpcp={sync,at,series,shown:()=>!!layer,setMonth(x){month=x;if(ctx)void draw(ctx.C,ctx.viewer,true);}};
})();
