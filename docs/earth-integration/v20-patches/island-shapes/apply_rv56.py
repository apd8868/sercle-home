# Review earth-056 (2026-12-28), after apply_grp.py: on land (elevation kind land / below-sea-land) the panel no longer
# shows a sea or an ocean as the nearby feature (coarse Natural Earth marine polygons cover coastal cities: Lisbon
# showed Atlantic Ocean at 0 km); it shows the island group if one matched, otherwise no row.
import sys,os
D=sys.argv[1];p=os.path.join(D,'earth-query.js');s=open(p,encoding='utf-8',newline='').read()
a="   if(onLand&&F&&F.group&&(!f||f.cls==='sea'||f.cls==='ocean'))f=F.group;if(f&&f.cls==='group'&&!onLand)f=null;"
assert s.count(a)==1
s=s.replace(a,"   // On land a sea or ocean is not the feature of the click (review earth-056: coarse marine polygons cover coastal cities).\n   if(onLand&&(!f||f.cls==='sea'||f.cls==='ocean'))f=F&&F.group||null;if(f&&f.cls==='group'&&!onLand)f=null;")
open(p,'w',encoding='utf-8',newline='').write(s);print('applied review 056')
