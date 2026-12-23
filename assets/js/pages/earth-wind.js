/* NOAA GFS 10 m model wind, sampled on a 12° grid. Never substitute invented winds. */
(function(){
'use strict';
let rows=[],stamp=null,revision=0,busy=false;
const status=msg=>document.querySelectorAll('.wind-status').forEach(el=>el.textContent=msg);
async function update(){
 if(busy||document.hidden)return;busy=true;
 const time=new Date(Math.floor(Date.now()/10800000)*10800000).toISOString().replace('.000','');
 try{
  if(stamp===time)return;
  const range='[('+time+')][(72):24:(-72)][(0):24:(359.5)]';
  const url='https://upwell.pfeg.noaa.gov/erddap/griddap/ncep_global.json?'+'ugrd10m'+range+',vgrd10m'+range;
  const response=await fetch(url,{signal:AbortSignal.timeout(20000),credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error('wind HTTP '+response.status);
  const table=(await response.json()).table;
  if(table.columnNames.join(',')!=='time,latitude,longitude,ugrd10m,vgrd10m'||table.columnUnits.join(',')!=='UTC,degrees_north,degrees_east,m s-1,m s-1')throw Error('wind schema');
  const valid=table.rows.filter(([t,lat,lon,u,v])=>t===time&&[lat,lon,u,v].every(Number.isFinite)&&Math.abs(lat)<=72&&lon>=0&&lon<360&&Math.hypot(u,v)<120);
  if(valid.length<250)throw Error('wind incomplete');
  rows=valid.map(([,lat,lon,u,v])=>({lat,lon:lon>180?lon-360:lon,u,v}));stamp=time;revision++;
  status('NOAA GFS · '+time.slice(0,16).replace('T',' ')+' UTC');
  document.dispatchEvent(new Event('earth-wind-change'));
 }catch(_){if(rows.length)status('NOAA GFS · '+stamp.slice(0,16).replace('T',' ')+' UTC · last available');else status('Wind data unavailable');}
 finally{busy=false;}
}
window.EarthWind={get:()=>({rows,stamp,revision})};
update();setInterval(update,1800000);
})();
