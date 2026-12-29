# Adds swisstopo swissNAMES3D 2026 summits (swissnames3d_2026_2056.csv.zip, data.geo.admin.ch, read 2026-12-29; swisstopo
# OGD terms: free use, source "swisstopo") to summits.json: OBJEKTART 'Alpiner Gipfel' and 'Hauptgipfel', official name.
# Height = HOEHE (metres, LN02 = Swiss levelling network, equal to Z for every row). LV95 -> WGS84 with swisstopo's
# approximate formulas (about 1 m). All official names first (e.g. Piz Cotschen / Rötlspitz), then other-language names of the same name group are appended after " / ".
# Grouped by name group and position. Entries within 100 m of an entry from another source are skipped. argv: swissNAMES3D_PKT.csv summits.json
import csv,json,math,sys,collections
rows=list(csv.DictReader(open(sys.argv[1],encoding='utf-8-sig'),delimiter=';'))
CL={'Alpiner Gipfel':'alpine summit','Hauptgipfel':'main summit'}
def wgs(E,N):
    y=(E-2600000)/1e6;x=(N-1200000)/1e6
    lam=2.6779094+4.728982*y+0.791484*y*x+0.1306*y*x*x-0.0436*y**3
    phi=16.9023892+3.238272*x-0.270978*y*y-0.002528*x*x-0.0447*y*y*x-0.0140*x**3
    return phi*100/36,lam*100/36
G=[r for r in rows if r['OBJEKTART'] in CL]
grp=collections.defaultdict(list)
for r in G:
    k=(r['NAMENGRUPPE_UUID'] or r['UUID'],round(float(r['E'])),round(float(r['N'])));grp[k].append(r)
p=sys.argv[2];S=json.load(open(p,encoding='utf-8'));old=list(S['summits'])
def km(a,b,c,d):D=math.pi/180;return 6371*math.acos(min(1,math.sin(a*D)*math.sin(c*D)+math.cos(a*D)*math.cos(c*D)*math.cos((b-d)*D)))
add=[];skip=0;nooff=0;seen=set()
for k,rs in grp.items():
    off=[r for r in rs if r['STATUS']=='offiziell']
    if not off:nooff+=1;continue
    o=off[0];E,N,H=float(o['E']),float(o['N']),float(o['HOEHE'])
    assert all(abs(float(r['E'])-E)<1 and abs(float(r['N'])-N)<1 for r in rs),k
    if (E,N) in seen:continue
    seen.add((E,N))
    lat,lon=wgs(E,N)
    if any(km(lat,lon,s[1],s[2])<0.1 for s in old):skip+=1;continue  # only against other sources: Swiss peaks 55 m apart are distinct (Dunantspitze / Grenzgipfel)
    names=[r['NAME'] for r in off]+[r['NAME'] for r in rs if r['STATUS']!='offiziell']  # every official name (border peaks have two), then the others
    names=list(dict.fromkeys(names))
    add.append([' / '.join(names),round(lat,6),round(lon,6),int(H) if H==int(H) else H,'swisstopo swissNAMES3D 2026 (%s, LN02, metre)'%CL[o['OBJEKTART']]])
add.sort(key=lambda s:-s[3])
S['summits']=old+add
S['source']=S['source'].split(' Swiss list:')[0]+' Swiss list: %d alpine and main summits of swisstopo swissNAMES3D 2026 (swissnames3d_2026_2056.csv, read 2026-12-29; swisstopo OGD terms, source: swisstopo), official name first, height HOEHE in metres above the Swiss levelling network LN02, LV95 converted with swisstopo approximate formulas (about 1 m); %d name groups without an official name and %d within 100 m of an entry above are not added.'%(len(add),nooff,skip)
json.dump(S,open(p,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print('groups',len(grp),'added',len(add),'skipped',skip,'no official',nooff);[print(' ',json.dumps(a,ensure_ascii=False)) for a in add[:6]]
