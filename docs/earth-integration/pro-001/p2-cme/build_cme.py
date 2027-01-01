# SOHO/LASCO CME catalog (CDAW Data Center, NASA and The Catholic University of America in cooperation with the Naval
# Research Laboratory; SOHO is an ESA-NASA project), UNIVERSAL_ver2 monthly text lists, last 10 published months.
# Kept: date/time of first C2 appearance, central PA ('Halo' for full halos), angular width, linear speed, remarks.
import sys,glob,json,re
ev=[];upd=None
for f in sorted(glob.glob('univ*.txt')):
  for ln in open(f,encoding='latin-1'):
    m=re.search(r'LAST UPDATED:\s*(\S+ \S+)',ln)
    if m:upd=max(upd or '',m.group(1))
    m=re.match(r'\s*(\d{4}/\d\d/\d\d)\s+(\d\d:\d\d:\d\d)\s+(Halo|\d+)\s+(\d+)\s+(\d+|----)\s',ln)
    if not m:continue
    rem=ln[120:].strip() if len(ln)>120 else ''
    rem=re.sub(r'^\s*\d+\s+','',ln[ln.rfind('  ',0,len(ln)-1):].strip()) if False else re.split(r'\s{2,}',ln.strip())[-1]
    ev.append([m.group(1).replace('/','-')+'T'+m.group(2)+'Z',m.group(3),int(m.group(4)),None if m.group(5)=='----' else int(m.group(5)),'' if re.fullmatch(r'\d+',rem) else rem])
out={'source':'SOHO/LASCO CME catalog, CDAW Data Center (NASA, The Catholic University of America, Naval Research Laboratory); SOHO is an ESA-NASA project','catalog_last_updated':upd,'months':sorted({e[0][:7] for e in ev}),'fields':['first C2 appearance UTC','central position angle (deg, Halo = full halo)','angular width (deg)','linear speed (km/s)','remarks'],'events':ev}
json.dump(out,open(sys.argv[1]+'/cme-cdaw.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
sp=[e for e in ev if e[3]];print(len(ev),'events',out['months'][0],out['months'][-1],'updated',upd,'halo',sum(1 for e in ev if e[1]=='Halo'),'fastest',max(sp,key=lambda e:e[3]))
print(ev[:2],[e for e in ev if e[1]=='Halo'][:2])
