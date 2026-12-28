# earth-045 review (nit): with range 0.95 / land 0.97, a summit 9.5-10 km from a click inside a range lost to the range
# although within its 10 km radius. Every point or near feature scores below 1 inside its radius (km/radius < 1), so
# ranges, land regions and seas now start at 1: range 1, land 1.01, sea 1.02, ocean 2. Runs after apply_ld2.py.
import sys,os
D=sys.argv[1];p=os.path.join(D,'earth-natural.js');s=open(p,encoding='utf-8',newline='').read()
R=[("// Mountain ranges (range-shapes.json, Natural Earth 1:10m generalized outlines) count only inside, below a peak,\n// lake, canyon or undersea feature near the click (tier 0.95) and above seas and oceans.\n// Land regions (land-shapes.json: deserts, plateaus, plains, peninsulas, deltas, ...) also count only inside, below\n// ranges (tier 0.97) and above seas; their Natural Earth region class is returned as kind.",
"// Mountain ranges (range-shapes.json, Natural Earth 1:10m generalized outlines) and land regions (land-shapes.json:\n// deserts, plateaus, plains, peninsulas, deltas, ...) count only inside. Their tiers start at 1, so any peak, lake,\n// canyon or undersea feature within its radius (score km/radius < 1) wins; then range (1) over land region (1.01)\n// over sea (1.02) over ocean (2). Land regions return their Natural Earth region class as kind."),
("TIER={range:0.95,land:0.97,sea:1,ocean:2};","TIER={range:1,land:1.01,sea:1.02,ocean:2};")]
for a,b in R:
    assert s.count(a)==1,a[:50];s=s.replace(a,b)
open(p,'w',encoding='utf-8',newline='').write(s);print('applied tier')
