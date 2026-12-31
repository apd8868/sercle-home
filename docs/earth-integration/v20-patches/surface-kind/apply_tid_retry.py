# GEBCO_2026 TID (depth-source layer and point query) retry and cache (PANORAE-QA-003 item 3).
# argv: earth-depthsource.js (edited in place). The seafloor layer's GEBCO provider already uses
# EarthSurface.reliable (integration-v20/gebco-retry); the depth-source layer and its point query did not.
# - Layer tiles: wrapped by EarthSurface.reliable (2 s ... 4 min backoff, at most 4 retries in flight, stops when
#   the layer is removed (request cancelled) or on HTTP 4xx). Without EarthSurface the provider is unchanged.
# - Point query: one retry after about 2 s for network errors and 5xx (not 4xx), so a single DNS or reset
#   failure does not make the panel say "unavailable"; a query still failing returns null as before.
# - Point cache: successful answers per 15" cell, 256 entries (GEBCO_2026 is a fixed grid; no expiry needed).
#   Failures are not cached.
import sys
p=sys.argv[1];s=open(p,encoding='utf-8',newline='').read().replace('\r\n','\n')  # git index is LF
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]);s=s.replace(a,b)
r("  layer=viewer.imageryLayers.addImageryProvider(new C.WebMapServiceImageryProvider({url:WMS,layers:'GEBCO_LATEST_TID_2',parameters:{transparent:true,format:'image/png'},credit:new C.Credit('Depth sources: GEBCO Compilation Group (2026) GEBCO_2026 Grid TID')}));",
  "  // Tiles retry with backoff like the base imagery (EarthSurface.reliable); removing the layer cancels them.\n"
  "  const provider=new C.WebMapServiceImageryProvider({url:WMS,layers:'GEBCO_LATEST_TID_2',parameters:{transparent:true,format:'image/png'},credit:new C.Credit('Depth sources: GEBCO Compilation Group (2026) GEBCO_2026 Grid TID')});\n"
  "  layer=viewer.imageryLayers.addImageryProvider(window.EarthSurface?.reliable?window.EarthSurface.reliable(C,provider):provider);")
r(" const r=await fetch(u,{...opt,signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('gebco '+r.status);",
  " // One retry after about 2 s for a network error or 5xx (DNS failures and resets were seen in the soak runs); 4xx is final.\n"
  " let r;for(let k=0;;k++){try{r=await fetch(u,{...opt,signal:AbortSignal.timeout(15000)});if(r.ok||r.status<500||k)break;}catch(e){if(k)throw e;}await new Promise(f=>setTimeout(f,2000));}\n"
  " if(!r.ok)throw Error('gebco '+r.status);")
r("async function point(lat,lon){\n let m,t;\n",
  "const cells=new Map();// successful point answers per 15\" cell (fixed grid), at most 256; failures are not kept\n"
  "async function point(lat,lon){\n const key=Math.floor((lon+180)*240)+'/'+Math.floor((lat+90)*240);\n"
  " if(cells.has(key))return cells.get(key);\n const v=await read(lat,lon);\n"
  " if(v){cells.set(key,v);if(cells.size>256)cells.delete(cells.keys().next().value);}\n return v;\n}\n"
  "async function read(lat,lon){\n let m,t;\n")
open(p,'w',encoding='utf-8',newline='').write(s);print('ok')
