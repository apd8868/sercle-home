# Adds Kartverket trig points that stand on a summit to summits.json (Fastmerker - Trekantpunkter, Geonorge uuid
# dc37b5b6-fa60-11e6-bc64-92361f002671, national FGDB Basisdata_0000_Norge_5973_Fasttrekant_FGDB, read 2026-12-30;
# Kartverket open data, no conditions apply, credit Kartverket).
# Selection (strict, from the point description written by the surveyors): the description has a sentence that is exactly
# "(PÅ) HØYESTE TOPP." or "(PÅ) HØYESTE PUNKT." (also the nynorsk/short spellings HØGSTE, PKT), with no qualifier
# ("omtrent", "av nordligste topp", "ca 20 m ..."), no "****" surveyor warning, nothing about towers, lights or a position
# that does not match; the height refers to a bolt in the ground (fastmerkehoyderef toppBolt or fotBolt) or the foot of the cairn
# (fotVarde, ground level, said so in the text); heights taken at the top of a cairn, a lamp or a pipe are left out); an NN2000 normal height and its stated accuracy exist.
# Height = hoydenormalnn2000 (metres, 3 decimals as published). Stated accuracy = noyaktighethoydenn2000 in cm (SOSI
# schema: the NN1954 field is documented in cm, the NN2000 field equals it + 10 cm in every class). Method code list
# målemetodehøydekode 4.5. Coordinates EPSG:25833 (ETRS89 UTM 33) -> WGS84 with pyproj. Name = fastmerkenavn in title case.
# Entries within 100 m of an entry from another source are skipped. argv: Fasttrekant.gdb summits.json
import sys,re,json,math,glob
import pyogrio.raw as R
from pyproj import Transformer
gdb,p=sys.argv[1],sys.argv[2]
r=R.read(gdb,layer='fastmerke');meta,geom,f=r[0],r[-2],r[-1];cols=list(meta['fields']);col=lambda k:f[cols.index(k)]
TOP=re.compile(r'^(PÅ )?H[ØO]G?Y?E?STE (TOPP|PUNKT|PKT)\.?$')
BAD=re.compile(r'\*\*\*|STEMMER IKKE|T[ÅA]RN|LYKT|FYR|KIRKE|OMTRENT|CA\.? \d|AV NORDLIG|AV S[ØO]RLIG|AV VESTLIG|AV [ØO]STLIG|IKKE P[ÅA] H[ØO]YESTE')
METHOD={13:'theodolite and tape',12:'theodolite and EDM',15:'levelling',93:'static GNSS',99:'unknown method'}
tr=Transformer.from_crs('EPSG:25833','EPSG:4326',always_xy=True)
def km(a,b,c,d):D=math.pi/180;return 6371*math.acos(min(1,math.sin(a*D)*math.sin(c*D)+math.cos(a*D)*math.cos(c*D)*math.cos((b-d)*D)))
S=json.load(open(p,encoding='utf-8'));old=list(S['summits'])
add=[];why={'desc':0,'bad':0,'ref':0,'noh':0,'near':0}
for i in range(len(geom)):
    d=re.sub(r'\s+',' ',str(col('punktbeskrivelse')[i] or '')).strip().upper()
    sents=[s.strip() for s in re.split(r'(?<=\.)\s+',d) if s.strip()]
    if not any(TOP.match(s) for s in sents):why['desc']+=1;continue
    if BAD.search(d):why['bad']+=1;continue
    if col('fastmerkehoyderef')[i] not in ('toppBolt','fotBolt','fotVarde'):why['ref']+=1;continue
    h=col('hoydenormalnn2000')[i];a=col('noyaktighethoydenn2000')[i]
    if h is None or h!=h or a is None or a!=a:why['noh']+=1;continue
    E,N=float(col('ostkoordinateuref89sone33')[i]),float(col('nordkoordinateuref89sone33')[i])
    lon,lat=tr.transform(E,N)
    if any(km(lat,lon,s[1],s[2])<0.1 for s in old):why['near']+=1;continue
    mh=col('malemetodehoyde')[i];mh=int(mh) if mh==mh and mh is not None else 99
    name=str(col('fastmerkenavn')[i]).strip().title()
    add.append([name,round(lat,6),round(lon,6),round(float(h),3),'Kartverket trig point %s on the top (NN2000; stated ±%s m; %s; %s)'%(col('punktnummer')[i],('%.2f'%(a/100)).rstrip('0').rstrip('.'),METHOD.get(mh,'method code %d'%mh),'height at the foot of the cairn' if col('fastmerkehoyderef')[i]=='fotVarde' else 'bolt height')])
add.sort(key=lambda s:-s[3])
S['summits']=old+add
S['source']=S['source'].split(' Norwegian list:')[0]+' Norwegian list: %d Kartverket trig points whose surveyors describe them as on the highest top (Fastmerker - Trekantpunkter, national file read 2026-12-30; Kartverket open data), height above NN2000 as published with the stated accuracy and height method, the height being that of the survey bolt (or the foot of the cairn where so marked); points with qualified descriptions, cairn-top or tower heights are left out.'%len(add)
json.dump(S,open(p,'w',encoding='utf-8',newline='\n'),ensure_ascii=False,separators=(',',':'))
print('added',len(add),why);[print(' ',json.dumps(x,ensure_ascii=False)) for x in add[:6]]
