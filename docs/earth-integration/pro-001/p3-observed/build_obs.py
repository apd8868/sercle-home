# P3.2: NOAA GlobalTemp annual global land+ocean anomaly (NOAA NCEI Climate at a Glance; US Government, public domain),
# published vs 1901-2000, rebased here to 1850-1900 (the AR6 SPM.8 baseline) by subtracting its 1850-1900 mean.
import sys,json,csv
rows=[r for r in csv.reader(l for l in open('nga.csv',encoding='utf-8') if not l.startswith('#'))][1:]
S=[(int(r[0]),float(r[1])) for r in rows if r[1] not in('','-999')]
b=sum(v for y,v in S if 1850<=y<=1900)/len([1 for y,v in S if 1850<=y<=1900])
obs=[[y,round(v-b,3)] for y,v in S]
p=sys.argv[1];j=json.load(open(p,encoding='utf-8'))
j['tasobs']={'source':'NOAA GlobalTemp (NCEI Climate at a Glance, global land and ocean, annual), public domain','published_baseline':'1901-2000','rebased':'1850-1900 (subtracted %.3f)'%b,'retrieved':'2027-01-01','rows':obs}
json.dump(j,open(p,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
m=lambda a,c:round(sum(v for y,v in obs if a<=y<=c)/len([1 for y,v in obs if a<=y<=c]),3)
print('offset',round(b,3),'1995-2014',m(1995,2014),'2011-2020',m(2011,2020),'last',obs[-3:])
