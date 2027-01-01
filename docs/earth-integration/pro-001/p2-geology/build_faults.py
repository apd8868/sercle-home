# GEM Global Active Faults (Styron & Pagani 2020, CC BY-SA 4.0) -> compact Panorae file (same licence).
# Each fault: [name, slip type index, net slip rate mm/yr (best, or null), catalog, flat coords rounded to 0.01 deg, thinned].
import json,sys,re
F=json.load(open('gem/gem.geojson',encoding='utf-8'))['features']
types=[]
def num(s):
  m=re.match(r'\(([-\d.]*)',s or '');return float(m.group(1)) if m and m.group(1) not in('','-') else None
out=[]
for f in F:
  p=f['properties'];t=p.get('slip_type') or 'Unknown'
  if t not in types:types.append(t)
  pts=[];last=None
  for c in f['geometry']['coordinates']:
    x,y=c[0],c[1]
    q=(round(x,2),round(y,2))
    if q!=last:pts.append(q);last=q
  if len(pts)<2:continue
  if len(pts)>3:pts=[pts[0]]+pts[1:-1:2]+[pts[-1]]
  out.append([p.get('name') or '',types.index(t),num(p.get('net_slip_rate')),p.get('catalog_name') or '',[c for q in pts for c in q]])
J={'source':'GEM Global Active Faults Database (Styron, R. & Pagani, M. 2020, Earthquake Spectra 36(1_suppl):160-180, doi:10.1177/8755293020944182); simplified for Panorae, coordinates rounded to 0.01 deg and thinned',
   'licence':'CC BY-SA 4.0 (this derived file is shared under the same licence)','types':types,'faults':out}
json.dump(J,open(sys.argv[1]+'/faults.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print(len(out),types)
