# Scotese et al. 2021 Phanerozoic paleotemperature maps (Zenodo 8238875, CC BY 4.0): 100 stage-level 1-degree surface
# air temperature maps (HadCM3L modified to proxies). GMST = cos-latitude weighted mean of each map; zonal means per
# 10-degree band for the latitude profile.
import sys,glob,re,json,h5py,numpy as np
out=[]
for f in sorted(glob.glob('scotese/nc/*_tas_scotese02a_v21321.nc')):
  ma=int(re.search(r'(\d{3})_tas',f).group(1));h=h5py.File(f,'r')
  keys=list(h.keys());v=[k for k in keys if h[k].ndim==2][0];a=h[v][:].astype(float);a[np.abs(a)>1e3]=np.nan
  lat=h['northing'][:];a=a[:,:-1]   # grid nodes on whole degrees; -180 and 180 are the same column
  if a.shape[0]!=len(lat):a=a.T
  w=np.cos(np.radians(lat))[:,None]*np.ones_like(a);g=float(np.nansum(a*w)/np.nansum(w*~np.isnan(a)))
  zon=[round(float(np.nanmean(a[(lat>=b)&(lat<b+10)])),1) for b in range(-90,90,10)]
  out.append([ma,round(g,2),zon])
  if ma in(0,55,65,250,300,440,540):print(ma,round(g,2),v,a.shape,zon[0],zon[9],zon[-1])
json.dump({'source':'Scotese, Song, Mills & van der Meer 2021, Earth-Science Reviews 215, 103503; Valdes et al. 2021 (HadCM3L); Zenodo 8238875, CC BY 4.0. GMST = area-weighted mean of each 1-degree map (computed here); zonal means per 10-degree band from 90S','note':'Maps are on Scotese PALEOMAP geography (not MERDITH2021), so only the global and zonal means are shown','series':out},open(sys.argv[1]+'/paleoclimate.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print(len(out))
