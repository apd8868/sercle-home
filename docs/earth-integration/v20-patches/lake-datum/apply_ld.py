# Great Lakes datum fix for the location query (earth-query.js + earth-locale.js). The NCEI DEM Global Mosaic item
# greatlakes_lakedatum holds lake-bed heights relative to each lake's chart datum (IGLD 1985 Low Water Datum), not to
# sea level; the panel showed them as sea-level elevations (Lake Superior 47.48 N 86.5 W: -202 m, ETOPO 2022 -23 m).
# Converted with the chart datum of the lake the point lies in (bounding boxes); elsewhere (connecting rivers) the
# ETOPO 2022 value from the same response is used. Over such a lake the ellipsoid height uses the chart datum as the
# water surface unless the sea-floor view is on (as the ocean uses 0). Keys qLakeBed, qLakeDatum, qLakeLevel.
import sys,os,json
D=sys.argv[1]
def rd(f):return open(os.path.join(D,f),encoding='utf-8',newline='').read()
def wr(f,s):open(os.path.join(D,f),'w',encoding='utf-8',newline='').write(s)
q=rd('earth-query.js')
def r(a,b):
    global q
    assert q.count(a)==1,a[:70];q=q.replace(a,b)
r(" async function noaa(lat,lon){\n",
""" // Chart datums (IGLD 1985 Low Water Datum, NOAA) of the Great Lakes, with boxes around each lake; St. Clair before
 // Erie, Erie and Ontario before Huron (Huron's box reaches 79.6 W, over western Lake Ontario; Huron has no water
 // there south of Georgian Bay, 44.45 N). Michigan and Huron share one level (176.0 m).
 const LAKE_DATUM=[['St. Clair',174.4,42.25,42.75,-82.95,-82.38],['Superior',183.2,46.35,49.05,-92.3,-84.3],['Erie',173.5,41.3,42.95,-83.7,-78.8],['Michigan',176.0,41.55,46.1,-88.1,-84.7],['Ontario',74.2,43.15,44.3,-79.9,-76.0],['Huron',176.0,42.95,46.4,-84.8,-79.6]];
 const lakeDatum=(lat,lon)=>LAKE_DATUM.find(d=>lat>=d[2]&&lat<=d[3]&&lon>=d[4]&&lon<=d[5])||null;
 async function noaa(lat,lon){
""")
r("  const j=await r.json(),raw=j.value;if(raw===''||raw==null)return null;const v=Number(raw),a=j.catalogItems?.features?.[0]?.attributes||{};\n  if(!(Number.isFinite(v)&&Math.abs(v)<12000))return null;\n  const ps=Number(a.LowPS);\n  return {v,source:String(a.Name||'DEM Global Mosaic').replace(/\\.tiff?$/i,''),cell:Number.isFinite(ps)?ps*111320:null};  // north-south cell size",
"""  const j=await r.json(),raw=j.value;if(raw===''||raw==null)return null;
  // The item that gave the value is the first one (finest first) with data at the point; an item listed first can have
  // no data there (CRM over eastern Lake Ontario, the lake-datum grid over the Niagara River).
  const items=j.catalogItems?.features||[],vals=j.properties?.Values||[];const has=i=>vals[i]!=null&&vals[i]!==''&&Number.isFinite(Number(vals[i]));
  let k=items.findIndex((f,i)=>has(i));let v=k>=0?Number(vals[k]):Number(raw),a=(k>=0?items[k]:items[0])?.attributes||{};
  // no per-item values: a lake-datum first item may not be the one that gave the mosaic value, so it cannot be converted
  if(k<0&&/^greatlakes_lakedatum/i.test(a.Name||''))return null;
  // greatlakes_lakedatum is relative to the lake's chart datum: add it; with no known lake use the next item with data.
  let lake=null;
  if(/^greatlakes_lakedatum/i.test(a.Name||'')){const L=lakeDatum(lat,lon);
   if(L){v=L[1]+v;lake=L[1];}
   else{k=items.findIndex((f,i)=>i>k&&has(i)&&!/^greatlakes_lakedatum/i.test(f.attributes?.Name||''));if(k<0)return null;v=Number(vals[k]);a=items[k].attributes||{};}}
  if(!(Number.isFinite(v)&&Math.abs(v)<12000))return null;
  const ps=Number(a.LowPS);
  return {v,source:String(a.Name||'DEM Global Mosaic').replace(/\\.tiff?$/i,''),cell:Number.isFinite(ps)?ps*111320:null,lakeDatum:lake};  // north-south cell size""")
