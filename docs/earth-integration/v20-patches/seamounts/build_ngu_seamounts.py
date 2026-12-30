# Builds assets/data/earth/seamounts-ngu.json from NGU "Undersjøiske fjell" (Dolan, Bjarnadóttir & Lepland 2025, NGU/MAREANO,
# NLOD 2.0; Geonorge uuid 88ad7639-885f-4415-aded-c261f59c0071, Atom feed nedlasting.ngu.no, FGDB read 2026-12-29).
# Peaks (UF_Fjelltopp): summit depth = shallowest depth inside the closed contour polygon of a compiled 2024 depth grid
# (automated analysis, not a spot sounding); relative height; data-quality class from the GEBCO TID grid within 20 km
# (dd > 90 % direct, di 50-90 % direct, ii < 50 % direct). Official GEBCO (SCUFN) names come from the outline polygons
# (UF_Fjellpolygon) by point-in-polygon in the source projection.
# argv: UndersjoiskeFjell.gdb out.json   (needs pyogrio + pyproj)
import json,re,struct,sys
import pyogrio.raw as R
from pyproj import Transformer
gdb,out=sys.argv[1],sys.argv[2]
def read(layer):
    meta,fids,geom,fields=R.read(gdb,layer=layer,return_fids=True);cols=list(meta['fields'])
    return meta,geom,[{c:fields[j][i] for j,c in enumerate(cols)} for i in range(len(geom))]
def rings(wkb):
    # (Multi)Polygon WKB, little or big endian, 2D or with Z/M (ISO or EWKB flags) -> list of polygons, each a list of rings
    o=0;res=[]
    def u32(e):
        nonlocal o;v=struct.unpack(e+'I',wkb[o:o+4])[0];o+=4;return v
    def geomtype():
        nonlocal o;e='<' if wkb[o]==1 else '>';o+=1;t=u32(e)
        z=bool(t&0x80000000);m=bool(t&0x40000000);srid=bool(t&0x20000000);t&=0x0fffffff
        if srid:o+=4  # EWKB: skip the embedded SRID (review earth-079 b8)
        k=t//1000;t%=1000;z=z or k in (1,3);m=m or k in (2,3)
        return e,t,2+z+m
    def poly(e,dim):
        nonlocal o;rs=[]
        for _ in range(u32(e)):
            n=u32(e);pts=[struct.unpack(e+'dd',wkb[o+k*8*dim:o+k*8*dim+16]) for k in range(n)];o+=n*8*dim;rs.append(pts)
        return rs
    e,t,dim=geomtype()
    if t==3:return [poly(e,dim)]
    assert t==6,t
    for _ in range(u32(e)):
        e2,t2,dim2=geomtype();assert t2==3;res.append(poly(e2,dim2))
    return res
def inside(x,y,polys):
    for rs in polys:
        c=False
        for ring in rs:
            j=len(ring)-1
            for i in range(len(ring)):
                xi,yi=ring[i];xj,yj=ring[j]
                if (yi>y)!=(yj>y) and x<(xj-xi)*(y-yi)/(yj-yi)+xi:c=not c
                j=i
        if c:return True
    return False
pm,pg,pf=read('UF_Fjellpolygon');named=[((f['SCUFN'] or '').strip(),rings(bytes(g))) for g,f in zip(pg,pf) if (f['SCUFN'] or '').strip()]  # NULL is not a name (review earth-079 b9)
tm,tg,tf=read('UF_Fjelltopp');tr=Transformer.from_crs(tm['crs'],'EPSG:4326',always_xy=True)
Q={'dd':'direct','di':'partly direct','ii':'indirect'}
rows=[]
for g,f in zip(tg,tf):
    b=bytes(g);e='<' if b[0]==1 else '>';x,y=struct.unpack(e+'dd',b[5:21]);lon,lat=tr.transform(x,y)
    nm=[n for n,ps in named if inside(x,y,ps)]
    assert f['DataKvKl'] in Q,f['DataKvKl']
    rows.append([str(f['Topp_ID']),round(lat,5),round(lon,5),-int(f['ToppDybde']),int(f['ToppRelH']),f['DataKvKl'],re.sub(r' \(SCUFN-\d+\)$','',nm[0]) if nm else ''])
assert all(r[3]>0 for r in rows)
J={'source':'NGU Undersjøiske fjell (undersea mountains), Dolan, Bjarnadóttir & Lepland 2025, NGU/MAREANO, NLOD 2.0 (Norwegian licence for open government data), via Geonorge, read 2026-12-29. Coverage: western Barents Sea, Norwegian Sea, northern North Sea. Summit depth = shallowest value inside the closed contour of a compiled 2024 depth grid (automated analysis, not a spot sounding). Quality = share of directly measured data within 20 km in the GEBCO TID grid: dd > 90 %, di 50-90 %, ii < 50 %. Names: official GEBCO (SCUFN) names of the outline polygons.',
   'fields':['id','lat','lon','summitDepthM','relativeHeightM','quality','name'],'quality':Q,'peaks':rows}
json.dump(J,open(out,'w',encoding='utf-8',newline='\n'),ensure_ascii=False,separators=(',',':'))
print('peaks',len(rows),'named',sum(1 for r in rows if r[6]),sorted({r[6] for r in rows if r[6]}))
