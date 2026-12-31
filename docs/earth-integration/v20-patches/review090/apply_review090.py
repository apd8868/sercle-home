# Fixes from model review earth-090 (2026-12-30) of surfaceKind / GEBCO TID retry / null = failure.
# argv: earth-query.js earth-depthsource.js earth-surface.js (edited in place; read as LF).
# 1 point retry within the panel's 25 s: per-try timeout 10 s (10 + 2 + 10 = 22 s).
# 2 reliable(): stop retrying when the request was cancelled (Cesium Request.cancel() sets .cancelled; state stays FAILED).
# 3 measured GEBCO soundings with the surface reference 10 m or more above sea level = inland water (coastal cells with a coarse +2 m stay sea) (lake missing from the outlines).
# 4 no flicker: while Terrain Tiles are loading the kind is undecided (null, no sea rows, no unknown row) and the
#   depth-source row waits for the tiles to settle.
# 5 a fully transparent TID_2 pixel (blank render) is no answer: null (failure), not cached.
# 6 longitude normalised to [-180, 180) and latitude kept inside the grid for the cache key and the request.
# 8 a cell whose TID colour is not identified (42, 43, 45-47, 70-72) is "type not identified", not "predicted or interpolated".
# Not changed: 7 (nit; the other layer's request finishes after a 4xx and its answer is discarded).
import sys
q,g,u=sys.argv[1:4]
def rd(p):return open(p,encoding='utf-8',newline='').read().replace('\r\n','\n')
def wr(p,s):open(p,'w',encoding='utf-8',newline='').write(s)
def r(s,a,b):
    assert s.count(a)==1,(s.count(a),a[:90]);return s.replace(a,b)
LANDK="(state.local.kind==='land'||state.local.kind==='below-sea-land')"
Q=rd(q)
Q=r(Q,"  const surfaceKind=inland(state.feature)?'water':state.local?("+LANDK+"?'land':'sea'):dsc===0?'land':state.depthSource&&state.depthSource.measured?'sea':",
      "  // Tiles still loading: undecided (no sea rows, no unknown row) so nothing appears and then disappears. Measured soundings with the\n"
      "  // surface reference 10 m or more above sea level are inland water (a lake missing from the outline data).\n"
      "  const surfaceKind=inland(state.feature)?'water':state.local===undefined?null:state.local?("+LANDK+"?'land':'sea'):dsc===0?'land':state.depthSource&&state.depthSource.measured?(Number.isFinite(ref)&&ref>=10?'water':'sea'):")
Q=r(Q,"  if(ds&&ds.code!==0&&!knownLand)row(dl,t('qDepthSource')","  if(ds&&ds.code!==0&&!knownLand&&state.local!==undefined)row(dl,t('qDepthSource')")
Q=r(Q,"(ds.code===null?t(ds.measured?'qTidMeasuredOther':'qTidNotMeasured'):","(ds.code===null?t('qTidMeasuredOther'):")
wr(q,Q)
G=rd(g)
G=r(G,"r=await fetch(u,{...opt,signal:AbortSignal.timeout(15000)});if(r.ok||r.status<500||k)break;",
      "r=await fetch(u,{...opt,signal:AbortSignal.timeout(10000)});if(r.ok||r.status<500||k)break;")
G=r(G," // One retry after about 2 s for a network error or 5xx (DNS failures and resets were seen in the soak runs); 4xx is final.\n",
      " // One retry after about 2 s for a network error or 5xx (DNS failures and resets were seen in the soak runs); 4xx is final.\n"
      " // 10 s per try keeps both tries (10 + 2 + 10 s) inside the query panel's 25 s limit.\n")
G=r(G,"async function point(lat,lon){\n const key=Math.floor((lon+180)*240)+'/'+Math.floor((lat+90)*240);\n",
      "async function point(lat,lon){\n // Same meridian for +180 and -180; latitude kept inside the 15\" grid.\n"
      " lon=((lon+180)%360+360)%360-180;lat=Math.max(-90,Math.min(89.999999,lat));\n"
      " const key=Math.floor((lon+180)*240)+'/'+Math.floor((lat+90)*240);\n")
G=r(G," let code=COLOURS[t.slice(0,3).join(',')];if(code===undefined||t[3]===0)code=null;\n",
      " if(t[3]===0)return null;// blank TID_2 render (every GEBCO cell, land included, has a colour): no answer, not cached\n"
      " let code=COLOURS[t.slice(0,3).join(',')];if(code===undefined)code=null;\n")
G=r(G,"(measured?'measured (type not identified)':'not measured (predicted or interpolated)')",
      "(measured?'measured (type not identified)':'not measured (type not identified)')")
wr(g,G)
U=rd(u)
U=r(U," const final=(req,error)=>req&&req.state===C.RequestState.CANCELLED||error&&error.statusCode>=400&&error.statusCode<500;",
      " // Cesium's Request.cancel() only sets .cancelled; a request that already failed keeps state FAILED, so check both.\n"
      " const final=(req,error)=>req&&(req.state===C.RequestState.CANCELLED||req.cancelled)||error&&error.statusCode>=400&&error.statusCode<500;")
wr(u,U)
print('ok')
