# Rivers by course (2026-12-28): the 38 river labels had no matching rule (NEAR had no river class), so a click on the
# Nile or the Yangtze never named the river. river-shapes.json holds their Natural Earth 1:50m centrelines (public
# domain, the drawn courses): a click within 5 km of a course names the river (score km/5, tier 0 like lakes and
# peaks), so it wins over a range or land region (tier >= 1) and a lake shore 3 km away beats a river 4 km away.
# Key qFeatRiver (7 languages). Runs after the land-shapes group (apply_ld2.py, apply_tier.py).
import sys,os,json
D=sys.argv[1]
def rd(f):return open(os.path.join(D,f),encoding='utf-8',newline='').read()
def wr(f,s):open(os.path.join(D,f),'w',encoding='utf-8',newline='').write(s)
def rep(s,a,b):
    assert s.count(a)==1,a[:70];return s.replace(a,b)
n=rd('earth-natural.js')
n=rep(n,"// over sea (1.02) over ocean (2). Land regions return their Natural Earth region class as kind.\n",
"// over sea (1.02) over ocean (2). Land regions return their Natural Earth region class as kind.\n// Rivers (river-shapes.json: Natural Earth 1:50m centrelines of the 38 labelled rivers, as drawn) count within 5 km of\n// their course only (score km/5), so a river near the click wins over the range or region around it.\n")
n=rep(n,"const NEAR={undersea:250,peak:10,canyon:40,lake:25,range:0,land:0,sea:0,ocean:0},SHAPE_KM=50,SHAPE_R={undersea:50,lake:10,range:0,land:0,sea:0,ocean:0},",
"const NEAR={undersea:250,peak:10,canyon:40,lake:25,river:0,range:0,land:0,sea:0,ocean:0},SHAPE_KM=50,SHAPE_R={undersea:50,lake:10,river:5,range:0,land:0,sea:0,ocean:0},")
n=rep(n,"lake:'assets/data/earth/lake-shapes.json',range:","lake:'assets/data/earth/lake-shapes.json',river:'assets/data/earth/river-shapes.json',range:")
wr('earth-natural.js',n)
LANGS=['en','zh-CN','zh-TW','es','fr','ja','ko']
T={'qFeatRiver':["river","河流","河流","río","fleuve","川","강"]}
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
wr('earth-locale.js',s);print('applied river shapes')
