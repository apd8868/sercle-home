/* Earth event layers with reported coordinates; animated wind and snow are illustrations. */
(function(){
'use strict';
const rad=Math.PI/180, D=Math.PI*2, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let earthquakeData=[], earthquakeReady=false, quakeAttempted=false, eventReady=false, stormEvents=[], volcanoEvents=[], quakeFresh=false, eventFresh=false;
let seed=8472;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const winds=Array.from({length:850},()=>({lat:(random()-.5)*158,lon:random()*360-180,speed:.6+random()*1.4,offset:random()*10}));
const snow=Array.from({length:95},()=>({lat:55+random()*21,lon:random()*360-180,offset:random()*10}));
let enabled=new Set(['wind','storms','rain','earthquakes','volcanoes','clouds','labels','buildings','roads']);
function status(){
  document.querySelectorAll('.quake-status').forEach(e=>e.textContent=earthquakeReady?'Earthquakes: USGS · '+earthquakeData.length+' events'+(quakeFresh?'':' · last available'):'Earthquakes: '+(quakeAttempted?'feed unavailable':'connecting to USGS…'));
}
async function refresh(){
  // No credentials, location, or user identity are transmitted.
  try{
    const r=await fetch('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(9000)});
    if(!r.ok)throw Error('feed');
    const data=await r.json(); if(!Array.isArray(data.features))throw Error('invalid');
    earthquakeData=data.features.filter(f=>f.geometry?.coordinates?.length>=2).map(f=>[f.geometry.coordinates[1],f.geometry.coordinates[0],f.properties.mag,f.properties.place,f.properties.time]);earthquakeReady=true;quakeFresh=true;
  }catch(e){quakeFresh=false;if(!earthquakeReady)earthquakeData=[];}
  quakeAttempted=true;status();
}
async function refreshEvents(){
  try{
    const r=await fetch('https://eonet.gsfc.nasa.gov/api/v3/events?status=open&category=severeStorms,volcanoes',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
    if(!r.ok)throw Error('feed');const data=await r.json();if(!Array.isArray(data.events))throw Error('events');
    const storms=[],volcanoes=[];
    for(const ev of data.events){
      const points=(ev.geometry||[]).filter(g=>g.type==='Point'&&Array.isArray(g.coordinates)&&g.coordinates.length>=2&&g.coordinates.slice(0,2).every(Number.isFinite)).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
      const geometry=points[0];if(!geometry)continue;
      // Item: [lat, lon, title, date, track oldest-first as [lat, lon, date, knots|null], knots|null]
      const kts=g=>g.magnitudeUnit==='kts'&&Number.isFinite(g.magnitudeValue)?g.magnitudeValue:null;
      const [lon,lat]=geometry.coordinates, item=[lat,lon,ev.title,geometry.date,points.slice().reverse().map(g=>[g.coordinates[1],g.coordinates[0],g.date,kts(g)]),kts(geometry)];
      const ids=(ev.categories||[]).map(c=>c.id);
      if(ids.includes('severeStorms'))storms.push(item);
      if(ids.includes('volcanoes'))volcanoes.push(item);
    }
    stormEvents=storms;volcanoEvents=volcanoes;eventReady=true;eventFresh=true;
  }catch(e){eventFresh=false;}
  document.querySelectorAll('.event-status').forEach(e=>e.textContent=eventReady?'NASA EONET · '+stormEvents.length+' storms, '+volcanoEvents.length+' volcano events'+(eventFresh?'':' · last available'):'NASA EONET unavailable');
}
refresh();refreshEvents();setInterval(()=>{if(!document.hidden)refresh()},60000);setInterval(()=>{if(!document.hidden)refreshEvents()},600000);
window.EarthLayerControl={isOn:name=>enabled.has(name),set(name,on){if(on)enabled.add(name);else enabled.delete(name);document.dispatchEvent(new CustomEvent('earth-layer-change'));},getQuakes:()=>({live:earthquakeReady,data:earthquakeData}),getEvents:()=>({live:eventReady,storms:stormEvents,volcanoes:volcanoEvents})};
window.EarthLayers=function(canvas,explore){
  if(!canvas)return null;const ctx=canvas.getContext('2d');if(!ctx)return null;
  function draw(t,view){
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    const dpr=Math.min(devicePixelRatio||1,1.5,1100/w,1100/h),cw=Math.round(w*dpr),ch=Math.round(h*dpr);
    if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);const r=Math.min(w,h)*.435*view.zoom;
    const co=Math.cos(view.pitch),si=Math.sin(view.pitch),ct=Math.cos(.20),st=Math.sin(.20);
    function p(lat,lon){const a=lat*rad,b=lon*rad-view.phase*D,cl=Math.cos(a);const x=cl*Math.sin(b),y=Math.sin(a),z=cl*Math.cos(b);
      const yy=co*y-si*z,zz=si*y+co*z;const xx=ct*x-st*yy,yy2=st*x+ct*yy;
      return {x:w/2+xx*r,y:h/2-yy2*r,z:zz};}
    function stroke(a,b,color,width){if(a.z<.075||b.z<.075)return;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
    ctx.save();ctx.beginPath();ctx.arc(w/2,h/2,r,0,D);ctx.clip();
    if(enabled.has('snow'))for(const q of snow){const a=p(q.lat-(t*.7+q.offset)%2,q.lon);if(a.z<.1)continue;ctx.fillStyle='rgba(215,236,255,'+(.50*a.z)+')';ctx.beginPath();ctx.arc(a.x,a.y,1.1,0,D);ctx.fill();}
    if(!explore&&enabled.has('wind'))for(let i=0;i<winds.length;i++){
      if(!explore&&i>=640)break; const q=winds[i],east=Math.abs(q.lat)>26&&Math.abs(q.lat)<66?1:-1;
      const lon=q.lon+t*east*q.speed*2.5,lat=q.lat+3.3*Math.sin((lon+q.offset*20)*rad*2);
      const a=p(lat,lon),b=p(lat+.34*Math.cos(lon*rad),lon-east*(1.7+q.speed*2.1));
      stroke(a,b,'rgba(113,236,240,'+(Math.max(0,a.z)*(.36+.22*Math.sin(t+q.offset)**2))+')',explore?1.35:1.05);
    }
    if(enabled.has('storms'))for(const [lat,lon] of (eventReady?stormEvents:[])){const a=p(lat,lon);if(a.z<.18)continue;
      for(let arm=0;arm<3;arm++){let prev=null;for(let j=0;j<40;j++){const ang=j/39*D*1.32+t*.35+arm*D/3,rr=1.3+j*.19;const v=p(lat+Math.sin(ang)*rr,lon+Math.cos(ang)*rr/Math.cos(lat*rad));if(prev)stroke(prev,v,'rgba(145,226,255,'+(.36*a.z)+')',1.3);prev=v;}}
      ctx.strokeStyle='rgba(188,246,255,.7)';ctx.beginPath();ctx.arc(a.x,a.y,2.5,0,D);ctx.stroke();
    }
    if(enabled.has('earthquakes'))for(const [lat,lon,mag] of (earthquakeReady?earthquakeData:[])){const a=p(lat,lon);if(a.z<.13)continue;const phase=(t*.36+lat*.17+12)%1,rr=2+phase*(10+Math.max(0,mag-4)*5);ctx.strokeStyle='rgba(255,191,97,'+(1-phase)*a.z*.95+')';ctx.beginPath();ctx.arc(a.x,a.y,rr,0,D);ctx.stroke();ctx.fillStyle='#f7bb79';ctx.beginPath();ctx.arc(a.x,a.y,2.3,0,D);ctx.fill();}
    if(enabled.has('volcanoes'))for(const [lat,lon] of (eventReady?volcanoEvents:[])){const a=p(lat,lon);if(a.z<.2)continue;const glow=ctx.createRadialGradient(a.x,a.y,0,a.x,a.y,12);glow.addColorStop(0,'rgba(255,114,65,.65)');glow.addColorStop(1,'rgba(255,69,32,0)');ctx.fillStyle=glow;ctx.fillRect(a.x-12,a.y-12,24,24);ctx.fillStyle='#ff785b';ctx.beginPath();ctx.arc(a.x,a.y,2.4,0,D);ctx.fill();}
    // Adapt Earth mainline's country/capital/city distance bands to this lightweight renderer's zoom range.
    if(explore&&enabled.has('labels')&&window.EarthGeography){
      const occupied=[];
      for(const point of window.EarthGeography.labels){
        if(point.kind==='country'&&view.zoom>1.5||point.kind==='capital'&&(view.zoom<1.35||view.zoom>2.25)||point.kind==='city'&&view.zoom<2.0)continue;
        const a=p(point.lat,point.lon);if(a.z<.24||a.x<20||a.x>w-20||a.y<20||a.y>h-20)continue;
        const name=window.EarthLocale?.place(point.name)||point.name;
        ctx.font=(point.kind==='country'?'600 13px':'500 11px')+' system-ui,sans-serif';
        const width=ctx.measureText(name).width+12,left=a.x-width/2,top=a.y-15;
        if(occupied.some(b=>left<b.right&&left+width>b.left&&top<b.bottom&&top+19>b.top))continue;
        occupied.push({left,right:left+width,top,bottom:top+19});
        ctx.textAlign='center';ctx.textBaseline='bottom';ctx.strokeStyle='rgba(0,0,0,.9)';ctx.lineWidth=3;ctx.strokeText(name,a.x,a.y-4);
        ctx.fillStyle='#f3e3bd';ctx.fillText(name,a.x,a.y-4);
        ctx.fillStyle='#f5ddac';ctx.beginPath();ctx.arc(a.x,a.y,1.7,0,D);ctx.fill();
      }
    }
    ctx.restore();
  }
  return {draw};
}
})();
