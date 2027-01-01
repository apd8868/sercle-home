# Natural Earth 10m rivers (centerlines) and lakes/reservoirs (public domain) -> compact files for Panorae.
# Lines and rings are thinned to points at least TOL degrees apart (ends kept), coordinates rounded to 0.001 deg.
import json,sys
TOL=0.01
def thin(pts):
  out=[pts[0]]
  for p in pts[1:-1]:
    q=out[-1]
    if abs(p[0]-q[0])>=TOL or abs(p[1]-q[1])>=TOL:out.append(p)
  out.append(pts[-1])
  return [[round(x,3),round(y,3)] for x,y in out]
def parts(g):
  t=g['type'];c=g['coordinates']
  if t=='LineString':return [c]
  if t=='MultiLineString':return c
  if t=='Polygon':return [c[0]]
  if t=='MultiPolygon':return [p[0] for p in c]
  return []
R=json.load(open('src/ne_10m_rivers_lake_centerlines.geojson',encoding='utf-8'))['features']
rivers=[]
for f in R:
  p=f['properties'];ls=[thin(x) for x in parts(f['geometry']) if len(x)>1]
  if ls:rivers.append([p.get('name_en') or p.get('name') or '',int(p.get('scalerank') or 0),1 if p.get('featurecla')=='Lake Centerline' else 0,ls])
L=json.load(open('src/ne_10m_lakes.geojson',encoding='utf-8'))['features']
lakes=[]
for f in L:
  g=f['geometry'];polys=[g['coordinates']] if g['type']=='Polygon' else g['coordinates']
  p=f['properties'];rs=[[thin(r) for r in poly if len(r)>3] for poly in polys if len(poly[0])>3]
  kind={'Lake':0,'Reservoir':1,'Alkaline Lake':2}.get(p.get('featurecla'),0)
  if rs:lakes.append([p.get('name_en') or p.get('name') or '',p.get('name_zh') or 0,int(p.get('scalerank') or 0),kind,rs])
meta={'source':'Natural Earth 10m rivers_lake_centerlines and lakes v5 (public domain), naturalearthdata.com','thinned_deg':TOL}
json.dump({**meta,'rivers':rivers},open(sys.argv[1]+'/rivers.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
json.dump({**meta,'lakes':lakes},open(sys.argv[1]+'/lakes.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print(len(rivers),sum(len(x) for r in rivers for x in r[3]),len(lakes),sum(len(x) for l in lakes for x in l[4]))
