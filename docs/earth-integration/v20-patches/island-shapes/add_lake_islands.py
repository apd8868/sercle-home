# Lake islands (2026-12-29, earth-056 finding 4): append to island-shapes.json the lake-shapes.json island holes that
# Wikidata names with 7 languages (picked.json from wd-lakeislands.mjs, pick.mjs, fill.mjs). Record = [en, lon, lat
# (Wikidata coordinate, inside the hole), 'a', [the hole ring], [], 'Island', names, wikidata, 'lake']. Field 9 'lake':
# a click inside it names the island over its lake (earth-natural.js, apply_lakeisl.py).
import json,sys,zhconv,os
# Area check (2026-12-29 03:52): area-check.json (area-check.mjs, Wikidata P2046) drops a hole whose ring area is outside
# 0.5-2x the recorded island area (1:50m holes of small islands are inflated: Chizumulu 82 vs 3 km2, Likoma 95 vs 18).
AC={o['q']:o for o in json.load(open('area-check.json',encoding='utf-8'))['out']} if os.path.exists('area-check.json') else {}
dropped=[]
P=json.load(open('picked.json',encoding='utf-8'));I=json.load(open(sys.argv[1],encoding='utf-8'))
L={(f[0]):f for f in json.load(open(sys.argv[2],encoding='utf-8'))['features']}
I['features']=[f for f in I['features'] if not (len(f)>9 and f[9]=='lake')]
add=[]
for o in P['acc']:
    n=o['names']
    if not all(n.values()) or '아일랜드' in n['ko'] or '아일랜즈' in n['ko']:continue
    a=AC.get(o['pick']['q'])
    if a and a['ratio'] is not None and not 0.5<=a['ratio']<=2:dropped.append('%s (ring %s km2 vs Wikidata %s km2)'%(n['en'],a['ring_km2'],a['wikidata_km2']));continue
    lake=[f for f in json.load(open(sys.argv[2],encoding='utf-8'))['features'] if f[0]==o['lake'] and f[5] and len(f[5])>o['hole']]
    ring=lake[0][5][o['hole']]
    names=[n['en'],zhconv.convert(n['zhs'],'zh-cn'),zhconv.convert(n['zht'],'zh-tw').replace('裡','里').replace('託','托'),n['es'],n['fr'],n['ja'],n['ko']]
    add.append([n['en'],round(o['pick']['lon'],3),round(o['pick']['lat'],3),'a',[ring],[],'Island',names,o['pick']['q'],'lake'])
I['features']+=add
import re
I['source']=re.sub(r' Plus \d+ lake islands:.*$','',I['source'])
I['source']+=' Plus %d lake islands: island holes of lake-shapes.json named from Wikidata (labels or Wikipedia titles, read %s), field 9 lake.'%(len(add),P['read'][:10])
if dropped:I['source']+=' Ring area checked against Wikidata P2046 (0.5-2x kept); dropped: '+'; '.join(dropped)+'.'
s=json.dumps(I,ensure_ascii=False,separators=(',',':'));open(sys.argv[1],'w',encoding='utf-8').write(s)
print('dropped',dropped)
for a in add:print(a[0],a[1],a[2],'/'.join(a[7]),a[8],len(a[4][0])//2)
