# P4.2: IHO-IOC GEBCO Gazetteer of Undersea Feature Names (IHO DCDB / NOAA NCEI ArcGIS service Undersea_Features,
# layers Point/Line/Polygon; citation requested: "IHO-IOC GEBCO Gazetteer of Undersea Feature Names, www.gebco.net").
# Output: seafeatures.json {types, f:[[kind(0 pt,1 line,2 poly), typeIdx, name, id, extent_km, lon, lat, coords]]}
# extent_km = great-circle diagonal of the feature's bounding box (0 for points); label anchor = centroid of vertices.
import sys,json,glob,math
F=[]
for f in sorted(glob.glob('l*.geojson')):F.extend(json.load(open(f,encoding='utf-8'))['features'])
types=sorted({x['properties']['TYPE'] or 'Unknown' for x in F});ti={t:i for i,t in enumerate(types)}
def hav(a,b):
  la1,lo1,la2,lo2=map(math.radians,(a[1],a[0],b[1],b[0]));h=math.sin((la2-la1)/2)**2+math.cos(la1)*math.cos(la2)*math.sin((lo2-lo1)/2)**2;return 2*6371*math.asin(min(1,math.sqrt(h)))
out=[];seen=set()
for x in F:
  g=x['geometry'];p=x['properties']
  if not g:continue
  t=g['type'];kind=0 if 'Point' in t else 1 if 'Line' in t else 2
  if t=='Point':parts=[[g['coordinates']]]
  elif t=='MultiPoint':parts=[g['coordinates']]
  elif t=='LineString':parts=[g['coordinates']]
  elif t=='MultiLineString':parts=g['coordinates']
  elif t=='Polygon':parts=[g['coordinates'][0]]
  else:parts=[r[0] for r in g['coordinates']]
  pts=[c for part in parts for c in part]
  xs=[c[0] for c in pts];ys=[c[1] for c in pts]
  ext=0 if kind==0 else round(hav([min(xs),min(ys)],[max(xs),max(ys)]))
  # centroid of vertices (dateline-safe via unit vectors)
  vx=sum(math.cos(math.radians(c[1]))*math.cos(math.radians(c[0])) for c in pts);vy=sum(math.cos(math.radians(c[1]))*math.sin(math.radians(c[0])) for c in pts);vz=sum(math.sin(math.radians(c[1])) for c in pts)
  lon=round(math.degrees(math.atan2(vy,vx)),3);lat=round(math.degrees(math.atan2(vz,math.hypot(vx,vy))),3)
  key=(p['FEATURE_ID'],kind)
  if key in seen:continue
  seen.add(key)
  out.append([kind,ti[p['TYPE'] or 'Unknown'],p['NAME'] or '',p['FEATURE_ID'],ext,lon,lat,None if kind==0 else [[[round(c[0],3),round(c[1],3)] for c in part] for part in parts]])
json.dump({'source':'IHO-IOC GEBCO Gazetteer of Undersea Feature Names, www.gebco.net (IHO DCDB / NOAA NCEI service Undersea_Features)','retrieved':'2027-01-01','types':types,'fields':['kind 0 point 1 line 2 polygon','type index','name','GEBCO feature id','extent km','label lon','label lat','coordinates'],'f':out},open(sys.argv[1]+'/seafeatures.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
import os;print(len(out),'features',len(types),'types',os.path.getsize(sys.argv[1]+'/seafeatures.json'),'bytes')
m=[o[:7] for o in out if o[2]=='Mariana'];print(m)
