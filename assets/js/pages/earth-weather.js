/* NASA GIBS IMERG: observed precipitation estimates, queried at a conservative
   latency. Failed or transparent responses are never replaced with invented rain. */
(function(){
'use strict';
let image=null, stamp=null, revision=0, busy=false;
const getStatus=()=>document.querySelectorAll('.rain-status');
function status(message){getStatus().forEach(el=>{el.textContent=message;});}
function loadImage(time){
 return new Promise((resolve,reject)=>{
  const image=new Image();image.crossOrigin='anonymous';image.referrerPolicy='no-referrer';
  const timeout=setTimeout(()=>{image.onload=null;image.onerror=null;reject(Error('weather timeout'));},11000);
  image.onload=()=>{clearTimeout(timeout);resolve(image);};
  image.onerror=()=>{clearTimeout(timeout);reject(Error('weather unavailable'));};
  const params=new URLSearchParams({SERVICE:'WMS',VERSION:'1.1.1',REQUEST:'GetMap',LAYERS:'IMERG_Precipitation_Rate_30min',STYLES:'',SRS:'EPSG:4326',BBOX:'-180,-90,180,90',WIDTH:'1024',HEIGHT:'512',FORMAT:'image/png',TRANSPARENT:'TRUE',TIME:time});
  image.src='https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?'+params;
 });
}
async function update(){
 if(busy||document.hidden)return;busy=true;
 const time=new Date(Math.floor((Date.now()-6*3600000)/1800000)*1800000).toISOString().replace('.000','');
 try{
  if(time===stamp)return;
  const candidate=await loadImage(time);
  // Confirm actual readable pixels and nonempty precip imagery.
  const c=document.createElement('canvas');c.width=128;c.height=64;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(candidate,0,0,128,64);
  const pixels=ctx.getImageData(0,0,128,64).data;let colorful=0;
  for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]>20&&Math.max(pixels[i],pixels[i+1],pixels[i+2])-Math.min(pixels[i],pixels[i+1],pixels[i+2])>12)colorful++;
  if(colorful<5)throw Error('no precip pixels');
  image=candidate;stamp=time;revision++;status('NASA IMERG · '+time.slice(0,16).replace('T',' ')+' UTC');
 }catch(_){if(!image)status('Precipitation data unavailable');}
 finally{busy=false;}
}
window.EarthWeather={get:()=>({image,revision,stamp})};update();setInterval(update,1800000);
})();
