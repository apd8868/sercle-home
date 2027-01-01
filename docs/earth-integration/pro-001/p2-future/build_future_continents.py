# Future continents by constant-rate extrapolation of present plate motion (MULLER2019, CC BY 4.0):
# 1) per plate ID, fit an Euler (angular velocity) vector w to the 1-degree present velocity grid: v = w x r (least
#    squares, cos-lat weights); report the RMS misfit; 2) assign each MULLER2019 present-day coastline polygon
#    (GPlates Web Service reconstruct/coastlines time 0) to the plate ID under most of its vertices; 3) store simplified
#    polygons + plate IDs + w. The browser rotates each polygon rigidly by |w|*t about w. This is a kinematic
#    extrapolation, not a published future reconstruction.
import sys,json,math,numpy as np,collections
R=6371.0
V=np.fromfile(sys.argv[1]+'/plates-vel.i32',dtype='<i4').reshape(181,360,3)
lat=90-np.arange(181)[:,None]*np.ones((1,360));lon=np.arange(360)[None,:]-180+np.zeros((181,1))
la,lo=np.radians(lat),np.radians(lon)
r=np.stack([np.cos(la)*np.cos(lo),np.cos(la)*np.sin(lo),np.sin(la)],-1)
e=np.stack([-np.sin(lo),np.cos(lo),np.zeros_like(lo)],-1);n=np.stack([-np.sin(la)*np.cos(lo),-np.sin(la)*np.sin(lo),np.cos(la)],-1)
v=(V[:,:,0:1]/10.0)*e+(V[:,:,1:2]/10.0)*n   # mm/yr = km/Myr
W={};mis={}
for pid in np.unique(V[:,:,2]):
  m=(V[:,:,2]==pid)&(np.abs(lat)<89.5)
  if m.sum()<6:continue
  rr=r[m]*R;vv=v[m];w=np.cos(np.radians(lat[m]))
  A=np.zeros((len(rr)*3,3));b=vv.reshape(-1)
  for i,(x,y,z) in enumerate(rr):A[3*i:3*i+3]=[[0,z,-y],[-z,0,x],[y,-x,0]]   # w x r = -[r]x w
  sw=np.repeat(np.sqrt(w),3);om,*_=np.linalg.lstsq(A*sw[:,None],b*sw,rcond=None)
  res=(A@om-b).reshape(-1,3);W[int(pid)]=om;mis[int(pid)]=float(np.sqrt((np.linalg.norm(res,axis=1)**2*w).sum()/w.sum()))
j=json.load(open('coast_M19.json'))
def pid_at(la_,lo_):return int(V[int(round(90-la_)),int(round(lo_+180))%360,2])
polys=[];un=0;np_=0
for f in j['features']:
  g=f['geometry'];rings=[g['coordinates']] if g['type']=='Polygon' else g['coordinates']
  for poly in rings:
    ring=poly[0]
    if len(ring)<4:continue
    ids=collections.Counter(pid_at(y,x) for x,y in ring).most_common(1)[0][0]
    # simplify: drop vertices closer than 0.15 deg to the previous kept one
    out=[ring[0]]
    for x,y in ring[1:]:
      if math.hypot(x-out[-1][0],y-out[-1][1])>=0.15:out.append([x,y])
    if len(out)<4:continue
    if ids not in W:un+=1;continue
    polys.append([ids,[round(c,2) for p in out for c in p]]);np_+=len(out)
deg=lambda w:math.degrees(np.linalg.norm(w))   # deg/Myr
poles={str(k):[round(float(c),7) for c in w] for k,w in W.items()}
meta={'source':'MULLER2019 plate model (Mueller et al. 2019, Tectonics 38, 1884; CC BY 4.0): present velocities and present coastlines via GPlates Web Service; Euler vectors fitted here (least squares)','w_units':'rad/Myr, Earth-centred Cartesian x(0E) y(90E) z(N)','misfit_mm_yr':{k:round(v_,2) for k,v_ in mis.items()},'polygons':polys,'poles':poles,'dropped_unassigned':un}
json.dump(meta,open(sys.argv[1]+'/future-continents.json','w',encoding='utf-8'),separators=(',',':'))
big=sorted(mis.items(),key=lambda t:-(V[:,:,2]==t[0]).sum())[:8]
print('plates fitted',len(W),'polygons',len(polys),'vertices',np_,'unassigned',un)
for k,m_ in big:print(k,'rate %.3f deg/Myr'%deg(W[k]),'rms misfit %.2f mm/yr'%m_)
