# GEBCO depth-source failure really detected (PANORAE-QA-003 item 4, found by headless scenario C 2026-12-30 17:29).
# EarthDepthSource.point() catches its own errors and returns null ("GEBCO cannot be read"); it never throws, so
# get() never produced FAIL and the "Depth source: unavailable · GEBCO_2026 TID" row (ac40541) never appeared on the
# real page with wms.gebco.net blocked. null now counts as failure when the module is present (get() also returns
# null when the module is absent: that is not a failure). argv: earth-query.js (branch or V23 copy), edited in place.
import sys
p=sys.argv[1];s=open(p,encoding='utf-8',newline='').read()
a="v=>{state.depthSource=ok(v);state.dsFailed=v===FAIL;}"
b="v=>{state.depthSource=ok(v);state.dsFailed=v===FAIL||(v===null&&!!window.EarthDepthSource);}"
assert s.count(a)==1,s.count(a);s=s.replace(a,b)
open(p,'w',encoding='utf-8',newline='').write(s);print('ok')
