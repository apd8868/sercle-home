# group-shapes.json: Natural Earth 1:10m Island group regions with names from Wikidata labels (see below). Built from build_island.py.
# island-shapes.json: 293 of the 295 Natural Earth 1:10m geography regions of class Island (public domain), query-only; record
# [en, lon, lat (a point inside), 'a', [flat rings], [], 'Island', [en, zh-CN, zh-TW, es, fr, ja, ko], wikidata].
import json,sys,math,zhconv
NE=json.load(open(sys.argv[1],encoding='utf-8'))['features']
def dp(p,t):
    if len(p)<3:return p
    a,b=p[0],p[-1];dx,dy=b[0]-a[0],b[1]-a[1];L=dx*dx+dy*dy;md=0;mi=0
    for i in range(1,len(p)-1):
        x,y=p[i];u=((x-a[0])*dx+(y-a[1])*dy)/L if L else 0;u=max(0,min(1,u));d=math.hypot(x-a[0]-u*dx,y-a[1]-u*dy)
        if d>md:md,mi=d,i
    if md<=t:return [a,b]
    return dp(p[:mi+1],t)[:-1]+dp(p[mi:],t)
def inring(x,y,r):
    c=False;j=len(r)-1
    for i in range(len(r)):
        xi,yi=r[i];xj,yj=r[j]
        if (yi>y)!=(yj>y) and x<(xj-xi)*(y-yi)/(yj-yi)+xi:c=not c
        j=i
    return c
TOL=float(sys.argv[2]) if len(sys.argv)>2 else 0.005
# Island groups are hulls over sea, so they are used only for a click the elevation sample puts on land (earth-query.js).
# Names: the Wikidata item labels (wd-groups.json, read by wd-groups.mjs), not Natural Earth NAME_* (which transliterate
# 'Islands' in Korean, use 拱门 for archipelago, and mislabel records). Kept only when the item exists, is not a country,
# sovereign state or geographic region, all 7 labels exist (Chinese scripts may be derived from each other with zhconv),
# and the item coordinate is inside or within 50 km of the outline. Comoros: the item is Grande Comore (one island).
WD=json.load(open('wd-groups.json',encoding='utf-8'))['items']
DROP_TYPES={'Q6256','Q3624078','Q82794'}
# Review earth-058 (2026-12-28):
# - argv[3] = Natural Earth 1:10m land (public domain): mainland polygons (over 5 million km2) clipped to each hull are
#   stored as field 9; a click inside one is never named by the group (Cold Bay, Alaska Peninsula, was 'Aleutian Islands').
# - An item that is one island (no archipelago type Q33837, no group word in its English label) is not used for a hull
#   that holds two or more land polygons over 10 km2 (Comoros = Grande Comore, New Georgia, Whitsunday, Babuyan).
#   'One island' = P31 island (Q23442), volcanic island (Q1161185) or autonomous island of the Comoros (Q20732232) without archipelago (Q33837) or island group (Q1402592).
# - Records split at 180 degrees share the item of their same-name half (Lau Group); the coordinate test uses all halves.
# - Names from the Wikipedia article titles (sitelinks, read 2026-12-28) where the item labels name something else:
#   Outer Hebrides zh (labels are the council area Eilean Siar), Ralik es (English word order), Channel Islands of
#   California zh/ja/ko (the labels are those of the British Channel Islands; titles carry the California qualifier).
# - Drop reasons are keyed by name with the record's label point, so two records of one name keep their own reasons.
TITLES={'Q80967':{'zhCN':'外赫布里底群岛','zhTW':'外赫布里底群島'},'Q697840':{'es':'Cadena Ralik'},
 'Q306147':{'zhCN':'海峡群岛（加利福尼亚州）','zhTW':'海峽群島（加利福尼亞州）','ja':'チャンネル諸島（カリフォルニア州）','ko':'채널 제도 (캘리포니아주)'}}
from mainland import mainland,pieces,area_km2
ML=mainland(sys.argv[3])
LP=[]
for lf in json.load(open(sys.argv[3],encoding='utf-8'))['features']:
    g=lf['geometry']
    for P in ([g['coordinates']] if g['type']=='Polygon' else g['coordinates']):
        a=area_km2(P[0])
        if 10<a<5e6:xs=[x for x,y in P[0]];ys=[y for x,y in P[0]];LP.append((P[0],min(xs),max(xs),min(ys),max(ys)))
