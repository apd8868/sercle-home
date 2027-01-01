# GPCP v2.3 monthly precipitation (NOAA NCEI Climate Data Record, public domain), 2.5 deg.
# Anomaly = month - mean of the same calendar month 1991-2020 (30 values), mm/day. Last 12 months.
# Output per month: PNG (diverging, -4..+4 mm/day, rows north->south, columns -180..180) and int16 grids (x0.01 mm/day):
# gpcp.i16 = [12 months][2: value, anomaly][72][144].
import sys,glob,re,json,h5py,numpy as np
from PIL import Image
O=sys.argv[1];F={}
for f in glob.glob('dl/gpcp_v02r03_monthly_d*.nc'):F[re.search(r'_d(\d{6})_',f).group(1)]=f
def read(ym):
  a=h5py.File(F[ym],'r')['precip'][0].astype(np.float64);a[(a<0)|(a>1e3)]=np.nan
  a=a[::-1,:]                             # north -> south
  return np.roll(a,72,axis=1)             # longitudes 1.25..358.75 -> -178.75..178.75
clim={m:np.nanmean([read('%d%02d'%(y,m)) for y in range(1991,2021)],axis=0) for m in range(1,13)}
months=sorted(k for k in F if k>='2025')[-12:]
S=[(0,(140,81,10)),(.3,(216,179,101)),(.5,(245,245,245)),(.7,(90,180,172)),(1,(1,102,94))]
xs=np.array([s[0] for s in S]);cs=np.array([s[1] for s in S],float)
G=np.zeros((len(months),2,72,144),'<i2');meta=[]
for k,ym in enumerate(months):
  v=read(ym);an=v-clim[int(ym[4:])]
  t=np.clip((an+4)/8,0,1);rgb=np.dstack([np.interp(t,xs,cs[:,c]) for c in range(3)])
  al=np.where(np.isnan(an),0,np.clip(np.abs(an)/2,0,1)*215);Image.fromarray(np.dstack([rgb,al]).astype(np.uint8),'RGBA').save(f'{O}/gpcp-{ym}.png',optimize=True)
  G[k,0]=np.where(np.isnan(v),-32768,np.round(v*100));G[k,1]=np.where(np.isnan(an),-32768,np.round(an*100))
  w=np.cos(np.radians(np.linspace(88.75,-88.75,72)))[:,None]*np.ones((1,144))
  gm=float(np.nansum(an*w)/np.nansum(w*~np.isnan(an)))
  meta.append({'month':ym[:4]+'-'+ym[4:],'file':F[ym].split('/')[-1].split('\\')[-1],'global_mean_anomaly':round(gm,3),'min':round(float(np.nanmin(an)),2),'max':round(float(np.nanmax(an)),2)})
  print(meta[-1])
G.tofile(f'{O}/gpcp.i16')
json.dump({'source':'GPCP v2.3 monthly precipitation, NOAA NCEI Climate Data Record (Adler et al. 2018), 2.5 deg','baseline':'1991-2020 same calendar month','unit':'mm/day','scale':0.01,'colour':[-4,4],'grid':{'lat0':88.75,'lon0':-178.75,'res':2.5,'nlat':72,'nlon':144,'order':'month, [value, anomaly], rows north to south; int16 LE, -32768 = no data'},'months':meta},open(f'{O}/gpcp.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
