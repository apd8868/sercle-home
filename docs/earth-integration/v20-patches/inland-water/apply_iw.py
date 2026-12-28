# Inland water (2026-12-28): inside a mapped lake outline (Natural Earth, lake-shapes.json) or the Caspian Sea, the
# DEM value is the lake bed where the lake's bathymetry is mapped and roughly the water surface where it is not, so it
# is neither "ground elevation / land below sea level" (Lake Baikal: -1,148 m was shown as land) nor a sea depth from
# 0 m (Caspian, surface about -28 m). A lake-area row says so; the ellipsoid row no longer puts the Caspian surface at 0.
# No lake surface level is invented: none is available from an authoritative live source here. Runs after the
# nearby-feature and lake-datum groups (Great Lakes with a chart datum keep their lake-bed row).
import sys,os,json
D=sys.argv[1]
def rd(f):return open(os.path.join(D,f),encoding='utf-8',newline='').read()
def wr(f,s):open(os.path.join(D,f),'w',encoding='utf-8',newline='').write(s)
def rep(s,a,b):
    assert s.count(a)==1,a[:70];return s.replace(a,b)
n=rd('earth-natural.js')
n=rep(n,"best={cls:l[0],km,ref,name:l[4][Math.max(0,langIndex(code))]||l[4][0]};","best={cls:l[0],km,ref,name:l[4][Math.max(0,langIndex(code))]||l[4][0],en:l[4][0]};")
wr('earth-natural.js',n)
q=rd('earth-query.js')
q=rep(q,"  else {const [l,v,n]=describe(window.EarthElevationCore.classify(ref,state.local?.ocean??null),t('qElevation'));",
"""  else if(inland(state.feature))row(dl,t('qInlandWater'),fmt(ref)+' m',t('qInlandNote',state.feature.name)+' · NOAA NCEI DEM Global Mosaic · '+(state.refSource||'')+(state.refCell?' · '+t('qGrid')+' ≈ '+fmt(state.refCell)+' m':''));
  else {const [l,v,n]=describe(window.EarthElevationCore.classify(ref,state.local?.ocean??null),t('qElevation'));""")
q=rep(q,"   const lake=state.refLake!=null&&!surface.seafloor();\n   const H=state.local.kind==='ocean'&&!surface.seafloor()?0:lake?state.refLake:(ref??state.local.elevation);",
"""   const lake=state.refLake!=null&&!surface.seafloor(),iw=!lake&&ref!=null&&inland(state.feature);
   // Inland water without a known surface level: the height of the grid value, said so (not 0 m for the Caspian).
   const H=iw?ref:lake?state.refLake:state.local.kind==='ocean'&&!surface.seafloor()?0:(ref??state.local.elevation);""")
q=rep(q,"(lake?t('qLakeLevel',fmt(state.refLake,1))+' · ':'')+'EGM96 N = '","(lake?t('qLakeLevel',fmt(state.refLake,1))+' · ':iw?t('qInlandH')+' · ':'')+'EGM96 N = '")
q=rep(q," function describe(r,label){",""" // Inside a lake outline, or the Caspian Sea (an inland sea whose surface is not sea level).
 const inland=f=>!!f&&f.ref==='shape'&&f.km<0.05&&(f.cls==='lake'||(f.cls==='sea'&&/^Caspian/.test(f.en||'')));
 function describe(r,label){""")
wr('earth-query.js',q)
LANGS=['en','zh-CN','zh-TW','es','fr','ja','ko']
T={'qInlandWater':["Lake-area elevation","湖区高程","湖區高程","Elevación en el lago","Altitude dans le lac","湖域の標高","호수 지역 고도"],
'qInlandNote':["inside {0}: the grid holds the lake bed where its bathymetry is mapped, otherwise about the water surface; no lake surface level is used here",
 "位于{0}内：已有湖底测深处为湖底高程，否则约为水面高程；此处未使用湖面水位",
 "位於{0}內：已有湖底測深處為湖底高程，否則約為水面高程；此處未使用湖面水位",
 "dentro de {0}: la malla da el fondo del lago donde hay batimetría, si no aproximadamente la superficie del agua; aquí no se usa el nivel del lago",
 "dans {0} : la grille donne le fond du lac là où sa bathymétrie existe, sinon à peu près la surface de l'eau ; le niveau du lac n'est pas utilisé ici",
 "{0}の内側：湖底の測深がある所は湖底、ない所はほぼ水面の標高。ここでは湖面水位を使っていない",
 "{0} 안: 수심 측량이 있는 곳은 호수 바닥, 없는 곳은 대략 수면 고도이며 여기서는 호수 수위를 쓰지 않음"],
'qInlandH':["height of the grid value above, not of the lake surface","为上方网格值的高度，非湖面高度","為上方網格值的高度，非湖面高度","altura del valor de la malla, no de la superficie del lago","hauteur de la valeur de la grille, pas de la surface du lac","上のグリッド値の高さで、湖面の高さではない","위 격자값의 높이이며 호수면 높이가 아님"]}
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
wr('earth-locale.js',s);print('applied inland water')
