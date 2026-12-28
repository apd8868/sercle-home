# Review earth-052 (2026-12-28), after apply_cs.py:
# - coasts rank strictly below ranges and above land regions: score 1.004 + km/1400 within 7 km (was 1 + km/1000
#   within 10 km, which tied with ranges and carried the Skeleton Coast past Walvis Bay);
# - every canyon outline (gorges too) ranks at tier 0.99, so a river or summit near the click wins inside the coarse
#   Natural Earth gorge outlines (Yarlung Tsangpo reaches Along in India, Three Gorges reaches Wanzhou).
import sys,os
D=sys.argv[1];p=os.path.join(D,'earth-natural.js');s=open(p,encoding='utf-8',newline='').read()
def rep(a,b):
    global s
    assert s.count(a)==1,a[:70];s=s.replace(a,b)
rep("// of their outline: a gorge as km/5 (0 inside); a broad valley (class Valley) at tier 0.99, below near point features.\n",
    "// of their outline at tier 0.99 + km/5 (gorges and valleys alike: their outlines are coarse), below near point features.\n")
rep("// (record field 8, in the order of data.langs). Their outlines are coarse (coastal towns lie a few km outside), so a\n// coast counts within 10 km: score 1 + km/1000 (1 to 1.01), above seas and land regions, below ranges and near point features.\n",
    "// (record field 8, in the order of data.langs). Their outlines are coarse (coastal towns lie a few km outside), so a\n// coast counts within 7 km: score 1.004 + km/1400 (below 1.01), above seas and land regions, below ranges and near point features.\n")
rep("TIER={valley:0.99,range:1,coast:1,","TIER={valley:0.99,range:1,coast:1.004,")
rep("const sc=(TIER[f&&f[6]==='Valley'?'valley':l[0]]||0)+(rr?km/rr:0);","const sc=(TIER[f&&l[0]==='canyon'?'valley':l[0]]||0)+(rr?km/rr:0);")
rep("if(lat<f.band[0]-0.1||lat>f.band[1]+0.1)continue;const m=shapeKm(lat,lon,f,false);if(m.km>10)continue;const sc=TIER.coast+m.km/1000;",
    "if(lat<f.band[0]-0.1||lat>f.band[1]+0.1)continue;const m=shapeKm(lat,lon,f,false);if(m.km>7)continue;const sc=TIER.coast+m.km/1400;")
open(p,'w',encoding='utf-8',newline='').write(s);print('applied review 052')