r("state.refSource=r?.source||'';state.refCell=r?.cell??null;","state.refSource=r?.source||'';state.refCell=r?.cell??null;state.refLake=r?.lakeDatum??null;")
# Over a Great Lake the reference row is the lake-bed elevation, with the depth below the chart datum; the generic
# land/ocean labels (ground elevation, or depth below sea level) would be wrong there, and the terrain tile reads the
# lake surface, so no 'sources differ' note.
r("  else {const [l,v,n]=describe(window.EarthElevationCore.classify(ref,","  else if(state.refLake!=null)row(dl,t('qLakeBed'),fmt(ref)+' m',t('qLakeDatum',fmt(state.refLake,1),fmt(state.refLake-ref))+' · NOAA NCEI DEM Global Mosaic · '+state.refSource+(state.refCell?' · '+t('qGrid')+' ≈ '+fmt(state.refCell)+' m':''));\n  else {const [l,v,n]=describe(window.EarthElevationCore.classify(ref,")
r("   const H=state.local.kind==='ocean'&&!surface.seafloor()?0:(ref??state.local.elevation);\n   row(dl,t('qEllipsoid'),fmt(H+state.local.geoid,1)+' m','EGM96 N = '+fmt(state.local.geoid,1)+' m (1° '+t('qGridNote')+', ±2 m '+t('qTypical')+')');",
"""   // Over a Great Lake (chart datum known) the water surface is the chart datum unless the sea floor is shown.
   const lake=state.refLake!=null&&!surface.seafloor();
   const H=state.local.kind==='ocean'&&!surface.seafloor()?0:lake?state.refLake:(ref??state.local.elevation);
   row(dl,t('qEllipsoid'),fmt(H+state.local.geoid,1)+' m',(lake?t('qLakeLevel',fmt(state.refLake,1))+' · ':'')+'EGM96 N = '+fmt(state.local.geoid,1)+' m (1° '+t('qGridNote')+', ±2 m '+t('qTypical')+')');""")
wr('earth-query.js',q)
LANGS=['en','zh-CN','zh-TW','es','fr','ja','ko']
T={'qLakeBed':["Lake-bed elevation","湖底海拔","湖底海拔","Elevación del lecho del lago","Altitude du fond du lac","湖底の標高","호수 바닥 해발고도"],
'qLakeDatum':["depth {1} m below the chart datum {0} m (IGLD 1985)","湖深 {1} 米（湖图基准面 {0} 米以下，IGLD 1985）","湖深 {1} 公尺（湖圖基準面 {0} 公尺以下，IGLD 1985）","profundidad {1} m bajo el datum de carta {0} m (IGLD 1985)","profondeur {1} m sous le zéro des cartes {0} m (IGLD 1985)","海図基準面 {0} m（IGLD 1985）から深さ {1} m","해도 기준면 {0} m(IGLD 1985) 아래 수심 {1} m"],
'qLakeLevel':["lake surface taken as the chart datum {0} m; the actual level varies by about 1 m","湖面按湖图基准面 {0} 米计，实际水位约有 1 米变化","湖面按湖圖基準面 {0} 公尺計，實際水位約有 1 公尺變化","superficie del lago tomada como el datum de carta {0} m; el nivel real varía cerca de 1 m","surface du lac prise au zéro des cartes {0} m ; le niveau réel varie d’environ 1 m","湖面は海図基準面 {0} m とみなす（実際の水位は約 1 m 変動）","호수면은 해도 기준면 {0} m로 간주(실제 수위는 약 1 m 변동)"]}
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
wr('earth-locale.js',s);print('applied lake datum')
