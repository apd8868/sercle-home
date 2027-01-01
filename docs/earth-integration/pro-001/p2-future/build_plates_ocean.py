# (1) Present-day plate velocities, MULLER2019 model (Mueller et al. 2019, Tectonics 38, 1884; model CC BY 4.0, Zenodo
#     11601026) from GPlates Web Service velocity/plate_polygons time=0 east_north (mm/yr), 1 degree grid, snapshot
#     vel_MULLER2019.json -> plates-vel.i32: [ve*10, vn*10, plateid] per node, lat 90..-90, lon -180..179.
# (2) Present-day ocean floor age and full spreading rate, Seton et al. 2020 (G-cubed 21, e2020GC009214; Zenodo
#     6782543, CC BY 4.0), 6 arcmin grids -> 0.25 degree PNG (age colour ramp) + 0.5 degree .i16 (age*10, rate*10).
import sys,json,numpy as np,h5py
from PIL import Image
O=sys.argv[1]
c=np.array(json.load(open('v_MULLER2019.json'))['coordinates'],dtype=float)
V=np.full((181,360,3),-32768,dtype='<i4')
for lon,lat,ve,vn,pid in c:
  if lon>=180:continue
  V[int(round(90-lat)),int(round(lon+180))]=[round(ve*10),round(vn*10),int(pid)]
for r in (0,180):   # the service returns each pole as one point (lon 0): copy it along the pole row
  good=V[r,:,2]!=-32768;assert good.any();V[r,~good]=V[r,good][0]
assert (V[:,:,2]==-32768).sum()==0,(V[:,:,2]==-32768).sum()
V.tofile(O+'/plates-vel.i32')
sp=np.hypot(V[:,:,0],V[:,:,1])/10;print('velocity nodes',V.shape,'speed mm/yr min/median/max',sp.min(),np.median(sp),sp.max(),'plates',len(np.unique(V[:,:,2])))
def load(f):h=h5py.File('seton/'+f,'r');a=h['z'][:].astype(float);lat=h['lat'][:];a[~np.isfinite(a)]=np.nan;return a[::-1] if lat[0]<lat[-1] else a
age=load('age.2020.1.GTS2012.6m.nc');rate=load('full_rate.2020.1.GeeK2007.6m.nc')
def block(a,n):
  a=a[:-1,:-1];H,W=a.shape;return np.nanmean(a[:H//n*n,:W//n*n].reshape(H//n,n,W//n,n),axis=(1,3))
import warnings;warnings.filterwarnings('ignore')
# 0.25 degree: 6 arcmin = 0.1 deg; use 0.2 deg (2x2 blocks) for the PNG -> 1800 x 900
A2=np.nanmean(age[:-1,:-1].reshape(900,2,1800,2),axis=(1,3))
stops=[(0,(255,0,0)),(20,(255,140,0)),(40,(255,230,0)),(60,(140,220,60)),(90,(0,190,160)),(120,(0,140,230)),(160,(60,60,200)),(200,(120,40,160)),(340,(80,20,90))]
def lut(v):
  for (a,ca),(b,cb) in zip(stops,stops[1:]):
    if v<=b:t=(v-a)/(b-a);return [int(ca[i]+(cb[i]-ca[i])*t) for i in range(3)]
  return list(stops[-1][1])
L=np.array([lut(v) for v in range(0,341)],dtype=np.uint8)
idx=np.clip(np.nan_to_num(A2,nan=0),0,340).astype(int);img=np.zeros((900,1800,4),dtype=np.uint8);img[:,:,:3]=L[idx];img[:,:,3]=np.where(np.isnan(A2),0,215)
Image.fromarray(img,'RGBA').save(O+'/seafloor-age.png',optimize=True)
A5=np.nanmean(age[:-1,:-1].reshape(360,5,720,5),axis=(1,3));R5=np.nanmean(rate[:-1,:-1].reshape(360,5,720,5),axis=(1,3))
np.stack([np.where(np.isnan(A5),-32768,np.round(A5*10)),np.where(np.isnan(R5),-32768,np.round(R5*10))],axis=-1).astype('<i2').tofile(O+'/seafloor.i16')
ocean=~np.isnan(A2);w=np.cos(np.radians(np.linspace(89.9,-89.9,900)))[:,None]*np.ones_like(A2)
meta={'velocity':{'source':'Mueller et al. 2019, Tectonics 38, 1884 (MULLER2019 plate model, CC BY 4.0, Zenodo 11601026) via GPlates Web Service velocity/plate_polygons, time 0, east/north mm/yr; snapshot 2027-01-01','grid':'1 degree, lat 90..-90 (181), lon -180..179 (360), int32 [ve*10, vn*10, plateid]'},
 'seafloor':{'source':'Seton et al. 2020, Geochem. Geophys. Geosyst. 21, e2020GC009214 (Zenodo 6782543, CC BY 4.0): age.2020.1.GTS2012 and full_rate.2020.1.GeeK2007 6 arcmin grids','grid':'0.5 degree int16 [age Ma*10, full spreading rate mm/yr*10], lat 90..-90 (360 rows), lon -180..180 (720); PNG 0.2 degree',
  'mean_age_Ma':round(float(np.nansum(A2*w)/np.nansum(w*ocean)),1),'max_age_Ma':round(float(np.nanmax(age)),1),'ocean_fraction_with_age':round(float(np.sum(w*ocean)/np.sum(w)),3)}}
json.dump(meta,open(O+'/plates-ocean.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'));print(meta['seafloor'])
