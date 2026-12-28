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
DROP_NAMES={'Comoros'}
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
    w=WD.get(p.get('WIKIDATAID')) if p.get('WIKIDATAID') else None
    if not w:drop[p['NAME_EN']]='no Wikidata item';continue
    if set(w['p31'])&DROP_TYPES:drop[p['NAME_EN']]='country or region item';continue
    if p['NAME_EN'] in DROP_NAMES:drop[p['NAME_EN']]='item is one island';continue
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
    L={k:clean(v) for k,v in w['labels'].items()}
    zs=L.get('zhCN') or L.get('zh') or L.get('zhTW');zt=L.get('zhTW') or L.get('zh') or L.get('zhCN')
    names=[L.get('en') or p['NAME_EN'],zhconv.convert(zs,'zh-cn') if zs else None,zhconv.convert(zt,'zh-tw') if zt else None,L.get('es'),L.get('fr'),L.get('ja'),L.get('ko')]
    if not all(names):drop[p['NAME_EN']]='missing labels: '+','.join(k for k,v in zip(['en','zh-CN','zh-TW','es','fr','ja','ko'],names) if not v);continue
    c=w.get('coord')
    if c:
        ins=any(inring(c[1],c[0],r) for r in rings)
        if not ins:
            dmin=min(gkm(c[0],c[1],y,x) for r in rings for x,y in r)
            if dmin>50:drop[p['NAME_EN']]='Wikidata coordinate %.0f km from the outline'%dmin;continue
    # zhconv over-converts transliterations (克裡特, 斯裡蘭卡, 塔塔科託): Taiwan usage writes 里 and 托 in place names.
    names[2]=names[2].replace('裡','里').replace('託','托')
    # Natural Earth NAME_ES in capitals for 4 islands (SRI LANKA, TASMANIA, ISLANDIA, MADAGASCAR).
    V+=sum(len(r) for r in rings)
    out.append([names[0],round(pt[0],3),round(pt[1],3),'a',[[c for xy in r for c in xy] for r in rings],[],'Group',names,p.get('WIKIDATAID')])
doc={'source':'Natural Earth 1:10m geography regions of class Island group (public domain), naturalearthdata.com, %d of 160 kept; outlines simplified (Douglas-Peucker %.3f deg); names = Wikidata item labels read %s (CC0; Chinese scripts normalised with zhconv, zh-TW 裡/託 written 里/托, disambiguators in brackets removed). Left out: no item, country / sovereign state / region items, missing labels, item coordinate over 50 km from the outline. Query only, and only for a click on land (the outlines are hulls over sea).'%(len(out),TOL,json.load(open('wd-groups.json',encoding='utf-8'))['read'][:10]),'features':out}
json.dump(drop,open('group-dropped.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
s=json.dumps(doc,ensure_ascii=False,separators=(',',':'));open('group-shapes.json','w',encoding='utf-8').write(s)
print('groups',len(out),'vertices',V,'bytes',len(s.encode()),st)
