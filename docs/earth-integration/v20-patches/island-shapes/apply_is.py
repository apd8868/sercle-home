# Islands by outline (2026-12-28): Natural Earth names 295 islands (Taiwan, Honshu, Great Britain, Sicily, Tasmania, ...)
# that had no label and no match. island-shapes.json (Natural Earth 1:10m geography regions of class Island, public
# domain; 293 kept) holds their outlines and 7-language names; it is query-only (no globe label: the globe is unchanged).
# A click inside or within 2 km of an outline names the island (score 1.015 + km/1000, 1.015 to 1.017): ranges, coasts,
# land regions (plateau, delta, cape ...), canyons and near point features win over it; it wins over seas and oceans.
# Key qFeatIsland (7 languages). Runs after the undersea-land group.
import sys,os,json
D=sys.argv[1]
def rd(f):return open(os.path.join(D,f),encoding='utf-8',newline='').read()
def wr(f,s):open(os.path.join(D,f),'w',encoding='utf-8',newline='').write(s)
def rep(s,a,b):
    assert s.count(a)==1,a[:70];return s.replace(a,b)
n=rd('earth-natural.js')
n=rep(n,"TIER={valley:0.99,range:1,coast:1.004,","TIER={valley:0.99,range:1,coast:1.004,island:1.015,")
n=rep(n,"coast:'assets/data/earth/coast-shapes.json',","coast:'assets/data/earth/coast-shapes.json',island:'assets/data/earth/island-shapes.json',")
n=rep(n," if(best&&best.cls==='undersea')best.land=bestL;\n",
" // Islands (island-shapes.json, Natural Earth 1:10m Island regions) are query-only like coasts: inside or within 2 km.\n"
" if(S.island)for(const f of S.island.values()){if(lat<f.band[0]-0.1||lat>f.band[1]+0.1)continue;const m=shapeKm(lat,lon,f,false);if(m.km>2)continue;const sc=TIER.island+m.km/1000;\n"
"  const c=()=>({cls:'island',km:m.km,ref:'shape',name:(f[7]&&f[7][Math.max(0,langIndex(code))])||f[0],en:f[0]});\n"
"  if(sc<score||(sc===score&&m.area<size)){score=sc;size=m.area;best=c();}\n"
"  if(sc<scoreL||(sc===scoreL&&m.area<sizeL)){scoreL=sc;sizeL=m.area;bestL=c();}}\n"
" if(best&&best.cls==='undersea')best.land=bestL;\n")
wr('earth-natural.js',n)
LANGS=['en','zh-CN','zh-TW','es','fr','ja','ko']
T={'qFeatIsland':["island","岛屿","島嶼","isla","île","島","섬"]}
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
wr('earth-locale.js',s);print('applied island shapes')
