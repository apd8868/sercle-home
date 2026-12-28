# Mainland pieces inside island-group hulls (review earth-058: Cold Bay on the Alaska Peninsula was inside the
# Aleutian Islands hull). Mainland = Natural Earth 1:10m land polygons over 5 million km2 (Afro-Eurasia, the Americas,
# Antarctica, Australia). Each piece is the mainland outer ring clipped to the group's bounding box (plus 0.2 deg).
import json,math,sys
def area_km2(r):
    R=6371.0;a=0
    for i in range(len(r)-1):
        x1,y1=r[i];x2,y2=r[i+1];a+=math.radians(x2-x1)*(2+math.sin(math.radians(y1))+math.sin(math.radians(y2)))
    return abs(a*R*R/2)
def mainland(path):
    d=json.load(open(path,encoding='utf-8'));out=[]
    for f in d['features']:
        g=f['geometry'];P=[g['coordinates']] if g['type']=='Polygon' else g['coordinates']
        for p in P:
            if area_km2(p[0])>5e6:out.append(p[0])
    return out
def clip(ring,x0,y0,x1,y1):
    def cl(pts,inside,inter):
        o=[]
        for i in range(len(pts)):
            a,b=pts[i-1],pts[i]
            if inside(b):
                if not inside(a):o.append(inter(a,b))
                o.append(b)
            elif inside(a):o.append(inter(a,b))
        return o
    def ix(a,b,x):t=(x-a[0])/(b[0]-a[0]);return [x,a[1]+t*(b[1]-a[1])]
    def iy(a,b,y):t=(y-a[1])/(b[1]-a[1]);return [a[0]+t*(b[0]-a[0]),y]
    pts=[list(p) for p in ring[:-1]]
    for ins,inter in [(lambda p:p[0]>=x0,lambda a,b:ix(a,b,x0)),(lambda p:p[0]<=x1,lambda a,b:ix(a,b,x1)),(lambda p:p[1]>=y0,lambda a,b:iy(a,b,y0)),(lambda p:p[1]<=y1,lambda a,b:iy(a,b,y1))]:
        pts=cl(pts,ins,inter)
        if not pts:return None
    return pts+[pts[0]]
def inring(x,y,r):
    c=False;j=len(r)-1
    for i in range(len(r)):
        xi,yi=r[i][0],r[i][1];xj,yj=r[j][0],r[j][1]
        if (yi>y)!=(yj>y) and x<(xj-xi)*(y-yi)/(yj-yi)+xi:c=not c
        j=i
    return c
def pieces(rings,ML,pad=0.2):
    xs=[x for r in rings for x,y in r];ys=[y for r in rings for x,y in r]
    x0,x1,y0,y1=min(xs)-pad,max(xs)+pad,min(ys)-pad,max(ys)+pad
    out=[]
    for m in ML:
        c=clip(m,x0,y0,x1,y1)
        if not c or len(c)<4:continue
        # keep the piece only if the hull actually covers some of it (a hull vertex inside it, or a piece vertex inside the hull)
        if any(inring(x,y,c) for r in rings for x,y in r[::max(1,len(r)//200)]) or any(inring(x,y,r) for x,y in c[::max(1,len(c)//400)] for r in rings):out.append(c)
    return out
if __name__=='__main__':
    ML=mainland(sys.argv[1]);print('mainland polygons',len(ML),[round(area_km2(m)/1e6,1) for m in ML])
    G=json.load(open('group-shapes.json',encoding='utf-8'))['features']
    for f in G:
        p=pieces([[r[i:i+2] for i in range(0,len(r),2)] for r in f[4]],ML)
        if p:print(f[0],len(p),sum(len(x) for x in p))
