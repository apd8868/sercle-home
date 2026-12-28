# Land regions by outline (2026-12-28): the 172 land-region labels (deserts, plateaus, plains, basins, peninsulas and
# capes, deltas, ...) had no matching rule. land-shapes.json (Natural Earth 1:10m geography regions, public domain)
# gives their outlines and Natural Earth region class: inside only, tier 0.97 (below ranges, above seas); the
# feature row names the region type (keys qLand<Type>, 7 languages). Runs after the range-shapes group.
import sys,os,json
D=sys.argv[1]
def rd(f):return open(os.path.join(D,f),encoding='utf-8',newline='').read()
def wr(f,s):open(os.path.join(D,f),'w',encoding='utf-8',newline='').write(s)
def rep(s,a,b):
    assert s.count(a)==1,a[:70];return s.replace(a,b)
n=rd('earth-natural.js')
n=rep(n,"const NEAR={undersea:250,peak:10,canyon:40,lake:25,range:0,sea:0,ocean:0},SHAPE_KM=50,SHAPE_R={undersea:50,lake:10,range:0,sea:0,ocean:0},TIER={range:0.95,sea:1,ocean:2};",
"""// Land regions (land-shapes.json: deserts, plateaus, plains, peninsulas, deltas, ...) also count only inside, below
// ranges (tier 0.97) and above seas; their Natural Earth region class is returned as kind.
const NEAR={undersea:250,peak:10,canyon:40,lake:25,range:0,land:0,sea:0,ocean:0},SHAPE_KM=50,SHAPE_R={undersea:50,lake:10,range:0,land:0,sea:0,ocean:0},TIER={range:0.95,land:0.97,sea:1,ocean:2};""")
n=rep(n,"range:'assets/data/earth/range-shapes.json',sea:MARINE","range:'assets/data/earth/range-shapes.json',land:'assets/data/earth/land-shapes.json',sea:MARINE")
n=rep(n,"name:l[4][Math.max(0,langIndex(code))]||l[4][0],en:l[4][0]};","name:l[4][Math.max(0,langIndex(code))]||l[4][0],en:l[4][0],kind:(f&&f[6])||undefined};")
wr('earth-natural.js',n)
q=rd('earth-query.js')
q=rep(q,"row(dl,t('qFeature'),f.name,t('qFeat'+f.cls[0].toUpperCase()+f.cls.slice(1))+","row(dl,t('qFeature'),f.name,(f.kind?t('qLand'+f.kind):t('qFeat'+f.cls[0].toUpperCase()+f.cls.slice(1)))+")
wr('earth-query.js',q)
LANGS=['en','zh-CN','zh-TW','es','fr','ja','ko']
T={'qLandTundra':["tundra","苔原","苔原","tundra","toundra","ツンドラ","툰드라"],
'qLandPlain':["plain","平原","平原","llanura","plaine","平原","평원"],
'qLandBasin':["basin","盆地","盆地","cuenca","bassin","盆地","분지"],
'qLandCape':["peninsula or cape","半岛或海角","半島或海角","península o cabo","péninsule ou cap","半島・岬","반도 또는 곶"],
'qLandDesert':["desert","沙漠","沙漠","desierto","désert","砂漠","사막"],
'qLandPlateau':["plateau","高原","高原","meseta","plateau","高原","고원"],
'qLandIsthmus':["isthmus","地峡","地峽","istmo","isthme","地峡","지협"],
'qLandPeninsula':["peninsula","半岛","半島","península","péninsule","半島","반도"],
'qLandFoothills':["foothills","山麓丘陵","山麓丘陵","piedemonte","piémont","山麓丘陵","구릉지"],
'qLandDelta':["delta","三角洲","三角洲","delta","delta","三角州","삼각주"],
'qLandWetlands':["wetland","湿地","濕地","humedal","zone humide","湿地","습지"],
'qLandLowland':["lowland","低地","低地","tierras bajas","basses terres","低地","저지대"]}
T={k:dict(zip(LANGS,v)) for k,v in T.items()}
s=rd('earth-locale.js')
k0="const keys='";i=s.index(k0)+len(k0);j=s.index("'",i);keys=s[i:j].split(' ')
assert not any(x in keys for x in T)
a=s.index('const values=')+13;d=0;e=a
while True:
  if s[e]=='{':d+=1
  elif s[e]=='}':
    d-=1
    if d==0:e+=1;break
  e+=1
vals=json.loads(s[a:e]);assert list(vals)==LANGS
ins=' '+' '.join(T);s=s[:j]+ins+s[j:];a+=len(ins);e+=len(ins);blocks=s[a:e]
for lang in vals:
  hdr='"'+lang+'": [';bi=blocks.index(hdr);be=blocks.index('\n  ]',bi)
  blocks=blocks[:be]+''.join(',\n    '+json.dumps(T[x][lang],ensure_ascii=False) for x in T)+blocks[be:]
s=s[:a]+blocks+s[e:];assert all(len(v)==len(keys)+len(T) for v in json.loads(blocks).values())
wr('earth-locale.js',s);print('applied land shapes')
