/* Day and night: the real sun position lights the globe (terminator), with the sun and moon in the
   sky. Positions come from CesiumJS's built-in planetary ephemeris (Simon 1994), evaluated at the
   current UTC time; the status line gives the point where the sun is overhead and the share of the
   moon's disc that is lit. Lighting fades out near the ground so street views stay fully lit. */
(function(){
'use strict';
window.EarthSky=function(C,viewer){
 const scene=viewer.scene,P=C.Simon1994PlanetaryPositions;
 let timer=null,sun=null,moon=null;
 const D=180/Math.PI;
 // The ephemeris is in the J2000 frame; the Earth-rotation matrix expects the equator of date.
 // Precess (IAU 1976, Meeus ch. 21), otherwise longitudes drift about 0.4 degrees by 2026.
 function precess(v,t){
  const T=(C.JulianDate.totalDays(t)-2451545)/36525,A=Math.PI/648000;
  const zeta=(2306.2181*T+.30188*T*T+.017998*T**3)*A,z=(2306.2181*T+1.09468*T*T+.018203*T**3)*A,th=(2004.3109*T-.42665*T*T-.041833*T**3)*A;
  const r=C.Cartesian3.magnitude(v),a0=Math.atan2(v.y,v.x),d0=Math.asin(v.z/r);
  const x=Math.cos(d0)*Math.sin(a0+zeta),y=Math.cos(th)*Math.cos(d0)*Math.cos(a0+zeta)-Math.sin(th)*Math.sin(d0),q=Math.sin(th)*Math.cos(d0)*Math.cos(a0+zeta)+Math.cos(th)*Math.sin(d0);
  const a=Math.atan2(x,y)+z,d=Math.asin(Math.max(-1,Math.min(1,q)));
  return new C.Cartesian3(r*Math.cos(d)*Math.cos(a),r*Math.cos(d)*Math.sin(a),r*Math.sin(d));
 }
 // Sun direction in the Earth-fixed frame -> latitude/longitude of the sub-solar point.
 function subSolar(t){
  const m=C.Transforms.computeTemeToPseudoFixedMatrix(t),s=precess(P.computeSunPositionInEarthInertialFrame(t),t);
  const f=C.Matrix3.multiplyByVector(m,s,new C.Cartesian3());
  return {lat:Math.atan2(f.z,Math.hypot(f.x,f.y))*D,lon:Math.atan2(f.y,f.x)*D};
 }
 // Lit fraction of the moon's disc from the sun-moon elongation seen from Earth.
 function moonLit(t){
  const s=P.computeSunPositionInEarthInertialFrame(t),m=P.computeMoonPositionInEarthInertialFrame(t);
  const e=C.Cartesian3.angleBetween(s,m),sm=C.Cartesian3.subtract(s,m,new C.Cartesian3()),em=C.Cartesian3.negate(m,new C.Cartesian3());
  const phase=C.Cartesian3.angleBetween(sm,em);
  return {fraction:(1+Math.cos(phase))/2,elongation:e*D};
 }
 function state(date=new Date()){
  const t=C.JulianDate.fromDate(date),later=C.JulianDate.addHours(t,1,new C.JulianDate());
  const s=subSolar(t),m=moonLit(t),waxing=moonLit(later).fraction>m.fraction;
  return {time:date.toISOString(),sun:s,moon:{...m,waxing}};
 }
 const fmt=(v,p,n)=>Math.abs(v).toFixed(1)+'° '+(v>=0?p:n);
 function tick(cb){
  viewer.clock.currentTime=C.JulianDate.now();
  const s=state();cb?.(s);scene.requestRender();return s;
 }
 return {
  state,
  text(s){return 'Sun overhead '+fmt(s.sun.lat,'N','S')+', '+fmt(s.sun.lon,'E','W')+' · moon '+Math.round(s.moon.fraction*100)+' % lit, '+(s.moon.waxing?'waxing':'waning')+' · '+s.time.slice(11,16)+' UTC';},
  set(on,cb){
   scene.globe.enableLighting=on;scene.globe.dynamicAtmosphereLighting=on;scene.globe.dynamicAtmosphereLightingFromSun=on;
   if(on){
    if(!sun){sun=scene.sun=new C.Sun();moon=scene.moon=new C.Moon({textureUrl:C.buildModuleUrl('Assets/Textures/moonSmall.jpg')});}
    scene.sun.show=scene.moon.show=true;viewer.clock.shouldAnimate=false;
    tick(cb);clearInterval(timer);timer=setInterval(()=>{if(!document.hidden)tick(cb);},60000);
   }else{
    clearInterval(timer);timer=null;if(sun){scene.sun.show=scene.moon.show=false;}scene.requestRender();
   }
  }
 };
};
})();
