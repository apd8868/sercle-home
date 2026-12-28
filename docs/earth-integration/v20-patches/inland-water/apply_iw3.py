# Inland water, part 3 (earth-041 review; runs after apply_iw2.py):
# - inside test is km===0 (nearest() gives 0 only inside the outline; <0.05 let points 50 m off the shore count);
# - with no NCEI value (loading or unavailable) inland water still is not given the ocean's 0 m surface: the ellipsoid
#   uses the terrain-tile value (Caspian tile reads about the -29 m surface), said so;
# - three Natural Earth "lakes" are coastal lagoons open to the sea (Vistula Lagoon, Laguna Madre, Syvash): their
#   surface is sea level, so the ellipsoid row uses 0 m there, said so (qLagoonLevel). Mirim (lock, above sea level),
#   IJsselmeer (dammed) and low inland lakes are not included.
import sys,os,json
D=sys.argv[1]
def rd(f):return open(os.path.join(D,f),encoding='utf-8',newline='').read()
def wr(f,s):open(os.path.join(D,f),'w',encoding='utf-8',newline='').write(s)
def rep(s,a,b):
    assert s.count(a)==1,a[:70];return s.replace(a,b)
q=rd('earth-query.js')
q=rep(q," const inland=f=>!!f&&f.ref==='shape'&&f.km<0.05&&",
""" // Natural Earth "lakes" that are coastal lagoons open to the sea: surface at sea level.
 const SEA_LAGOON=['Lake Kaliningradskiy Zaliv','Lake Laguna Madre','Lake Syvash'];
 const inland=f=>!!f&&f.ref==='shape'&&f.km===0&&""")
q=rep(q,"iw=!lake&&ref!=null&&inland(state.feature);","iw=!lake&&inland(state.feature),lagoon=iw&&!surface.seafloor()&&SEA_LAGOON.includes(state.feature.en);")
q=rep(q,"const H=iw?ref:lake?","const H=iw?(lagoon?0:(ref??state.local.elevation)):lake?")
q=rep(q,":iw?t('qInlandH')+' · ':'')",":lagoon?t('qLagoonLevel')+' · ':iw?t('qInlandH')+' · ':'')")
wr('earth-query.js',q)
LANGS=['en','zh-CN','zh-TW','es','fr','ja','ko']
T={'qLagoonLevel':["surface taken as sea level (coastal lagoon open to the sea)","水面按海平面计（与海相通的潟湖）","水面按海平面計（與海相通的潟湖）","superficie tomada al nivel del mar (laguna costera abierta al mar)","surface prise au niveau de la mer (lagune côtière ouverte sur la mer)","水面は海面とみなす（海とつながる潟湖）","수면을 해수면으로 봄(바다와 통하는 석호)"]}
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
wr('earth-locale.js',s);print('applied inland water 3')
