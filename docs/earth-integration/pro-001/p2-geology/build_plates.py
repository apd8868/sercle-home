# Bird (2003) PB2002 plate-boundary steps (via fraxen/tectonicplates, ODC-By 1.0) -> compact file for Panorae.
# Each step: [lon0,lat0,lon1,lat1,class,velocity mm/a,velocity azimuth,divergence mm/a,right-lateral mm/a,boundary].
import json,sys
S=json.load(open('src/PB2002_steps.json'))['features']
CL=['OSR','OTF','SUB','CRB','CTF','CCB','OCB']
steps=[]
for f in S:
  p=f['properties']
  steps.append([round(p['STARTLONG'],3),round(p['STARTLAT'],3),round(p['FINALLONG'],3),round(p['FINALLAT'],3),CL.index(p['STEPCLASS']),p['VELOCITYLE'],p['VELOCITYAZ'],p['VELOCITYDI'],p['VELOCITYRI'],p['PLATEBOUND']])
out={'source':'Bird, P. (2003) An updated digital model of plate boundaries, G3 4(3) 1027, doi:10.1029/2001GC000252; GeoJSON by H. Ahlenius (fraxen/tectonicplates), ODC-By 1.0',
 'classes':{'OSR':'oceanic spreading ridge','OTF':'oceanic transform fault','SUB':'subduction zone','CRB':'continental rift boundary','CTF':'continental transform fault','CCB':'continental convergent boundary','OCB':'oceanic convergent boundary'},
 'velocity':'relative velocity of the right plate w.r.t. the left plate, mm/a, from the PB2002 Euler poles','steps':steps}
json.dump(out,open(sys.argv[1]+'/plates.json','w'),separators=(',',':'))
print(len(steps))
