# PREM (Dziewonski & Anderson 1981, PEPI 25:297-356), isotropic, no ocean layer, as tabulated in ObsPy TauP prem.nd.
# -> [[depth km, Vp km/s, Vs km/s, density g/cm3], ...] plus named discontinuities.
import json,sys
rows=[];names={}
pending=None
for line in open('prem/prem.nd'):
  t=line.split()
  if not t:continue
  if t[0][0].isalpha():pending=t[0];continue
  d,vp,vs,rho=map(float,t[:4]);rows.append([d,vp,vs,rho])
  if pending:names[pending]=d;pending=None
J={'source':'PREM, Dziewonski & Anderson (1981) Phys. Earth Planet. Inter. 25:297-356; isotropic, ocean layer replaced by crust; table from ObsPy TauP prem.nd',
 'boundaries':{'Moho':names.get('mantle',24.4),'Core-mantle boundary':names.get('outer-core',2891),'Inner-core boundary':names.get('inner-core',5149.5)},'rows':rows}
json.dump(J,open(sys.argv[1]+'/prem.json','w'),separators=(',',':'));print(len(rows),J['boundaries'])
