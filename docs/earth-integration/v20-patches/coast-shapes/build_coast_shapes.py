# coast-shapes.json: 8 of the 37 Natural Earth 1:10m geography regions of class Coast (public domain), query-only (not drawn
# as globe labels): outer rings at full detail, 3 decimals; record [en, lon, lat (a point inside), 'a',
# [flat rings], [], 'Coast', [en, zh-CN, zh-TW, es, fr, ja, ko], wikidata]. Names are the Natural Earth NAME_* fields;
# Chinese script normalised with zhconv (NAME_ZH -> simplified, NAME_ZHT or NAME_ZH -> traditional).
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
# Kept after model review earth-052 (2026-12-28): only coasts whose Natural Earth outline matches the named coast.
# Left out: French Riviera (outline runs to 9.5 E over the Italian Riviera), Wild Coast (covers Durban and Port Alfred),
# all 22 Antarctic coasts and King Frederick VI Coast (ice-sheet wedges reaching 200-400 km inland; Prince Harald /
# Prince Olav shifted), Ivory Coast (names are the country's), and regions that are not coasts (Dalmatia, Levant,
# Fiordland, Marlborough Sounds, Sea Islands).
KEEP={'Skeleton Coast','Grain Coast','Slave Coast','Gold Coast','Eighty Mile Beach','Malabar Coast','Coromandel Coast','Mosquito Coast'}
# French names Natural Earth leaves in English or Spanish; zh-TW over-conversion by zhconv (託 -> 托 in transliterations).
FIX={'Gold Coast':{4:'Côte-de-l’Or'},'Grain Coast':{4:'Côte des Graines'},'Mosquito Coast':{4:'Côte des Mosquitos',2:'莫斯基托斯海岸'}}
out=[];V=0
for f in NE:
    p=f['properties']
    if p['FEATURECLA']!='Coast' or p['NAME_EN'] not in KEEP:continue
    g=f['geometry'];polys=[g['coordinates']] if g['type']=='Polygon' else g['coordinates']
    rings=[]
    for P in polys:
        r=P[0];q=r
        if len(q)<4:q=r
        rings.append([[round(x,3),round(y,3)] for x,y in q])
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
    zh=p.get('NAME_ZH') or '';zht=p.get('NAME_ZHT') or zh
    names=[p['NAME_EN'],zhconv.convert(zh,'zh-cn'),zhconv.convert(zht,'zh-tw'),p.get('NAME_ES') or p['NAME_EN'],p.get('NAME_FR') or p['NAME_EN'],p.get('NAME_JA') or p['NAME_EN'],p.get('NAME_KO') or p['NAME_EN']]
    for k,v in FIX.get(p['NAME_EN'],{}).items():names[k]=v
    V+=sum(len(r) for r in rings)
    out.append([p['NAME_EN'],round(pt[0],3),round(pt[1],3),'a',[[c for xy in r for c in xy] for r in rings],[],'Coast',names,p.get('WIKIDATAID')])
doc={'source':'Natural Earth 1:10m geography regions of class Coast (public domain), naturalearthdata.com: 8 named coasts whose outline matches the coast (29 others left out after review earth-052: misplaced or oversized outlines, Antarctic ice-sheet wedges, non-coast regions, country names), outlines at full detail, names from the Natural Earth NAME_* fields (Chinese script normalised with zhconv; 3 French names and 1 zh-TW name corrected). Query only: a click inside or within 7 km of an outline names the coast.','features':out}
s=json.dumps(doc,ensure_ascii=False,separators=(',',':'));open('coast-shapes.json','w',encoding='utf-8').write(s)
print('coasts',len(out),'vertices',V,'bytes',len(s.encode()))
for o in out[:6]:print(o[0],o[1],o[2],o[7][1],o[7][2])
