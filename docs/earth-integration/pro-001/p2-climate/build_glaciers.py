# Natural Earth 10m glaciated areas + Antarctic ice shelves (public domain) -> compact Panorae file.
# Each polygon: [kind 0 glaciated / 1 ice shelf, name, [outer flat coords], [[hole flat coords]...]], coords rounded 0.01 deg.
import json,sys
def ring(r):
  out=[];last=None
  for c in r:
    q=(round(c[0],2),round(c[1],2))
    if q!=last:out.append(q);last=q
  return [v for q in out for v in q] if len(out)>=4 else None
polys=[]
for kind,f in [(0,'ne/ne_10m_glaciated_areas.geojson'),(1,'ne/ne_10m_antarctic_ice_shelves_polys.geojson')]:
  for ft in json.load(open(f,encoding='utf-8'))['features']:
    g=ft['geometry'];P=[g['coordinates']] if g['type']=='Polygon' else g['coordinates']
    for p in P:
      o=ring(p[0])
      if o:polys.append([kind,ft['properties'].get('name') or '',o,[h for h in (ring(x) for x in p[1:]) if h]])
json.dump({'source':'Natural Earth 10m glaciated areas and Antarctic ice shelves (public domain), rounded to 0.01 deg','polys':polys},open(sys.argv[1]+'/glaciers.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print(len(polys),sum(len(p[2]) for p in polys)//2)
