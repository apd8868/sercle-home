# Build Panorae places.json from Natural Earth 10m (public domain): country label points + populated places.
import json,sys
L=['EN','ZH','ZHT','ES','FR','JA','KO']
def names(p,base):
  out=[]
  for k in L:
    v=p.get('NAME_'+k) or p.get('name_'+k.lower())
    out.append(v if v else None)
  out[0]=out[0] or base
  # compact: null where equal to English
  return [out[0]]+[(x if x and x!=out[0] else 0) for x in out[1:]]
pp=json.load(open('ne_10m_populated_places.geojson',encoding='utf-8'))['features']
cc=json.load(open('ne_10m_admin_0_countries.geojson',encoding='utf-8'))['features']
countries=[]
for f in cc:
  p=f['properties'];x,y=p.get('LABEL_X'),p.get('LABEL_Y')
  if x is None:continue
  iso=p.get('ISO_A2_EH') or p.get('ISO_A2');iso=iso if iso and iso!='-99' else 0
  countries.append(['country',round(x,3),round(y,3),p.get('MIN_LABEL',5),iso,names(p,p['NAME'])])
places=[]
for f in pp:
  p=f['properties'];lon,lat=f['geometry']['coordinates']
  kind='capital' if p['ADM0CAP'] else ('city')
  places.append([kind,round(lon,4),round(lat,4),p.get('MIN_ZOOM',6),p['SCALERANK'],names(p,p['NAME']),p.get('POP_MAX') or 0,1 if (p.get('MEGACITY') or p.get('WORLDCITY')) else 0])
out={'source':'Natural Earth 10m admin_0_countries (label points) + populated_places, v5.1.x via nvkelso/natural-earth-vector (public domain)','fetched':sys.argv[1],
 'fields':{'countries':['kind','lon','lat','minLabel','ISO 3166-1 alpha-2 (0 = none; display name from Intl.DisplayNames, else names)','names[en,zh-CN,zh-TW,es,fr,ja,ko] (0 = same as en)'],'places':['kind','lon','lat','minZoom','scalerank','names','popMax','world/megacity']},
 'countries':countries,'places':places}
s=json.dumps(out,ensure_ascii=False,separators=(',',':'))
open(sys.argv[2],'w',encoding='utf-8').write(s)
print(len(countries),len(places),len(s.encode())//1024,'KB')
