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
out=[];V=0;st={}
for f in NE:
    p=f['properties'];cl=p['FEATURECLA']
    # Island groups left out: their Natural Earth polygons are hulls over open sea (Polynesia, Maldives, Canaries).
    if cl!='Island':continue
    # Mainland regions Natural Earth files as Island; Flores (Azores) carries the Wikidata item of Flores, Indonesia.
    if p['NAME_EN'] in ('Labrador','Nova Scotia'):continue
    # Flores (Azores, west of 0) carries Q148440, the item of Flores in Indonesia: unlinked; the Indonesian record keeps it.
    if p['NAME_EN']=='Flores' and p.get('WIKIDATAID')=='Q148440' and f['bbox'][0]<0:p=dict(p,WIKIDATAID=None)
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
    zh=p.get('NAME_ZH') or '';zht=p.get('NAME_ZHT') or zh
    names=[p['NAME_EN'],zhconv.convert(zh,'zh-cn'),zhconv.convert(zht,'zh-tw'),p.get('NAME_ES') or p['NAME_EN'],p.get('NAME_FR') or p['NAME_EN'],p.get('NAME_JA') or p['NAME_EN'],p.get('NAME_KO') or p['NAME_EN']]
    # zhconv over-converts transliterations (克裡特, 斯裡蘭卡, 塔塔科託): Taiwan usage writes 里 and 托 in place names.
    names[2]=names[2].replace('裡','里').replace('託','托')
    # Natural Earth NAME_ES in capitals for 4 islands (SRI LANKA, TASMANIA, ISLANDIA, MADAGASCAR).
    if names[3].isupper():names[3]=names[3].title()
    # Natural Earth NAME_EN 'Mainland Tasmania' (the main island): shown as Tasmania.
    if names[0].startswith('Mainland '):names[0]=names[0][9:]
    # Review earth-056 (2026-12-28): the Jeju outline is named 'Chuk-to' with the item of a 35 km distant islet
    # (Q27296123); names and item from Wikidata Q29151 (Jeju Island). Korean 'I.' abbreviations (mixed script) written 섬.
    # Flores (Azores) French name Flores (Florès is the Indonesian island). Puerto Rico zh-TW names the island like zh-CN.
    if p['NAME_EN']=='Chuk-to' and p.get('WIKIDATAID')=='Q27296123':names[0]='Jeju Island';names[4]='île de Jeju';names[6]='제주도';p=dict(p,WIKIDATAID='Q29151')
    if names[6].endswith(' I.'):names[6]=names[6][:-3].replace(' ','')+'섬'
    if p['NAME_EN']=='Flores' and f['bbox'][0]<0:names[4]='Flores'
    if p['NAME_EN']=='Puerto Rico' and names[2]=='波多黎各':names[2]='波多黎各島'
    V+=sum(len(r) for r in rings)
    out.append([names[0],round(pt[0],3),round(pt[1],3),'a',[[c for xy in r for c in xy] for r in rings],[],'Island',names,p.get('WIKIDATAID')])
doc={'source':'Natural Earth 1:10m geography regions of class Island (public domain), naturalearthdata.com: 293 islands (Labrador and Nova Scotia, mainland regions, left out; the 160 Island group polygons are left out: hulls over open sea); outlines simplified (Douglas-Peucker %.3f deg), names from the Natural Earth NAME_* fields (Chinese script normalised with zhconv, zh-TW 裡/託 in transliterations written 里/托; 4 Spanish names in capitals title-cased, English Mainland Tasmania shown as Tasmania; review earth-056: Jeju Island names and item Q29151, Korean I. abbreviations, Flores (Azores) fr, Puerto Rico zh-TW). Query only: a click inside or within 2 km of an outline names the island.'%TOL,'features':out}
s=json.dumps(doc,ensure_ascii=False,separators=(',',':'));open('island-shapes.json','w',encoding='utf-8').write(s)
print('islands',len(out),'vertices',V,'bytes',len(s.encode()),st)
