# Longitude prefilter (2026-12-28; earth-054 ran 51 ms per query on the VM against a 40 ms check, islands added ~35%
# on the host): loadShapes also stores each outline's longitude extent (f.lonb = [min, max], or null when a ring
# crosses 180 degrees or spans more than 180). far(f,lat,lon,km) is true only when the click is provably more than km
# from the extent: the band test as before, plus a longitude gap converted with the cosine of the highest latitude of
# the band and the click (no longitude test above 80 degrees). Exact: results are unchanged (grid compared in the
# regression). Runs after apply_is.py.
import sys,os
D=sys.argv[1];p=os.path.join(D,'earth-natural.js');s=open(p,encoding='utf-8',newline='').read()
def rep(a,b):
    global s
    assert s.count(a)==1,a[:70];s=s.replace(a,b)
rep("for(const f of d.features){let a=90,b=-90;for(const fl of f[4])for(let i=1;i<fl.length;i+=2){if(fl[i]<a)a=fl[i];if(fl[i]>b)b=fl[i];}f.band=[a,b];",
    "for(const f of d.features){let a=90,b=-90,x0=Infinity,x1=-Infinity,wrap=false;for(const fl of f[4].concat(f[5]||[]))for(let i=1;i<fl.length;i+=2){if(fl[i]<a)a=fl[i];if(fl[i]>b)b=fl[i];const x=fl[i-1];if(x<x0)x0=x;if(x>x1)x1=x;if(i>1&&Math.abs(x-fl[i-3])>180)wrap=true;}f.band=[a,b];f.lonb=wrap||x1-x0>180?null:[x0,x1];")
rep("function gc(a,b,c,d){","// True when (lat,lon) is provably farther than km from outline f (its latitude band, then its longitude extent).\nfunction far(f,lat,lon,km){const g=km/111.19;if(lat<f.band[0]-g||lat>f.band[1]+g)return true;const b=f.lonb;if(!b)return false;\n const m=Math.max(Math.abs(lat),Math.abs(f.band[0]),Math.abs(f.band[1]));if(m>80)return false;\n const d=lon>=b[0]&&lon<=b[1]?0:Math.min(((b[0]-lon)%360+360)%360,((lon-b[1])%360+360)%360);return d*111.19*Math.cos(m*Math.PI/180)>km;}\nfunction gc(a,b,c,d){")
rep("const g=(rr+1)/111.19;if(lat<f.band[0]-g||lat>f.band[1]+g)km=Infinity;","if(far(f,lat,lon,rr+1))km=Infinity;")
rep("if(lat<f.band[0]-0.1||lat>f.band[1]+0.1)continue;const m=shapeKm(lat,lon,f,false);if(m.km>7)continue;","if(far(f,lat,lon,8))continue;const m=shapeKm(lat,lon,f,false);if(m.km>7)continue;")
rep("if(lat<f.band[0]-0.1||lat>f.band[1]+0.1)continue;const m=shapeKm(lat,lon,f,false);if(m.km>2)continue;","if(far(f,lat,lon,3))continue;const m=shapeKm(lat,lon,f,false);if(m.km>2)continue;")
open(p,'w',encoding='utf-8',newline='').write(s);print('applied bbox prefilter')
