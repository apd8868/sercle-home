# Island groups for clicks on land (2026-12-28): group-shapes.json holds 104 Natural Earth 1:10m Island group outlines
# (hulls over sea) named from their Wikidata item labels. nearest() finds the smallest group the click is inside (or the
# nearest within 2 km) and attaches it as result.group to a sea, ocean or undersea result, or returns it alone (cls
# 'group') when nothing else matched. The query panel shows the group only when the elevation sample says land (kind
# land or below-sea-land) and the feature it would show is none, a sea or an ocean: Male, Nassau, Papeete, Naha, Honolulu
# name their archipelago; at sea inside a hull the sea stays. Key qFeatGroup (7 languages). Runs after apply_bbox.py.
import sys,os,json
D=sys.argv[1]
def rd(f):return open(os.path.join(D,f),encoding='utf-8',newline='').read()
def wr(f,s):open(os.path.join(D,f),'w',encoding='utf-8',newline='').write(s)
def rep(s,a,b):
    assert s.count(a)==1,a[:70];return s.replace(a,b)
n=rd('earth-natural.js')
n=rep(n,"island:'assets/data/earth/island-shapes.json',","island:'assets/data/earth/island-shapes.json',group:'assets/data/earth/group-shapes.json',")
n=rep(n," if(best&&best.cls==='undersea')best.land=bestL;\n",
" if(best&&best.cls==='undersea')best.land=bestL;\n"
" // Island groups (group-shapes.json): hulls over sea, so only offered for the panel to use on land (result.group).\n"
" let grp=null,ga=Infinity,gk=Infinity;if(S.group)for(const f of S.group.values()){if(far(f,lat,lon,3))continue;const m=shapeKm(lat,lon,f,false);if(m.km>2)continue;\n"
"  if(m.km<gk||(m.km===gk&&m.area<ga)){gk=m.km;ga=m.area;grp={cls:'group',km:m.km,ref:'shape',name:(f[7]&&f[7][Math.max(0,langIndex(code))])||f[0],en:f[0]};}}\n"
" if(grp){if(!best)return grp;if(best.cls==='sea'||best.cls==='ocean'||best.cls==='undersea')best.group=grp;}\n")
wr('earth-natural.js',n)
q=rd('earth-query.js')
q=rep(q,"{const onLand=!!state.local&&(state.local.kind==='land'||state.local.kind==='below-sea-land'),f=state.feature&&state.feature.cls==='undersea'&&onLand?state.feature.land:state.feature;if(f)row(dl,t('qFeature')",
"{const onLand=!!state.local&&(state.local.kind==='land'||state.local.kind==='below-sea-land'),F=state.feature;let f=F&&F.cls==='undersea'&&onLand?F.land:F;\n   // An island group (hull over sea) is shown only on land, where nothing more specific than a sea matched.\n   if(onLand&&F&&F.group&&(!f||f.cls==='sea'||f.cls==='ocean'))f=F.group;if(f&&f.cls==='group'&&!onLand)f=null;if(f)row(dl,t('qFeature')")
wr('earth-query.js',q)
LANGS=['en','zh-CN','zh-TW','es','fr','ja','ko']
T={'qFeatGroup':["island group","群岛","群島","archipiélago","archipel","諸島","제도"]}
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
wr('earth-locale.js',s);print('applied island groups')
