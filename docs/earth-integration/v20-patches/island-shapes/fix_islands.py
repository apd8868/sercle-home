# Island outline accuracy (2026-12-29, earth-067 review): rebuild from the 47abe81 island data (is-base.json) and
# lake-shapes.json with Wikidata P625/P2046 (wd-facts.json). Replaces the fba2181 drop and the first 2c0ab46 rule.
#  Sea islands: a record becomes an approximate circle (centre P625, Wikidata area, radius >= 0.1 km, 16 vertices,
#   label point = P625, field 9 'approx') when its outline is a Natural Earth 4-corner marker (one 5-point ring), or when
#   it is coarse (every ring <= 10 vertices), its area is outside 0.5-2x Wikidata AND P625 lies outside it (Huahine).
#  Lake islands (field 9 'lake'): field 10 = the lake's English name (the matcher skips that lake for a click inside the
#   island). A hole outside 0.5-2x Wikidata becomes a circle as above and the hole is removed from lake-shapes.json
#   (Likoma, Chizumulu in Lake Malawi), so the open water there is inside the lake again.
# Writes island-shapes.json, lake-shapes.json (argv 2, 3: output paths) and area-evidence.json.
import json,sys,math
B=json.load(open('is-base.json',encoding='utf-8'));LK=json.load(open(sys.argv[1],encoding='utf-8'));F=json.load(open('wd-facts.json',encoding='utf-8'))
R=6371.0088;rad=math.pi/180
def area(fl):
    s=0;n=len(fl)
    for i in range(0,n,2):
        j=(i-2)%n;s+=(fl[i]-fl[j])*rad*(2+math.sin(fl[j+1]*rad)+math.sin(fl[i+1]*rad))
    return abs(s*R*R/2)
def inr(x,y,fl):
    c=False;n=len(fl);j=n-2
    for i in range(0,n,2):
        xi,yi,xj,yj=fl[i],fl[i+1],fl[j],fl[j+1]
        if (yi>y)!=(yj>y) and x<(xj-xi)*(y-yi)/(yj-yi)+xi:c=not c
        j=i
    return c
def circle(lo,la,km2):
    r=max(0.1,math.sqrt(km2/math.pi));ring=[]
    for k in range(16):
        t=2*math.pi*k/16;ring+=[round(lo+r/(111.32*math.cos(math.radians(la)))*math.cos(t),5),round(la+r/110.57*math.sin(t),5)]
    return ring+ring[:2]
ev=[];na=0;nl=0;removed=[]
for f in B['features']:
    while len(f)<10:f.append(None)
    w=F['items'].get(f[8]) or {};wa=w.get('area_km2');a=sum(area(r) for r in f[4]);ratio=round(a/wa,2) if wa else None
    outside=w.get('lon') is not None and not any(inr(w['lon'],w['lat'],r) for r in f[4])
    e={'en':f[0],'q':f[8],'kind':f[9] or 'island','ring_km2':round(a,2),'vertices':[len(r)//2-1 for r in f[4]],'wikidata_km2':wa,'wikidata_area_values':w.get('area_values'),'ratio':ratio,'p625_outside':outside,'action':'kept'}
    if f[9]=='lake':
        lake=[l for l in LK['features'] if len(l)>5 and any(h==f[4][0] for h in (l[5] or []))];assert len(lake)==1,f[0]
        f.append(lake[0][0]) if len(f)<11 else None;f[10]=lake[0][0]
        if ratio is not None and not 0.5<=ratio<=2:
            lake[0][5]=[h for h in lake[0][5] if h!=f[4][0]];removed.append(f[0]);f[4]=[circle(w['lon'],w['lat'],wa)];f[1],f[2]=round(w['lon'],4),round(w['lat'],4)
            e['action']='circle; hole removed from '+lake[0][0];nl+=1
        else:e['action']='kept (ring = hole of '+lake[0][0]+')'
    else:
        marker=len(f[4])==1 and len(f[4][0])==10
        coarse=all(len(r)<=22 for r in f[4]) and ratio is not None and not 0.5<=ratio<=2 and outside
        if (marker or coarse) and wa:
            f[4]=[circle(w['lon'],w['lat'],wa)];f[1],f[2]=round(w['lon'],4),round(w['lat'],4);f[9]='approx';na+=1;e['action']='circle ('+('4-corner marker' if marker else 'coarse, outside 0.5-2x, P625 outside')+')'
    if len(f)==10 and f[9] is None:f.pop()
    ev.append(e)
s=B['source']
s+=' %d records approximated by circles from the Wikidata coordinate and area (P625, P2046, read %s; Natural Earth 4-corner markers, or coarse outlines outside 0.5-2x the area with the coordinate outside), field 9 approx; lake islands with field 10 = their lake, %d approximated the same way (holes removed from lake-shapes.json: %s).'%(na,F['read'][:10],nl,', '.join(removed))
B['source']=s
open(sys.argv[2],'w',encoding='utf-8').write(json.dumps(B,ensure_ascii=False,separators=(',',':')))
if removed:LK['source']=LK.get('source','')+' Island holes removed (inflated 1:50m holes; the islands are approximate circles in island-shapes.json, 2026-12-29): '+', '.join(removed)+'.'
open(sys.argv[3],'w',encoding='utf-8').write(json.dumps(LK,ensure_ascii=False,separators=(',',':')))
json.dump({'read':F['read'],'source':F['source'],'rule':'see fix_islands.py header','records':ev},open('area-evidence.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print('approx',na,'lake circles',nl,removed,'records',len(B['features']));print([e['en']+': '+e['action'] for e in ev if e['action']!='kept' and not e['action'].startswith('kept')])
