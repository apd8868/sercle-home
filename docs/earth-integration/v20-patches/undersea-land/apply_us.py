# Undersea features on land (2026-12-28; reviews earth-045 and earth-052): an undersea feature within 50 km scores
# below 1 and so outranked the coast, valley or region a click on land is in (Accra -> Côte d'Ivoire Escarpment 48.7 km
# offshore, Abidjan -> a submarine canyon 18 km away, Mirny -> Lena Canyon). nearest() now also returns, with an
# undersea result, the best feature that is not undersea (result.land); the query panel shows that one when the
# elevation sample says the click is on land (kind land or below-sea-land: the ocean mask says land). At sea, over a
# coast pixel or with no elevation sample, the undersea result stays. Runs after the coast-shapes group.
import sys,os
D=sys.argv[1]
def rd(f):return open(os.path.join(D,f),encoding='utf-8',newline='').read()
def wr(f,s):open(os.path.join(D,f),'w',encoding='utf-8',newline='').write(s)
def rep(s,a,b):
    assert s.count(a)==1,a[:70];return s.replace(a,b)
n=rd('earth-natural.js')
n=rep(n,"const R=Math.PI/180;let best=null,score=Infinity,size=Infinity;","const R=Math.PI/180;let best=null,score=Infinity,size=Infinity,bestL=null,scoreL=Infinity,sizeL=Infinity;")
n=rep(n,"  if(km<=rr&&(sc<score||(sc===score&&area<size))){score=sc;size=area;best={cls:l[0],km,ref,name:l[4][Math.max(0,langIndex(code))]||l[4][0],en:l[4][0],kind:(l[0]==='land'&&f&&f[6])||undefined};}}",
"  if(km<=rr){const c=()=>({cls:l[0],km,ref,name:l[4][Math.max(0,langIndex(code))]||l[4][0],en:l[4][0],kind:(l[0]==='land'&&f&&f[6])||undefined});\n   if(sc<score||(sc===score&&area<size)){score=sc;size=area;best=c();}\n   // best feature that is not undersea, for a click known to be on land (result.land)\n   if(l[0]!=='undersea'&&(sc<scoreL||(sc===scoreL&&area<sizeL))){scoreL=sc;sizeL=area;bestL=c();}}}")
n=rep(n,"  if(sc<score||(sc===score&&m.area<size)){score=sc;size=m.area;best={cls:'coast',km:m.km,ref:'shape',name:(f[7]&&f[7][Math.max(0,langIndex(code))])||f[0],en:f[0]};}}",
"  const c=()=>({cls:'coast',km:m.km,ref:'shape',name:(f[7]&&f[7][Math.max(0,langIndex(code))])||f[0],en:f[0]});\n  if(sc<score||(sc===score&&m.area<size)){score=sc;size=m.area;best=c();}\n  if(sc<scoreL||(sc===scoreL&&m.area<sizeL)){scoreL=sc;sizeL=m.area;bestL=c();}}")
n=rep(n," return best;\n}"," if(best&&best.cls==='undersea')best.land=bestL;\n return best;\n}")
wr('earth-natural.js',n)
q=rd('earth-query.js')
q=rep(q,"{const f=state.feature;if(f)row(dl,t('qFeature')","{const onLand=!!state.local&&(state.local.kind==='land'||state.local.kind==='below-sea-land'),f=state.feature&&state.feature.cls==='undersea'&&onLand?state.feature.land:state.feature;if(f)row(dl,t('qFeature')")
wr('earth-query.js',q);print('applied undersea-land')
