# Mountain ranges by outline (2026-12-28): the 122 range labels had no matching rule, so a click in the Himalaya or the
# Alps never named the range. range-shapes.json (Natural Earth 1:10m Range/mtn, public domain) gives their outlines:
# inside only (like seas), ranked below peaks, lakes, canyons and undersea features near the click (tier 0.95) and
# above seas and oceans. Key qFeatRange (7 languages). Runs after the inland-water group.
import sys,os,json
D=sys.argv[1]
def rd(f):return open(os.path.join(D,f),encoding='utf-8',newline='').read()
def wr(f,s):open(os.path.join(D,f),'w',encoding='utf-8',newline='').write(s)
def rep(s,a,b):
    assert s.count(a)==1,a[:70];return s.replace(a,b)
n=rd('earth-natural.js')
n=rep(n,"const NEAR={undersea:250,peak:10,canyon:40,lake:25,sea:0,ocean:0},SHAPE_KM=50,SHAPE_R={undersea:50,lake:10,sea:0,ocean:0},TIER={sea:1,ocean:2};",
"""// Mountain ranges (range-shapes.json, Natural Earth 1:10m generalized outlines) count only inside, below a peak,
// lake, canyon or undersea feature near the click (tier 0.95) and above seas and oceans.
const NEAR={undersea:250,peak:10,canyon:40,lake:25,range:0,sea:0,ocean:0},SHAPE_KM=50,SHAPE_R={undersea:50,lake:10,range:0,sea:0,ocean:0},TIER={range:0.95,sea:1,ocean:2};""")
n=rep(n,"lake:'assets/data/earth/lake-shapes.json',sea:MARINE","lake:'assets/data/earth/lake-shapes.json',range:'assets/data/earth/range-shapes.json',sea:MARINE")
wr('earth-natural.js',n)
LANGS=['en','zh-CN','zh-TW','es','fr','ja','ko']
T={'qFeatRange':["mountain range","山脉","山脈","cordillera","chaîne de montagnes","山脈","산맥"]}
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
wr('earth-locale.js',s);print('applied range shapes')
