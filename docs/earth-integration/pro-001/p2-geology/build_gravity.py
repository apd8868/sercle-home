# EGM2008 free-air gravity anomaly (Pavlis et al. 2012, NGA public release) from the fully normalized tide-free
# coefficients (copy: Zenodo 10.5281/zenodo.24956808, CC BY 4.0; checked against published C20/C22/S22/C30/C21).
# Degree/order 720, 0.25 deg grid, evaluated on the WGS84 ellipsoid surface with the WGS84 normal field (even zonals)
# removed; spherical approximation dg = GM/r^2 sum (n-1)(a/r)^n dC P. Output: colour PNG + int16 grid (0.1 mGal).
import sys,zipfile,json,numpy as np;sys.path.insert(0,'.')
from readmat import readmat
from PIL import Image
N=720;RES=0.25
z=zipfile.ZipFile('dl/egm.zip');g=lambda k:readmat(z.read([i for i in z.namelist() if i.endswith(k+'.mat')][0]))[1]
C=g('C_bar')[:N+1,:N+1].copy();S=g('S_bar')[:N+1,:N+1].copy()
assert abs(C[2,0]+4.84165143790815e-04)<1e-15 and abs(C[2,2]-2.43938357328313e-06)<1e-17 and abs(S[2,2]+1.40027370385934e-06)<1e-17
GM=3.986004415e14;A=6378136.3
# WGS84 normal field even zonals (fully normalized), as used for EGM2008 anomalies (NGA).
for n,v in {2:-0.484166774985e-3,4:0.790303733511e-6,6:-0.168724961151e-8,8:0.346052468394e-11,10:-0.265002225747e-14}.items():C[n,0]-=v
C[0,0]=0;C[1,:]=0;S[1,:]=0
a84=6378137.0;f=1/298.257223563;e2=f*(2-f)
lats=90-RES/2-np.arange(int(180/RES))*RES;nlon=int(360/RES);LAM0=np.radians(-180+RES/2)
n=np.arange(N+1)[:,None];m=np.arange(N+1)[None,:]
with np.errstate(divide='ignore',invalid='ignore'):
  anm=np.sqrt((2*n-1)*(2*n+1)/((n-m)*(n+m)));bnm=np.sqrt((2*n+1)*(n+m-1)*(n-m-1)/((n-m)*(n+m)*(2*n-3)))
anm[~np.isfinite(anm)]=0;bnm[~np.isfinite(bnm)]=0
pmm=np.sqrt((2*np.arange(1,N+1)+1)/(2*np.arange(1,N+1)));pmm[0]=np.sqrt(3)
out=np.zeros((len(lats),nlon),dtype=np.float32)
for i,lat in enumerate(lats):
  phi=np.radians(lat);Nr=a84/np.sqrt(1-e2*np.sin(phi)**2)
  x=Nr*np.cos(phi);zc=Nr*(1-e2)*np.sin(phi);r=np.hypot(x,zc);th=np.arctan2(x,zc)  # geocentric colatitude
  t,u=np.cos(th),np.sin(th);q=A/r
  P=np.zeros((N+1,N+1));P[0,0]=1
  diag=np.concatenate([[1.0],np.cumprod(pmm*u)]);P[np.arange(N+1),np.arange(N+1)]=diag
  P[1:,:N][np.arange(N),np.arange(N)]=np.sqrt(2*np.arange(N)+3)*t*diag[:N]  # P[m+1,m]
  for k in range(2,N+1):
    mm=np.arange(0,k-1);P[k,mm]=anm[k,mm]*t*P[k-1,mm]-bnm[k,mm]*P[k-2,mm]
  w=((np.arange(N+1)-1)*q**np.arange(N+1))[:,None]
  Am=(w*C*P).sum(0);Bm=(w*S*P).sum(0)
  # Samples at lambda_k = -180 + RES/2 + k*RES (cell centres): shift by lambda0 via e^{i m lambda0}.
  spec=np.zeros(nlon//2+1,dtype=complex);spec[:N+1]=(Am-1j*Bm)*np.exp(1j*np.arange(N+1)*LAM0)
  spec[1:]/=2  # irfft counts m>0 twice
  row=np.fft.irfft(spec,nlon)*nlon
  out[i]=(GM/r**2)*row*1e5  # mGal
  if i%120==0:print(i,lat,float(out[i].min()),float(out[i].max()),flush=True)
print('stats mGal min %.1f max %.1f mean %.2f std %.1f'%(out.min(),out.max(),out.mean(),out.std()))
O=sys.argv[1]
np.clip(np.round(out*10),-32767,32767).astype('<i2').tofile(O+'/gravity-egm2008.i16')
v=np.clip(out/150,-1,1)
rgb=np.zeros(out.shape+(4,),np.uint8)
neg=v<0;pos=~neg
rgb[...,0]=np.where(pos,255,np.round(255*(1+v))).astype(np.uint8);rgb[...,1]=np.round(255*(1-np.abs(v))*0.92+10).astype(np.uint8);rgb[...,2]=np.where(neg,255,np.round(255*(1-v))).astype(np.uint8);rgb[...,3]=200
Image.fromarray(rgb,'RGBA').save(O+'/gravity-egm2008.png',optimize=True)
json.dump({'source':'EGM2008 (Pavlis et al. 2012, NGA) free-air gravity anomaly, computed to degree/order 720 on the WGS84 ellipsoid, WGS84 normal field removed, spherical approximation','coefficients':'EGM2008 tide-free normalized coefficients via Zenodo 10.5281/zenodo.24956808 (CC BY 4.0), verified against published values','grid':{'res':RES,'lat0':90-RES/2,'lon0':-180+RES/2,'nlat':len(lats),'nlon':nlon,'scale':0.1,'unit':'mGal','order':'rows north to south, int16 little-endian'},'colour':'blue -150, white 0, red +150 mGal (clipped)','stats':{'min':float(out.min()),'max':float(out.max()),'mean':float(out.mean()),'std':float(out.std())}},open(O+'/gravity-egm2008.json','w'),indent=1)
