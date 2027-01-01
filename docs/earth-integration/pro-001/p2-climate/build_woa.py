# World Ocean Atlas 2023 (NOAA NCEI, public domain) annual 1-degree objectively analysed climatology -> Panorae files:
# per variable, one PNG per selected depth (fixed colour scale) and one int16 grid of all selected depths for queries.
# temperature: woa23_decav_t00_01.nc (1955-2022 averaged decades), t_an, deg C, scale 0.01
# oxygen:      woa23_all_o00_01.nc (all years), o_an, umol/kg, scale 0.1
import sys,json,h5py,numpy as np
from PIL import Image
O=sys.argv[1];DEPTHS=[0,50,100,200,500,1000,2000,3000,4000,5000]
def ramp(v,stops):
  v=np.clip(v,0,1);out=np.zeros(v.shape+(3,))
  xs=np.array([s[0] for s in stops]);cs=np.array([s[1] for s in stops],float)
  for c in range(3):out[...,c]=np.interp(v,xs,cs[:,c])
  return out
TEMP=[(0,(40,20,110)),(.2,(40,90,200)),(.4,(40,180,210)),(.6,(120,210,120)),(.8,(250,200,60)),(1,(220,50,40))]
OXY=[(0,(120,0,60)),(.15,(220,40,40)),(.35,(250,170,60)),(.6,(150,220,200)),(1,(40,90,200))]
meta={}
for key,f,var,lo,hi,scale,stops,unit,name in [('woatemp','dl/t00.nc','t_an',-2,30,.01,TEMP,'°C','sea water temperature'),('woaoxygen','dl/o00.nc','o_an',0,350,.1,OXY,'µmol/kg','dissolved oxygen')]:
  h=h5py.File(f,'r');dep=h['depth'][:];idx=[int(np.where(dep==d)[0][0]) for d in DEPTHS]
  a=h[var][0][idx].astype(np.float64);a[a>1e30]=np.nan   # (ndepth, lat S->N, lon)
  a=a[:,::-1,:]                                          # rows north to south
  g=np.where(np.isnan(a),-32768,np.round(a/scale)).astype('<i2');g.tofile(f'{O}/{key}.i16')
  for k,d in enumerate(DEPTHS):
    v=a[k];rgb=ramp((v-lo)/(hi-lo),stops);alpha=np.where(np.isnan(v),0,225)
    img=np.dstack([rgb,alpha]).astype(np.uint8);Image.fromarray(img,'RGBA').save(f'{O}/{key}-{d}.png',optimize=True)
  stats={d:{'min':float(np.nanmin(a[k])),'max':float(np.nanmax(a[k])),'ocean_cells':int(np.sum(~np.isnan(a[k])))} for k,d in enumerate(DEPTHS)}
  meta[key]={'name':name,'unit':unit,'scale':scale,'range':[lo,hi],'depths':DEPTHS,'stats':stats,'file':f.split('/')[-1]}
  print(key,{d:(round(s['min'],2),round(s['max'],2),s['ocean_cells']) for d,s in stats.items()})
json.dump({'source':'World Ocean Atlas 2023 (NOAA NCEI; Locarnini et al. 2024 temperature, Garcia et al. 2024 oxygen), annual objectively analysed mean, 1 degree','grid':{'res':1,'lat0':89.5,'lon0':-179.5,'nlat':180,'nlon':360,'order':'depth, rows north to south, columns west to east; int16 little-endian, -32768 = no data'},'vars':meta},open(f'{O}/woa23.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
