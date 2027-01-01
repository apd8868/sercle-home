'use strict';
window.PanoraeEvents=(()=>{
 const usgs='https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_';
 const nasa='https://eonet.gsfc.nasa.gov/api/v3/events?status=open&category=';
 const feeds={
  day:[usgs+'day.geojson',60],week:[usgs+'week.geojson',600],
  storms:[nasa+'severeStorms,volcanoes',600],
  land:[nasa+'floods,wildfires,landslides&days=30&limit=200',600],
  alerts:['https://api.weather.gov/alerts/active?status=actual&severity=Extreme,Severe',120]
 };
 const types={severeStorms:'storms',volcanoes:'volcanoes',floods:'floods',wildfires:'wildfires',landslides:'landslides'};
 function point(g){
  const c=g?.coordinates;
  return g?.type==='Point'&&Array.isArray(c)&&Number.isFinite(c[0])&&Number.isFinite(c[1])&&Math.abs(c[0])<=180&&Math.abs(c[1])<=90;
 }
 const date=v=>typeof v==='string'?Date.parse(v):NaN;
 function parse(k,json,now=Date.now()){
  const isNASA=k==='land'||k==='storms',raw=isNASA?json?.events:json?.features;
  if(!Array.isArray(raw))throw Error('Missing feed');
  const unique=new Map();let skipped=0;
  for(const obj of raw){
   const id=obj?.id,p=obj?.properties;
   if(typeof id!=='string'||!id){skipped++;continue}
   let row;
   if(isNASA){
    if(obj.closed)continue;
    const type=Array.isArray(obj.categories)&&obj.categories.map(c=>Object.hasOwn(types,c?.id)?types[c.id]:null).find(Boolean);
    if(!type||!Array.isArray(obj.geometry)){skipped++;continue}
    const points=obj.geometry.filter(g=>point(g)&&Number.isFinite(date(g.date))).sort((a,b)=>date(a.date)-date(b.date));
    const last=points.at(-1);
    if(!last){skipped++;continue}
    const knots=g=>g.magnitudeUnit==='kts'&&Number.isFinite(g.magnitudeValue)?g.magnitudeValue:null;
    row={id,type,title:obj.title,time:date(last.date),coords:last.coordinates,track:points.map(g=>[g.coordinates[1],g.coordinates[0],g.date,knots(g)]),speed:knots(last)};
   }else if(k==='alerts'){
    if(!p||!Number.isFinite(date(p.expires))){skipped++;continue}
    const until=Math.min(date(p.expires),Number.isFinite(date(p.ends))?date(p.ends):Infinity);
    if(p.status!=='Actual'||!['Alert','Update'].includes(p.messageType)||!['Severe','Extreme'].includes(p.severity)||until<=now)continue;
    row={id,type:'alerts',title:p.headline||p.event,time:date(p.sent),until,area:String(p.areaDesc||''),severity:p.severity};
   }else{
    if(!point(obj.geometry)||!Number.isFinite(p?.mag)||!Number.isFinite(p.time)){skipped++;continue}
    if(p.time<now-(k==='day'?1:7)*86400000)continue;
    row={id,type:'earthquakes',title:p.title||p.place,time:p.time,coords:obj.geometry.coordinates,mag:p.mag};
   }
   if(typeof row.title!=='string'||!row.title.trim()||!Number.isFinite(row.time)||row.time<0||row.time>now+300000){skipped++;continue}
   if(!unique.has(id)||unique.get(id).time<row.time)unique.set(id,row);
  }
  if(skipped&&skipped===raw.length)throw Error('Invalid records');
  return {rows:[...unique.values()].sort((a,b)=>b.time-a.time),skipped};
 }
 function watch(k,notify){
  const [url,period]=feeds[k];let state={rows:[],success:0},timer,active=true,busy=false,controller,next=0;
  async function run(){
   if(!active||busy||document.hidden)return;
   clearTimeout(timer);busy=true;controller=new AbortController();
   const timeout=setTimeout(()=>controller.abort(),18000);
   try{
    const r=await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
    if(!r.ok)throw Error('Unavailable');
    state={...parse(k,await r.json()),success:Date.now(),failed:false};
   }catch{state={...state,failed:true}}
   finally{clearTimeout(timeout);busy=false}
   if(!active)return;
   next=Date.now()+1000*(state.failed?60:period);timer=setTimeout(run,next-Date.now());notify(state);
  }
  function resume(){if(!document.hidden&&Date.now()>=next)run()}
  document.addEventListener('visibilitychange',resume);run();
  return {run,stop(){active=false;clearTimeout(timer);controller?.abort();document.removeEventListener('visibilitychange',resume)}};
 }
 return {feeds,parse,watch};
})();
