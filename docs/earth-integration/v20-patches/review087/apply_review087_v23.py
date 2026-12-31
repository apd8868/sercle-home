# V23 candidate variant of apply_review087.py (site-a, site-b): the V23 GMRT row already says unavailable at tile-confirmed sea points
# (finding 3 not applicable); site-a has no undersea->land feature rule (finding 6 applied only where the rule exists).
# Fixes from model review earth-087 (2026-12-30) of the source-down / currents / summit-note changes.
# argv: earth-query.js earth-currents.js earth-surface.js earth-locale.js  (edited in place, line endings kept)
# 1,2  currents: failed() only while the layer is on and not reloading.
# 3,4,5 GMRT, GEBCO depth-source and Natural Earth feature failures say unavailable (sea sources not at known land).
# 6    feature row: when Terrain Tiles fail, the elevation reference decides land (as knownLand does).
# 7    knownLand excludes inland water whichever source answered (lakes: SST/waves/current rows behave the same).
# 9    a failed tile is cached for 60 s only, so "unavailable" clears after the source recovers.
# 10,11 ja/ko/zh-TW wording of "bolt height" and "on the top".
# Not changed (finding 8, nit): with tiles failing, land below sea level outside inland water (Death Valley) is not
# known land, so sea rows may say unavailable there; no real sea point is hidden.
import json,sys
q,c,su,lo=sys.argv[1:5]
def rd(p):return open(p,encoding='utf-8',newline='').read()
def wr(p,s):open(p,'w',encoding='utf-8',newline='').write(s)
def r(s,a,b):
    assert s.count(a)==1,(s.count(a),a[:70]);return s.replace(a,b)
LANDK="(state.local.kind==='land'||state.local.kind==='below-sea-land')"
Q=rd(q)
# hoist knownLand (7: inland water excluded in both branches) right after the reference is read
Q=r(Q,"  const ref=state.reference;\n",
      "  const ref=state.reference;\n"
      "  // Known land: the terrain-tile kind when tiles answered, else the elevation reference above sea level; never inland water.\n"
      "  const knownLand=!inland(state.feature)&&(state.local?"+LANDK+":(Number.isFinite(ref)&&ref>0));\n")
Q=r(Q,"  const knownLand=state.local?"+LANDK+":(Number.isFinite(state.reference)&&state.reference>0&&!inland(state.feature));\n","")
Q=r(Q,"  if(!cur&&window.EarthCurrents?.failed?.()&&!(state.local?"+LANDK+":(Number.isFinite(state.reference)&&state.reference>0&&!inland(state.feature))))",
      "  if(!cur&&window.EarthCurrents?.failed?.()&&!knownLand)")
# 3 GMRT
# finding 3: not applicable in V23
# 5,6 feature
FR="  if(!state.feature&&state.featureFailed)row(dl,t('qFeature'),t('qUnavailable'),'Natural Earth');\n"
if Q.count("  {const onLand=!!state.local&&"+LANDK+",F=state.feature;")==1:
    Q=r(Q,"  {const onLand=!!state.local&&"+LANDK+",F=state.feature;",FR+"  {const onLand=state.local?"+LANDK+":(Number.isFinite(ref)&&ref>0),F=state.feature;")
else:
    Q=r(Q,"  {const f=state.feature;if(f)row(dl,t('qFeature')",FR+"  {const f=state.feature;if(f)row(dl,t('qFeature')")
# 4 depth source
Q=r(Q,"  const ds=state.depthSource;\n","  const ds=state.depthSource;\n  if(!ds&&state.dsFailed&&!knownLand)row(dl,t('qDepthSource'),t('qUnavailable'),'GEBCO_2026 TID');\n")
Q=r(Q,"v=>{state.feature=ok(v);}","v=>{state.feature=ok(v);state.featureFailed=v===FAIL;}")
Q=r(Q,"v=>{state.depthSource=ok(v);}","v=>{state.depthSource=ok(v);state.dsFailed=v===FAIL;}")
wr(q,Q)
C=rd(c)
C=r(C,"let field=null,busy=false,tried=0,revision=0,failed=false;","let field=null,busy=false,tried=0,revision=0,failed=false,on=false;")
C=r(C," if(busy||Date.now()-tried<6*3600000&&field)return;busy=true;tried=Date.now();"," if(busy||Date.now()-tried<6*3600000&&field)return;busy=true;tried=Date.now();failed=false;")
C=r(C," failed:()=>failed&&!field,"," failed:()=>on&&failed&&!field,")
C=r(C," start(){void update();},"," start(){on=true;void update();},")
C=r(C," stop(){status('');},"," stop(){on=false;status('');},")
C=r(C," // True while the layer has no field because the relay failed (not when it is off or still loading).",
      " // True while the layer is on and has no field because the last relay request failed (not when off or reloading).")
wr(c,C)
S=rd(su)
S=r(S," let p=map.get(key);\n if(p){map.delete(key);map.set(key,p);return p;}\n p=load().catch(()=>null);map.set(key,p);",
      " let p=map.get(key);\n"
      " // A failure is kept for 60 s only, so a source outage clears once it recovers (and is not retried on every frame).\n"
      " if(p&&p.failedAt&&Date.now()-p.failedAt>60000){map.delete(key);p=null;}\n"
      " if(p){map.delete(key);map.set(key,p);return p;}\n"
      " const q=load().catch(()=>{q.failedAt=Date.now();return null;});p=q;map.set(key,p);")
wr(su,S)
L=rd(lo)
fix={'ja':[('ノルウェー地図局（Kartverket）三角点 {0}、山頂（NN2000、公称精度 ±{1} m、{2}、{3}）','ノルウェー地図局（Kartverket）山頂の三角点 {0}（NN2000、公称精度 ±{1} m、{2}、{3}）'),('標識の高さ','金属標の高さ')],
     'ko':[('노르웨이 지도청(Kartverket) 삼각점 {0}, 정상(NN2000, 공칭 정확도 ±{1} m, {2}, {3})','노르웨이 지도청(Kartverket) 정상의 삼각점 {0}(NN2000, 공칭 정확도 ±{1} m, {2}, {3})'),('표지 높이','금속 표지(볼트) 높이')],
     'zh-TW':[('標石高程','金屬標誌高程')]}
nl='\r\n' if '\r\n' in L else '\n'
for g,pairs in fix.items():
    h='"'+g+'": [';s0=L.index(h);e0=L.index(nl+'  ]',s0)
    blk=L[s0:e0]
    for a,b in pairs:
        A='    '+json.dumps(a,ensure_ascii=False)+','
        assert blk.count(A)==1,(g,a,blk.count(A));blk=blk.replace(A,'    '+json.dumps(b,ensure_ascii=False)+',')
    L=L[:s0]+blk+L[e0:]
wr(lo,L)
print('ok')
