/* One time axis for Panorae (EARTH-PRO-001 P3.3): the bottom timeline drives the globe runtime, and the runtime's
   own sliders move the timeline back. Deep time -> Earth History reconstructions (MERDITH2021 via GPlates, 0-1000 Ma;
   earlier times are stated as outside the model). Future climate -> IPCC AR6 scenario year (2015-2100). Future
   geology -> future continents (0-100 Myr extrapolation; beyond is stated). Future solar -> solar evolution (0-2 Gyr
   modelled here; beyond is stated). Historical -> observed global temperature of that year (NOAA GlobalTemp).
   On page load the timeline follows the module (defaults are kept); it pushes a time only after the user moves it. */
(function(){
'use strict';
const win=()=>document.querySelector('iframe[src*="earth-runtime"]')?.contentWindow||null;
const YNOW=()=>new Date().getUTCFullYear();
let touched=false,applied='',syncedFor='',seq=0,lastPage=null;
const fmtMa=ma=>ma>=1000?(ma/1000).toFixed(2)+' Ga':ma+' Ma';
function target(){
 if(timeMode==='deep')return {k:'ma',v:Math.round(4540*(1-time/100))};
 if(timeMode==='future'){if(centuryScale==='geology')return {k:'myr',v:time/100*250};if(centuryScale==='solar')return {k:'gyr',v:time/100*5};return {k:'year',v:YNOW()+Math.round(time/100*(2100-YNOW()))};}
 if(timeMode==='archive'){const y=parseInt(timeInfo().label,10);return Number.isFinite(y)?{k:'obs',v:y}:null;}   // the shell's own label, whatever script computes it
 return null;
}
const view=t=>{const n=document.getElementById('timeline-view');if(n)n.textContent=tr('Selected time: ','所选时间：')+timeInfo().label+' · '+t;};
async function apply(){
 if(page.id!==lastPage){lastPage=page.id;touched=false;applied='';}   // a page change never pushes the previous page's time
 const t=target(),w=win(),my=++seq;if(!t||!w)return;
 const key=page.id+'|'+t.k+'|'+t.v;
 let note=null;
 try{
  if(t.k==='ma'&&page.id==='earth-history'&&w.EarthHistory){const m=Math.min(1000,t.v);if(touched&&applied!==key)w.EarthHistory.setTime(m);
   note=t.v>1000?tr('Globe: plate reconstruction shown at 1000 Ma, the earliest in MERDITH2021; ','地球：显示 MERDITH2021 最早的 10 亿年前板块重建；')+fmtMa(t.v)+tr(' is outside the model (early-Earth events only).',' 超出模型范围（仅显示早期地球事件）。'):tr('Globe: plate reconstruction at ','地球：板块重建，')+fmtMa(Math.round(m/5)*5)+tr(' (MERDITH2021 via GPlates).','（MERDITH2021，经 GPlates）。');}
  else if(t.k==='year'&&page.id==='future-earth'&&w.EarthFuture){const y=Math.max(2015,Math.min(2100,t.v));if(touched&&applied!==key)w.EarthFuture.setYear(y);note=tr('Globe and charts: IPCC AR6 scenarios in ','地球与图表：IPCC AR6 情景，')+y+'.';}
  else if(t.k==='myr'&&page.id==='future-earth'&&w.EarthGeoFuture){const m=Math.min(100,Math.round(t.v));if(touched&&applied!==key)await w.EarthGeoFuture.setMyr(m);
   note=t.v>100?tr('Future continents are extrapolated to +100 Myr at most; ','未来大陆最多外推到 +1 亿年；')+'+'+Math.round(t.v)+tr(' Myr is beyond that (not drawn).',' 百万年超出此范围（不绘制）。'):tr('Future continents at +','未来大陆：+')+m+tr(' Myr (present plate motions extrapolated).',' 百万年（按当今板块运动外推）。');}
  else if(t.k==='gyr'&&page.id==='future-earth'&&w.EarthGeoFuture){const g=Math.min(2,+t.v.toFixed(2));if(touched&&applied!==key)await w.EarthGeoFuture.setAhead(g);
   note=t.v>2?tr('Solar evolution is modelled here to +2 Gyr; ','此处太阳演化模拟到 +20 亿年；')+'+'+t.v.toFixed(2)+tr(' Gyr is beyond that.',' 十亿年超出此范围。'):tr('Solar evolution at +','太阳演化：+')+g.toFixed(2)+tr(' Gyr (Gough 1981).',' 十亿年（Gough 1981）。');}
  else if(t.k==='obs'&&w.EarthFuture?.obs){const v=await w.EarthFuture.obs(t.v);note=v==null?tr('Observed global temperature for ','全球观测气温 ')+t.v+tr(': unavailable.','：无数据。'):tr('Observed global temperature ','全球观测气温 ')+t.v+': '+(v>=0?'+':'')+v.toFixed(2)+tr(' °C vs 1850–1900 (NOAA GlobalTemp).',' °C，相对 1850–1900（NOAA GlobalTemp）。');}
 }catch(e){note=tr('Time link unavailable: ','时间联动不可用：')+(e.message||e);}
 if(my!==seq)return;if(touched)applied=key;if(note)view(note);
 window.Earth4D.last={key,note};
}
// timeline -> runtime: wrap the shell's updateTime; only user actions arm pushing
const orig=window.updateTime;if(typeof orig==='function'){window.updateTime=function(){const r=orig.apply(this,arguments);void apply();return r;};}
const arm=()=>{touched=true;};
for(const id of ['range','prev-time','next-time','play','now','time-modes'])document.getElementById(id)?.addEventListener(id==='range'?'input':'click',arm,true);
document.getElementById('time-modes')?.addEventListener('change',arm,true);
// runtime -> timeline
function fromRuntime(){
 const w=win();if(!w)return false;
 if(page.id==='earth-history'&&timeMode==='deep'&&w.EarthHistory){const ma=w.EarthHistory.time();time=Math.max(0,Math.min(100,(1-ma/4540)*100));orig();void apply();return true;}
 if(page.id==='future-earth'&&w.EarthFuture){
  if(timeMode==='future'&&centuryScale==='climate'){const y=w.EarthFuture.year();time=Math.max(0,Math.min(100,(y-YNOW())/(2100-YNOW())*100));orig();void apply();return true;}
 }
 return false;
}
function hook(){const w=win();if(!w||w.__earth4d)return;const d=w.document;if(!d)return;w.__earth4d=true;
 d.addEventListener('change',e=>{if(e.target?.closest?.('.history-panel'))setTimeout(fromRuntime,250);},true);
 d.addEventListener('input',e=>{const p=e.target?.closest?.('.fut-panel,.fc-panel,.planet-panel');if(!p)return;
  if(p.classList.contains('fut-panel')&&timeMode==='future'&&centuryScale==='climate')setTimeout(fromRuntime,0);   // after the module's own listener
  else if(p.classList.contains('fc-panel')&&timeMode==='future'&&centuryScale==='geology'){time=Math.min(100,+e.target.value/250*100);orig();void apply();}
  else if(p.classList.contains('planet-panel')&&timeMode==='future'&&centuryScale==='solar'){time=Math.min(100,+e.target.value/5*100);orig();void apply();}},true);}
setInterval(()=>{hook();const w=win();const ready=w&&(page.id==='earth-history'?!!w.EarthHistory:page.id==='future-earth'?!!w.EarthFuture:!!w.EarthFuture);
 if(ready&&syncedFor!==page.id+'|'+timeMode){syncedFor=page.id+'|'+timeMode;touched=false;applied='';if(!fromRuntime())void apply();}},1000);
window.Earth4D={target,apply,last:null,arm};
})();
