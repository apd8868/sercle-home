# Review earth-058 (2026-12-28), after apply_rv56.py: group-shapes.json field 9 holds the Natural Earth 1:10m mainland
# clipped to the group outline; a click inside it is never named by that group (Cold Bay on the Alaska Peninsula was
# 'Aleutian Islands'; also Bijagos, Ionian, Alexander, Greater Sunda, Canadian Arctic hulls touch a mainland).
import sys,os
D=sys.argv[1];p=os.path.join(D,'earth-natural.js');s=open(p,encoding='utf-8',newline='').read()
a="if(S.group)for(const f of S.group.values()){if(far(f,lat,lon,3))continue;"
assert s.count(a)==1
s=s.replace(a,a+"if(f[9]&&shapeKm(lat,lon,f.ml||(f.ml=['',0,0,'a',f[9],[]]),true).km===0)continue;")
open(p,'w',encoding='utf-8',newline='').write(s);print('applied review 058')
