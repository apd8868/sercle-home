# GLODAPv2.2016b mapped climatology (Lauvset et al. 2016; NOAA NCEI 0162565; freely available with citation), 1 deg,
# normalised to 2002. pH (total scale, in situ T and p) map per depth + int16 grids of pH (x0.001) and aragonite
# saturation OmegaA (x0.001) at the WOA depth set, in the same layout as woa23 grids.
import sys,json,h5py,numpy as np
from PIL import Image
O=sys.argv[1];DEPTHS=[0,50,100,200,500,1000,2000,3000,4000,5000];D='dl/GLODAPv2.2016b_MappedClimatologies/GLODAPv2.2016b.'
def load(v):
  h=h5py.File(D+v+'.nc','r');dep=h['Depth'][:];idx=[int(np.where(dep==d)[0][0]) for d in DEPTHS]
  a=h[v][:][idx].astype(np.float64);a[a<-900]=np.nan
  lon=h['lon'][:];sh=int(np.where(np.isclose(lon,180.5))[0][0])
  return np.roll(a,-sh,axis=2)[:,::-1,:]      # columns -179.5..179.5, rows north -> south
ph=load('pHtsinsitutp');om=load('OmegaA')
S=[(0,(150,0,90)),(.35,(230,90,60)),(.6,(250,220,120)),(.8,(130,210,200)),(1,(30,90,190))];lo,hi=7.6,8.2
xs=np.array([s[0] for s in S]);cs=np.array([s[1] for s in S],float)
for k,d in enumerate(DEPTHS):
  v=ph[k];t=np.clip((v-lo)/(hi-lo),0,1);rgb=np.dstack([np.interp(t,xs,cs[:,c]) for c in range(3)])
  Image.fromarray(np.dstack([rgb,np.where(np.isnan(v),0,225)]).astype(np.uint8),'RGBA').save(f'{O}/glodapph-{d}.png',optimize=True)
for key,a in [('glodapph',ph),('glodapomega',om)]:
  np.where(np.isnan(a),-32768,np.round(a*1000)).astype('<i2').tofile(f'{O}/{key}.i16')
st=lambda a:{d:{'min':float(np.nanmin(a[k])),'max':float(np.nanmax(a[k])),'ocean_cells':int(np.sum(~np.isnan(a[k])))} for k,d in enumerate(DEPTHS)}
json.dump({'label':'GLODAPv2.2016b','source':'GLODAPv2.2016b mapped climatology (Lauvset et al. 2016, ESSD 8, 325; Key et al. 2015), NOAA NCEI accession 0162565, 1 degree, normalised to year 2002','grid':{'res':1,'lat0':89.5,'lon0':-179.5,'nlat':180,'nlon':360,'order':'depth, rows north to south; int16 LE, -32768 = no data'},
 'vars':{'glodapph':{'name':'seawater pH (total scale, in situ)','unit':'','scale':0.001,'range':[lo,hi],'depths':DEPTHS,'stats':st(ph)},'glodapomega':{'name':'aragonite saturation state Ω','unit':'','scale':0.001,'depths':DEPTHS,'stats':st(om)}}},open(f'{O}/glodap.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
for d,s in st(ph).items():print(d,round(s['min'],3),round(s['max'],3),s['ocean_cells'])
