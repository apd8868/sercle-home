# Coasts by outline (2026-12-28): Natural Earth names 37 coasts and coastal regions (Skeleton Coast, Malabar Coast,
# Dalmatia, Côte d'Azur, Antarctic coasts, ...) that had no label and no match. coast-shapes.json (Natural Earth 1:10m
# geography regions of class Coast, public domain) holds their outlines and 7-language names; it is query-only (no globe
# label is drawn, so the globe is unchanged). A click inside or within 10 km of an outline names the coast (score 1 +
# km/1000): it wins over the sea, desert or plateau around it; ranges and near point features win over it.
# Key qFeatCoast (7 languages). Runs after the canyon-shapes group.
import sys,os,json
D=sys.argv[1]
def rd(f):return open(os.path.join(D,f),encoding='utf-8',newline='').read()
def wr(f,s):open(os.path.join(D,f),'w',encoding='utf-8',newline='').write(s)
def rep(s,a,b):
    assert s.count(a)==1,a[:70];return s.replace(a,b)
n=rd('earth-natural.js')
n=rep(n,"// of their outline: a gorge as km/5 (0 inside); a broad valley (class Valley) at tier 0.99, below near point features.\n",
"// of their outline: a gorge as km/5 (0 inside); a broad valley (class Valley) at tier 0.99, below near point features.\n// Coasts (coast-shapes.json, Natural Earth 1:10m Coast regions) are query-only: no globe label, names in the file\n// (record field 8, in the order of data.langs). Their outlines are coarse (coastal towns lie a few km outside), so a\n// coast counts within 10 km: score 1 + km/1000 (1 to 1.01), above seas and land regions, below ranges and near point features.\n")
n=rep(n,"TIER={valley:0.99,range:1,","TIER={valley:0.99,range:1,coast:1,")
n=rep(n,"canyon:'assets/data/earth/canyon-shapes.json',","canyon:'assets/data/earth/canyon-shapes.json',coast:'assets/data/earth/coast-shapes.json',")
n=rep(n," return best;\n}"," if(S.coast)for(const f of S.coast.values()){if(lat<f.band[0]-0.1||lat>f.band[1]+0.1)continue;const m=shapeKm(lat,lon,f,false);if(m.km>10)continue;const sc=TIER.coast+m.km/1000;\n  if(sc<score||(sc===score&&m.area<size)){score=sc;size=m.area;best={cls:'coast',km:m.km,ref:'shape',name:(f[7]&&f[7][Math.max(0,langIndex(code))])||f[0],en:f[0]};}}\n return best;\n}")
wr('earth-natural.js',n)
LANGS=['en','zh-CN','zh-TW','es','fr','ja','ko']
T={'qFeatCoast':["coast","海岸","海岸","costa","côte","海岸","해안"]}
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
wr('earth-locale.js',s);print('applied coast shapes')
