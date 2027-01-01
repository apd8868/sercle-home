# AR6 WGI Figure SPM.5 panels a2, b1-b3 (CEDA, CC BY 4.0; Fischer, ETH Zurich): CMIP6 multi-model mean annual
# near-surface air temperature change at 1, 1.5, 2 and 4 degC of global warming, 1 degree grid. Written as PNG
# (equirectangular -180..180, north up; AR6-style warm colour ramp 0..7 degC, white/blue below 0) and .i16 (0.01 degC).
import sys,json,numpy as np
from scipy.io import netcdf_file as N
from PIL import Image
O=sys.argv[1];F={'1':'Panel_a2_Simulated_temperature_change_at_1C.nc','1.5':'Panel_b1_Simulated_temperature_change_at_1_5C.nc','2':'Panel_b2_Simulated_temperature_change_at_2C.nc','4':'Panel_b3_Simulated_temperature_change_at_4C.nc'}
stops=[(-1,(70,110,190)),(0,(255,255,255)),(0.5,(255,240,200)),(1,(254,217,118)),(2,(253,141,60)),(3,(240,59,32)),(4,(189,0,38)),(5,(128,0,38)),(7,(70,0,40))]
def col(v):
  if np.isnan(v):return (0,0,0,0)
  v=max(stops[0][0],min(stops[-1][0],v))
  for (a,ca),(b,cb) in zip(stops,stops[1:]):
    if v<=b:t=(v-a)/(b-a);return tuple(int(ca[i]+(cb[i]-ca[i])*t) for i in range(3))+(200,)
meta={'source':'IPCC AR6 WGI SPM.5 panels a2, b1-b3 data (E. Fischer, ETH Zurich), CEDA, CC BY 4.0','what':'CMIP6 multi-model mean annual mean near-surface air temperature change at a global warming level, vs 1850-1900','grid':'1 degree, -180..180, 90..-90','levels':{}}
for k,f in F.items():
  d=N('spm5/'+f,'r',mmap=False);a=d.variables['tas'][0].astype(float).copy();lat=d.variables['lat'][:].copy();lon=d.variables['lon'][:].copy()
  a[np.abs(a)>1e30]=np.nan
  if lat[0]<lat[-1]:a=a[::-1];lat=lat[::-1]
  if lon.max()>180:i=np.argsort(((lon+180)%360)-180);lon=(((lon+180)%360)-180)[i];a=a[:,i]
  w=np.cos(np.radians(lat))[:,None]*np.ones_like(a);g=float(np.nansum(a*w)/np.nansum(w*~np.isnan(a)))
  img=np.array([[col(v) for v in r] for r in a],dtype=np.uint8);Image.fromarray(img,'RGBA').save(O+'/spm5-gwl'+k.replace('.','_')+'.png',optimize=True)
  q=np.where(np.isnan(a),-32768,np.round(a*100)).astype('<i2');q.tofile(O+'/spm5-gwl'+k.replace('.','_')+'.i16')
  ar=a[lat>=66.5].copy();meta['levels'][k]={'global_mean':round(g,2),'arctic_mean':round(float(np.nanmean(ar)),2),'max':round(float(np.nanmax(a)),2),'min':round(float(np.nanmin(a)),2)}
  print(k,lat[0],lat[-1],lon[0],lon[-1],a.shape,meta['levels'][k])
json.dump(meta,open(O+'/spm5.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
