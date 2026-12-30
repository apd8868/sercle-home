# Ocean currents relay down: the query panel's "Surface current" row vanished silently (found by the relay outage
# probe, 2026-12-30: /api/earth-currents aborted -> North Sea point lost the row). The layer already tracks the failure
# for its status line; it is now exposed as EarthCurrents.failed(), and the panel shows "unavailable · NOAA AOML"
# when the layer is on, has no field because the relay failed, and the point is not known land.
# argv: earth-currents.js earth-query.js (edited in place, line endings kept; each anchor must occur exactly once)
import sys
c,q=sys.argv[1],sys.argv[2]
def rd(p):return open(p,encoding='utf-8',newline='').read()
def wr(p,s):open(p,'w',encoding='utf-8',newline='').write(s)
def r(s,a,b):
    assert s.count(a)==1,(s.count(a),a[:70]);return s.replace(a,b)
C=rd(c)
C=r(C,"let field=null,busy=false,tried=0,revision=0;","let field=null,busy=false,tried=0,revision=0,failed=false;")
C=r(C,"  field=window.EarthWindCore.parseCurrents(await r.json());revision++;","  field=window.EarthWindCore.parseCurrents(await r.json());revision++;failed=false;")
C=r(C,"}catch(_){tried=Date.now()-6*3600000+120000;if(!field)status('Ocean currents unavailable');}","}catch(_){tried=Date.now()-6*3600000+120000;if(!field){failed=true;status('Ocean currents unavailable');}}")
C=r(C," get:()=>({field,revision}),"," get:()=>({field,revision}),\n // True while the layer has no field because the relay failed (not when it is off or still loading).\n failed:()=>failed&&!field,")
wr(c,C)
Q=rd(q)
Q=r(Q,"  if(cur)row(dl,t('qCurrent'),",
      "  if(!cur&&window.EarthCurrents?.failed?.()&&!(state.local?(state.local.kind==='land'||state.local.kind==='below-sea-land'):(Number.isFinite(state.reference)&&state.reference>0&&!inland(state.feature))))row(dl,t('qCurrent'),t('qUnavailable'),'NOAA AOML');\n  if(cur)row(dl,t('qCurrent'),")
wr(q,Q)
print('ok')
