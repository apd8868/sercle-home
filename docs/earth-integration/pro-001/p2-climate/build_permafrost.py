# Obu et al. (2019) Northern Hemisphere permafrost, 2000-2016, 10 km (PANGAEA 888600, CC BY 3.0, ESA GlobPermafrost).
# Source grid: EPSG:3995 polar stereographic (WGS84, lat_ts 71N, lon0 0). Resampled by inverse mapping (nearest cell)
# to 25N-90N: PNG 0.1 deg coloured by zone (from PerProb: continuous >=0.9, discontinuous 0.5-0.9, sporadic 0.1-0.5,
# isolated >0-0.1), int16 grid 0.25 deg of [PerProb x1000, MAGT x100].
import sys,json,h5py,numpy as np
from PIL import Image
O=sys.argv[1];h=h5py.File('dl/pex10.nc','r')
X=h['x'][:];Y=h['y'][:];P=h['PerProb'][:];M=h['MAGT'][:];P[P>1e30]=np.nan;M[M>1e30]=np.nan
a=6378137.0;f=1/298.257223563;e=np.sqrt(2*f-f*f)
def tf(p):s=np.sin(p);return np.tan(np.pi/4-p/2)/((1-e*s)/(1+e*s))**(e/2)
pc=np.radians(71);mc=np.cos(pc)/np.sqrt(1-e*e*np.sin(pc)**2);tc=tf(pc)
def xy(lat,lon):r=a*mc*tf(np.radians(lat))/tc;L=np.radians(lon);return r*np.sin(L),-r*np.cos(L)
# check the formula against the file's own latitude/longitude arrays
la=h['latitude'][:];lo=h['longitude'][:];ii,jj=np.array([300,1000,1700]),np.array([400,1100,1900])
cx,cy=xy(la[ii,jj],lo[ii,jj]);print('projection check (m):',np.round(cx-X[jj]),np.round(cy-Y[ii]))
dx=X[1]-X[0];dy=Y[1]-Y[0]
def sample(res):
  lats=np.arange(90-res/2,25,-res);lons=np.arange(-180+res/2,180,res);LO,LA=np.meshgrid(lons,lats)
  x,y=xy(LA,LO);j=np.round((x-X[0])/dx).astype(int);i=np.round((y-Y[0])/dy).astype(int)
  ok=(i>=0)&(i<len(Y))&(j>=0)&(j<len(X));i=np.clip(i,0,len(Y)-1);j=np.clip(j,0,len(X)-1)
  p=np.where(ok,P[i,j],np.nan);m=np.where(ok,M[i,j],np.nan);return lats,p,m
_,p,_=sample(0.1)
Z=[(0.9,(60,40,160)),(0.5,(110,110,220)),(0.1,(160,190,240)),(1e-6,(215,230,250))]
img=np.zeros(p.shape+(4,),np.uint8)
for lo_,c in reversed(Z):
  s=(p>=lo_);img[s,:3]=c;img[s,3]=200
Image.fromarray(img,'RGBA').save(f'{O}/permafrost.png',optimize=True)
lats,p2,m2=sample(0.25)
g=np.stack([np.where(np.isnan(p2),-32768,np.round(p2*1000)),np.where(np.isnan(m2),-32768,np.round(m2*100))]).astype('<i2');g.tofile(f'{O}/permafrost.i16')
w=np.cos(np.radians(lats))[:,None]*np.ones_like(p2);area=lambda s:float(np.nansum(w*s)*(0.25*111.195)**2/1e6)
zones={'continuous':area(p2>=0.9),'discontinuous':area((p2>=0.5)&(p2<0.9)),'sporadic':area((p2>=0.1)&(p2<0.5)),'isolated':area((p2>0)&(p2<0.1)),'probability_weighted':float(np.nansum(w*np.nan_to_num(p2))*(0.25*111.195)**2/1e6)}
json.dump({'source':'Obu et al. 2019 (PANGAEA 888600), Northern Hemisphere permafrost 2000-2016, 10 km, CC BY 3.0, ESA GlobPermafrost','png':{'north':90,'south':25,'res':0.1},'grid':{'lat0':89.875,'lon0':-179.875,'res':0.25,'nlat':p2.shape[0],'nlon':p2.shape[1],'order':'[PerProb x1000, MAGT x100], rows north to south; int16 LE, -32768 = no data'},'zones_million_km2':{k:round(v,2) for k,v in zones.items()}},open(f'{O}/permafrost.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print(zones)
