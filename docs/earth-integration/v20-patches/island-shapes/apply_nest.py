# Nested island groups (2026-12-28, after apply_rv58.py): a click inside a large group hull (Hawaiian Islands) but just
# outside a smaller group nested in it (Oahu: its label point lies inside the large hull), within 2 km, is named by the
# smaller group. Found in the headless panel check: Honolulu's shore pick 21.2925 N was named Hawaiian Islands.
# Neighbouring groups that are not nested keep the old rule (inside, then nearest, then the smaller area).
import sys,os
D=sys.argv[1];p=os.path.join(D,'earth-natural.js');s=open(p,encoding='utf-8',newline='').read()
a="  if(m.km<gk||(m.km===gk&&m.area<ga)){gk=m.km;ga=m.area;grp={cls:'group',km:m.km,ref:'shape',name:(f[7]&&f[7][Math.max(0,langIndex(code))])||f[0],en:f[0]};}}\n"
assert s.count(a)==1
b=("  gc2.push([f,m]);if(m.km<gk||(m.km===gk&&m.area<ga)){gk=m.km;ga=m.area;gf=f;}}\n"
   " // A smaller group nested in the chosen hull (its label point inside it) and within 2 km wins over the hull.\n"
   " if(gf&&gk===0){for(const [f,m] of gc2){if(f===gf||m.km===0)continue;const hf=gf.ha||(gf.ha=shapeKm(gf[2],gf[1],gf,true).area),hn=f.ha||(f.ha=shapeKm(f[2],f[1],f,true).area);\n"
   "  if(hn<hf&&shapeKm(f[2],f[1],gf,true).km===0&&(!gn||m.km<gn[1].km))gn=[f,m];}if(gn){gf=gn[0];gk=gn[1].km;}}\n"
   " if(gf)grp={cls:'group',km:gk,ref:'shape',name:(gf[7]&&gf[7][Math.max(0,langIndex(code))])||gf[0],en:gf[0]};\n")
s=s.replace(a,b)
a2="let grp=null,ga=Infinity,gk=Infinity;"
assert s.count(a2)==1
s=s.replace(a2,"let grp=null,ga=Infinity,gk=Infinity,gf=null,gn=null;const gc2=[];")
open(p,'w',encoding='utf-8',newline='').write(s);print('applied nested groups')
