# P4.1 wind fidelity patch (apply after the phase-3 regression)
import sys
B=sys.argv[1]+'/earth-runtime/assets/js/pages/'
def edit(p,old,new):
  s=open(p,encoding='utf-8').read();assert s.count(old)==1,(p,old[:70],s.count(old));open(p,'w',encoding='utf-8').write(s.replace(old,new))
# 1. area-uniform seeding: equal particles per km2 at every latitude (uniform in sin(lat)), so density carries no latitude artefact
edit(B+'earth-windflow.js'," p.lat=b.s+(b.n-b.s)*rnd();p.lon=b.w+(b.e-b.w)*rnd();",
 " // Uniform in sin(lat): equal seeds per unit area at every latitude (uniform lat/lon would crowd the poles).\n const s0=Math.sin(b.s*Math.PI/180),s1=Math.sin(b.n*Math.PI/180);p.lat=Math.asin(s0+(s1-s0)*rnd())*180/Math.PI;p.lon=b.w+(b.e-b.w)*rnd();")
# 2. learn-mode arrows: length proportional to speed up to the level's top colour band (30 m/s at 10 m, 75 m/s aloft)
edit(B+'earth-wind-symbols.js',"function symbol(g,mode,x,y,angle,speed,south,color){","function symbol(g,mode,x,y,angle,speed,south,color,top=30){")
edit(B+'earth-wind-symbols.js',"  else{const len=Math.min(19,7+speed*.5);","  else{const len=7+12*Math.min(1,speed/top);/* linear in speed up to the top band of this level */")
edit(B+'earth-wind-symbols.js',"    symbol(g,mode,x,y,angle,speed,lat<0,color);","    symbol(g,mode,x,y,angle,speed,lat<0,color,bands[bands.length-1][0]);")
# expose pure helpers for the numerical test
edit(B+'earth-wind-symbols.js',"function parts(speed){","window.EarthWindSymbolMath={parts:s=>parts(s),arrowLength:(s,top=30)=>s<.3?0:7+12*Math.min(1,s/top)};\nfunction parts(speed){")
print('patched')
