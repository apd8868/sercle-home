# Natural Earth 10m reefs (public domain) -> compact Panorae file: list of flat [lon,lat,...] lines, 0.001 deg.
import json,sys
L=[[round(v,3) for c in f['geometry']['coordinates'] for v in c[:2]] for f in json.load(open('ne/ne_10m_reefs.geojson',encoding='utf-8'))['features']]
json.dump({'source':'Natural Earth 10m reefs (public domain); all within 30S-28N; reef type not classified','lines':L},open(sys.argv[1]+'/reefs.json','w',encoding='utf-8'),separators=(',',':'))
print(len(L),sum(len(l) for l in L)//2)