def islands_in(rs):
    xs=[x for r in rs for x,y in r];ys=[y for r in rs for x,y in r];n=0
    for r,x0,x1,y0,y1 in LP:
        if x1<min(xs) or x0>max(xs) or y1<min(ys) or y0>max(ys):continue
        smp=r[::max(1,len(r)//50)]
        if sum(1 for x,y in smp if any(inring(x,y,h) for h in rs))>=len(smp)*0.5:n+=1
    return n
SAME={};RAW={}
for f in NE:
    p=f['properties']
    if p.get('FEATURECLA')!='Island group':continue
    g=f['geometry'];RAW.setdefault(p['NAME_EN'],[]).extend(P[0] for P in ([g['coordinates']] if g['type']=='Polygon' else g['coordinates']))
    if p.get('WIKIDATAID'):SAME[p['NAME_EN']]=p['WIKIDATAID']
def key(p):return '%s @%.1f,%.1f'%(p['NAME_EN'],p['_y'],p['_x'])
import re
def clean(x):return re.sub(r'\s*[（(][^)）]*[)）]\s*$','',x).strip() if x else x
def gkm(a,b,c,d):
    R=math.pi/180;x=math.sin((c-a)*R/2)**2+math.cos(a*R)*math.cos(c*R)*math.sin((d-b)*R/2)**2;return 12742*math.asin(min(1,math.sqrt(x)))
drop={}
out=[];V=0;st={}
for f in NE:
    p=f['properties'];cl=p['FEATURECLA']
    # Island groups left out: their Natural Earth polygons are hulls over open sea (Polynesia, Maldives, Canaries).
    if cl!='Island group':continue
    _g=f['geometry']['coordinates'];_v=_g[0][0] if f['geometry']['type']=='Polygon' else _g[0][0][0];p=dict(p,_x=_v[0],_y=_v[1])
    if not p.get('WIKIDATAID') and SAME.get(p['NAME_EN']):p=dict(p,WIKIDATAID=SAME[p['NAME_EN']])
    w=WD.get(p.get('WIKIDATAID')) if p.get('WIKIDATAID') else None
    if not w:drop[key(p)]='no Wikidata item';continue
    if set(w['p31'])&DROP_TYPES:drop[key(p)]='country or region item';continue
    # Mainland regions Natural Earth files as Island; Flores (Azores) carries the Wikidata item of Flores, Indonesia.
    if p['NAME_EN'] in ('Labrador','Nova Scotia'):continue
    if p['NAME_EN']=='Flores' and p.get('WIKIDATAID')=='Q148440':p=dict(p,WIKIDATAID=None)
    g=f['geometry'];polys=[g['coordinates']] if g['type']=='Polygon' else g['coordinates']
    rings=[]
    for P in polys:
        q=dp(P[0],TOL)
        if len(q)<4:continue
        rings.append([[round(x,3),round(y,3)] for x,y in q])
    if not rings:continue
    big=max(rings,key=len);pt=None
    cx=sum(x for x,_ in big)/len(big);cy=sum(y for _,y in big)/len(big)
    if inring(cx,cy,big):pt=(cx,cy)
    else:
        xs=[x for x,_ in big];ys=[y for _,y in big]
        for k in range(1,60):
            for a in range(k+1):
                x=min(xs)+(max(xs)-min(xs))*a/k
                for b in range(k+1):
                    y=min(ys)+(max(ys)-min(ys))*b/k
                    if inring(x,y,big):pt=(x,y);break
                if pt:break
            if pt:break
    if not pt:st['nopt']=st.get('nopt',0)+1;continue
    raw=RAW[p['NAME_EN']]
    if set(w['p31'])&{'Q23442','Q1161185','Q20732232'} and not set(w['p31'])&{'Q33837','Q1402592'} and not re.search(r'Islands|Archipelago|Group|Chain|Isles',w['labels'].get('en','')):
        k=islands_in([P[0] for P in polys])
        if k>=2:drop[key(p)]='item is one island (%s), outline holds %d islands over 10 km2'%(w['labels'].get('en'),k);continue
    L={k:clean(v) for k,v in w['labels'].items()}
    L.update(TITLES.get(p['WIKIDATAID'],{}))
    zs=L.get('zhCN') or L.get('zh') or L.get('zhTW');zt=L.get('zhTW') or L.get('zh') or L.get('zhCN')
    names=[L.get('en') or p['NAME_EN'],zhconv.convert(zs,'zh-cn') if zs else None,zhconv.convert(zt,'zh-tw') if zt else None,L.get('es'),L.get('fr'),L.get('ja'),L.get('ko')]
    if not all(names):drop[key(p)]='missing labels: '+','.join(k for k,v in zip(['en','zh-CN','zh-TW','es','fr','ja','ko'],names) if not v);continue
    c=w.get('coord')
    if c:
        ins=any(inring(c[1],c[0],r) for r in raw)
        if not ins:
            dmin=min(gkm(c[0],c[1],y,x) for r in raw for x,y in r)
            if dmin>50:drop[key(p)]='Wikidata coordinate %.0f km from the outline'%dmin;continue
    # zhconv over-converts transliterations (克裡特, 斯裡蘭卡, 塔塔科託): Taiwan usage writes 里 and 托 in place names.
    names[2]=names[2].replace('裡','里').replace('託','托')
    # Natural Earth NAME_ES in capitals for 4 islands (SRI LANKA, TASMANIA, ISLANDIA, MADAGASCAR).
    V+=sum(len(r) for r in rings)
    mp=[[c for xy in [[round(x,3),round(y,3)] for x,y in dp(m,TOL)] for c in xy] for m in pieces(rings,ML)]
    V+=sum(len(m)//2 for m in mp)
    out.append([names[0],round(pt[0],3),round(pt[1],3),'a',[[c for xy in r for c in xy] for r in rings],[],'Group',names,p.get('WIKIDATAID')]+([mp] if mp else []))
doc={'source':'Natural Earth 1:10m geography regions of class Island group (public domain), naturalearthdata.com, %d of 160 kept; outlines simplified (Douglas-Peucker %.3f deg); names = Wikidata item labels read %s (CC0; Chinese scripts normalised with zhconv, zh-TW 裡/託 written 里/托, disambiguators in brackets removed; Wikipedia titles for Outer Hebrides zh, Ralik es, Channel Islands of California zh/ja/ko). Left out: no item, country / sovereign state / region items, one-island items on multi-island outlines, missing labels, item coordinate over 50 km from the outline. Field 9: Natural Earth 1:10m mainland clipped to the outline (a click there is not named). Query only, and only for a click on land (the outlines are hulls over sea).'%(len(out),TOL,json.load(open('wd-groups.json',encoding='utf-8'))['read'][:10]),'features':out}
json.dump(drop,open('group-dropped.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
s=json.dumps(doc,ensure_ascii=False,separators=(',',':'));open('group-shapes.json','w',encoding='utf-8').write(s)
print('groups',len(out),'vertices',V,'bytes',len(s.encode()),st)
