# Lake islands (2026-12-29, after apply_nest.py): island-shapes.json records with field 9 'lake' are island holes of a
# lake; a click inside one scores 0, so the island is named over its lake (a click on Olkhon showed Lake Baikal at the
# distance to the shore; earth-056 finding 4: a lake within 10 km scored at most 1 and beat the island tier 1.015).
import sys,os
D=sys.argv[1];p=os.path.join(D,'earth-natural.js');s=open(p,encoding='utf-8',newline='').read()
a="if(S.island)for(const f of S.island.values()){if(far(f,lat,lon,3))continue;const m=shapeKm(lat,lon,f,false);if(m.km>2)continue;const sc=TIER.island+m.km/1000;"
assert s.count(a)==1
s=s.replace(a,a.replace("const sc=TIER.island+m.km/1000;","const sc=f[9]==='lake'&&m.km===0?0:TIER.island+m.km/1000;"))
open(p,'w',encoding='utf-8',newline='').write(s);print('applied lake islands')
