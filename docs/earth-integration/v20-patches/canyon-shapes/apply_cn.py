# Canyons and valleys by outline (2026-12-28): the 7 canyon labels matched only within 40 km of one label point, so
# most of the Great Rift Valley, the Central Valley or the Grand Canyon never matched and a click 39 km off a gorge did.
# canyon-shapes.json (Natural Earth 1:10m Valley and Gorge polygons, public domain): inside or within 5 km of the
# outline. Gorges score km/5 (0 inside, as lakes); the four broad valleys rank as tier 0.99, below any peak, lake,
# river or undersea feature near the click and above mountain ranges and land regions. Runs after river-shapes.
import sys,os
D=sys.argv[1];p=os.path.join(D,'earth-natural.js');s=open(p,encoding='utf-8',newline='').read()
def rep(a,b):
    global s
    assert s.count(a)==1,a[:70];s=s.replace(a,b)
rep("// their course only (score km/5), so a river near the click wins over the range or region around it.\n",
"// their course only (score km/5), so a river near the click wins over the range or region around it.\n// Canyons and valleys (canyon-shapes.json, Natural Earth 1:10m Valley and Gorge polygons) count inside or within 5 km\n// of their outline: a gorge as km/5 (0 inside); a broad valley (class Valley) at tier 0.99, below near point features.\n")
rep("SHAPE_R={undersea:50,lake:10,river:5,","SHAPE_R={undersea:50,lake:10,river:5,canyon:5,")
rep("TIER={range:1,land:1.01,sea:1.02,ocean:2};","TIER={valley:0.99,range:1,land:1.01,sea:1.02,ocean:2};")
rep("river:'assets/data/earth/river-shapes.json',","river:'assets/data/earth/river-shapes.json',canyon:'assets/data/earth/canyon-shapes.json',")
rep("const sc=(TIER[l[0]]||0)+(rr?km/rr:0);","const sc=(TIER[f&&f[6]==='Valley'?'valley':l[0]]||0)+(rr?km/rr:0);")
rep("kind:(f&&f[6])||undefined};","kind:(l[0]==='land'&&f&&f[6])||undefined};")
open(p,'w',encoding='utf-8',newline='').write(s);print('applied canyon shapes')
