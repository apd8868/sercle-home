/* NASA GIBS IMERG: observed precipitation estimates, queried at a conservative
   latency. Failed or transparent responses are never replaced with invented rain. */
(function(){
'use strict';
let image=null, stamp=null, revision=0, busy=false, template=null, retries=0;
const LAYER='IMERG_Precipitation_Rate_30min';
const WMTS='https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/';
// Newest half-hour IMERG early-run slot GIBS has (typically 5-7 h behind real time). Only on the
// Earth page, whose CSP allows this request; the homepage keeps the conservative fixed latency.
async function newest(){
 if(!document.querySelector('.rain-status'))return null;
 const day=d=>d.toISOString().slice(0,10),now=new Date();
 const r=await fetch(WMTS+'1.0.0/'+LAYER+'/default/GoogleMapsCompatible_Level6/all/'+day(new Date(now-86400000))+'T00:00:00Z--'+day(now)+'T23:59:59Z.xml',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});
 if(!r.ok)return null;
 const last=[...(await r.text()).matchAll(/<Domain>([^<]+)<\/Domain>/g)].flatMap(m=>m[1].split(',')).map(s=>s.split('/')[1]).filter(Boolean).sort().pop();
 return last&&/T\d\d:\d\d/.test(last)?last.replace(/\.\d+Z$/,'Z'):null;
}
const getStatus=()=>document.querySelectorAll('.rain-status');
function status(message){getStatus().forEach(el=>{el.textContent=message;});}
function loadImage(time){
 return new Promise((resolve,reject)=>{
  const image=new Image();image.crossOrigin='anonymous';image.referrerPolicy='no-referrer';
  const timeout=setTimeout(()=>{image.onload=null;image.onerror=null;reject(Error('weather timeout'));},20000);
  image.onload=()=>{clearTimeout(timeout);resolve(image);};
  image.onerror=()=>{clearTimeout(timeout);reject(Error('weather unavailable'));};
  const params=new URLSearchParams({SERVICE:'WMS',VERSION:'1.1.1',REQUEST:'GetMap',LAYERS:'IMERG_Precipitation_Rate_30min',STYLES:'',SRS:'EPSG:4326',BBOX:'-180,-90,180,90',WIDTH:'1024',HEIGHT:'512',FORMAT:'image/png',TRANSPARENT:'TRUE',TIME:time});
  image.src='https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?'+params;
 });
}
async function update(){
 if(busy||document.hidden)return;busy=true;
 let time=new Date(Math.floor((Date.now()-6*3600000)/1800000)*1800000).toISOString().replace('.000','');
 try{
  time=(await newest().catch(()=>null))||time;
  if(time===stamp)return;
  const candidate=await loadImage(time);
  // Confirm actual readable pixels and nonempty precip imagery.
  const c=document.createElement('canvas');c.width=128;c.height=64;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(candidate,0,0,128,64);
  const pixels=ctx.getImageData(0,0,128,64).data;let colorful=0;
  for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]>20&&Math.max(pixels[i],pixels[i+1],pixels[i+2])-Math.min(pixels[i],pixels[i+1],pixels[i+2])>12)colorful++;
  if(colorful<5)throw Error('no precip pixels');
  image=candidate;stamp=time;template=WMTS+LAYER+'/default/'+time+'/GoogleMapsCompatible_Level6/{z}/{y}/{x}.png';revision++;
  const hours=Math.max(0,Math.round((Date.now()-Date.parse(time))/3600000));
  status('NASA IMERG · '+time.slice(0,16).replace('T',' ')+' UTC'+(Number.isFinite(hours)?' · '+hours+' h ago':''));
 retries=0;
 }catch(_){if(!image)status('Precipitation data unavailable');
  // A slow or failed GIBS response is retried after 1, 2, 4 and 8 minutes, not left for 30.
  if(retries<4)setTimeout(()=>void update(),60000*2**retries++);}
 finally{busy=false;}
}
window.EarthWeather={get:()=>({image,revision,stamp,template})};update();setInterval(update,1800000);
})();
