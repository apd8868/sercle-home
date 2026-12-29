# Placeholder islands (2026-12-29 04:22 cross-check): 22 Natural Earth 1:10m Island records are 4-corner squares of
# 75-85 km2 (markers, not outlines) for islands of 0.02-40 km2 (Wikidata P2046), so open ocean up to ~6 km away was named
# as the island; 4 of the islands lie outside their square (Wikidata P625). Each square is replaced by a 16-vertex circle
# around the Wikidata coordinate with the Wikidata area (radius >= 0.1 km); label point = that coordinate; field 9
# 'approx'. Atolls: Wikidata area is land only, so most of a lagoon is no longer named. Input placeholder-coords.json.
import json,sys,math
P=json.load(open('placeholder-coords.json',encoding='utf-8'));I=json.load(open(sys.argv[1],encoding='utf-8'))
by={(o['q'],o['en']):o for o in P['out']};n=0
for f in I['features']:
    o=by.get((f[8],f[0]))
    if not o or (len(f)>9 and f[9]=='lake'):continue
    if len(f)>9 and f[9]=='approx':n+=1;continue
    assert len(f[4])==1 and len(f[4][0])==10,(f[0],len(f[4][0]))
    r=max(0.1,math.sqrt(o['wd_km2']/math.pi));lo,la=o['lon'],o['lat'];ring=[]
    for k in range(16):
        t=2*math.pi*k/16;ring+=[round(lo+r/(111.32*math.cos(math.radians(la)))*math.cos(t),5),round(la+r/110.57*math.sin(t),5)]
    ring+=ring[:2];f[1],f[2]=round(lo,4),round(la,4);f[4]=[ring]
    while len(f)<10:f.append(None)
    f[9]='approx';n+=1
src=I['source']
if 'approximate circles' not in src:I['source']=src+' %d Natural Earth placeholder squares (75-85 km2 markers) replaced by approximate circles from the Wikidata coordinate and area (P625, P2046, read %s), field 9 approx.'%(n,P['read'][:10])
open(sys.argv[1],'w',encoding='utf-8').write(json.dumps(I,ensure_ascii=False,separators=(',',':')));print('approx',n)
