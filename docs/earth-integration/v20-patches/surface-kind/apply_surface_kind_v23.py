# V23 candidate variant of apply_surface_kind.py (site-a, site-b): V23 has no GMRT 'unavailable' row (its GMRT row
# shows only where tiles answered ocean) and site-a has no undersea->land feature rule; those two edits apply only where present.
# Land or sea when Terrain Tiles fail (PANORAE-QA-003 item 2; review earth-087 finding 8).
# argv: earth-query.js earth-locale.js (edited in place, line endings kept).
# Terrain tiles decide when they answered. Otherwise: GEBCO_2026 TID 0 (land cell) or a measured TID (10-17, 44: soundings, sea).
# TID 40/41 is NOT evidence: GEBCO codes below-sea-level land as 40 (GetFeatureInfo 2026-12-30: Badwater, Death Valley
# 36.2297 N 116.7669 W value 40; Las Vegas 0).
# Then the NOAA elevation reference above sea level (unless the point lies inside a sea outline: conflict -> unknown), then a Natural Earth outline the point lies inside
# (sea / ocean / undersea -> sea; land / island / island group / range / canyon -> land). Inland water stays water.
# Without such evidence the kind is unknown: sea "unavailable" rows are not shown and one row says
# "Land or sea: unknown" once the other sources have settled. No value is guessed.
import sys,json
q,lo=sys.argv[1:3]
def rd(p):return open(p,encoding='utf-8',newline='').read()
def wr(p,s):open(p,'w',encoding='utf-8',newline='').write(s)
def r(s,a,b,n=1):
    assert s.count(a)==n,(s.count(a),a[:80]);return s.replace(a,b)
LANDK="(state.local.kind==='land'||state.local.kind==='below-sea-land')"
Q=rd(q)
Q=r(Q,"  // Known land: the terrain-tile kind when tiles answered, else the elevation reference above sea level; never inland water.\n"
      "  const knownLand=!inland(state.feature)&&(state.local?"+LANDK+":(Number.isFinite(ref)&&ref>0));\n",
      "  // Land or sea: terrain tiles when they answered; else GEBCO TID 0 (land) or a measured TID (sea; TID 40 also marks land below sea level), the reference above sea level,\n"
      "  // then a Natural Earth outline the point lies inside. Inland water is water. No evidence -> null (unknown), never a guess.\n"
      "  const inShape=f=>!!f&&f.ref==='shape'&&f.km===0,dsc=state.depthSource?state.depthSource.code:undefined,seaShape=inShape(state.feature)&&['sea','ocean','undersea'].includes(state.feature.cls);\n"
      "  const surfaceKind=inland(state.feature)?'water':state.local?("+LANDK+"?'land':'sea'):dsc===0?'land':state.depthSource&&state.depthSource.measured?'sea':(Number.isFinite(ref)&&ref>0)?(seaShape?null:'land')\n"
      "   :seaShape?'sea':inShape(state.feature)&&['land','island','group','range','canyon'].includes(state.feature.cls)?'land':null;\n"
      "  const knownLand=surfaceKind==='land',seaRows=surfaceKind==='sea'||surfaceKind==='water';\n")
if Q.count("&&!knownLand)row(dl,t('qMultibeam')"):Q=r(Q,"&&!knownLand)row(dl,t('qMultibeam')","&&seaRows)row(dl,t('qMultibeam')")
if Q.count("  {const onLand=state.local?"+LANDK+":(Number.isFinite(ref)&&ref>0),F=state.feature;"):Q=r(Q,"  {const onLand=state.local?"+LANDK+":(Number.isFinite(ref)&&ref>0),F=state.feature;",
      "  {const onLand=state.local?"+LANDK+":knownLand,F=state.feature;")
Q=r(Q,"window.EarthCurrents?.failed?.()&&!knownLand)","window.EarthCurrents?.failed?.()&&seaRows)")
Q=r(Q,"state.dsFailed&&!knownLand)","state.dsFailed&&seaRows)")
Q=r(Q,"  if(ds&&ds.code!==0)row(dl,t('qDepthSource')","  if(ds&&ds.code!==0&&!knownLand)row(dl,t('qDepthSource')")
Q=r(Q,"if(wv?.failed){if(!knownLand)","if(wv?.failed){if(seaRows)")
Q=r(Q,"if(sea?.failed){if(!knownLand)","if(sea?.failed){if(seaRows)")
a="  if(!state.local&&state.localFailed){row(dl,t('qLocalPreview'),t('qUnavailable'),'Terrain Tiles ('+t('qOpenData')+')');row(dl,t('qEllipsoid'),t('qUnavailable'),'EGM96 · Terrain Tiles ('+t('qOpenData')+')');}"
Q=r(Q,a,a+"\n  if(!state.local&&state.localFailed&&surfaceKind===null&&state.depthSource!==undefined&&state.feature!==undefined&&state.reference!==undefined)row(dl,t('qSurfaceKind'),t('qUnknown'),t('qSurfaceNote'));")
assert 'knownLand' in Q and Q.count('!knownLand')==1  # only the depth-source row
wr(q,Q)
L=rd(lo)
new={'en':["Land or sea","Unknown","Terrain Tiles unavailable; GEBCO TID, the elevation reference and Natural Earth outlines do not settle it"],
 'zh-CN':["陆地或海洋","未知","地形瓦片不可用；GEBCO TID、高程参考和 Natural Earth 轮廓均无法判定"],
 'zh-TW':["陸地或海洋","未知","地形瓦片無法使用；GEBCO TID、高程參考和 Natural Earth 輪廓均無法判定"],
 'es':["Tierra o mar","Desconocido","Terrain Tiles no disponible; GEBCO TID, la referencia de elevación y los contornos de Natural Earth no lo determinan"],
 'fr':["Terre ou mer","Inconnu","Terrain Tiles indisponible ; GEBCO TID, la référence d’altitude et les contours Natural Earth ne permettent pas de trancher"],
 'ja':["陸か海か","不明","地形タイルを利用できません。GEBCO TID、標高参照値、Natural Earth の輪郭でも判定できません"],
 'ko':["육지 또는 바다","알 수 없음","지형 타일을 사용할 수 없음. GEBCO TID, 고도 기준값, Natural Earth 윤곽으로도 판정할 수 없음"]}
nl='\r\n' if '\r\n' in L else '\n'
i=L.index("const keys='");j=L.index("'",i+12)
assert ' qSurfaceKind ' not in ' '+L[i+12:j]+' '
L=L[:j]+' qSurfaceKind qUnknown qSurfaceNote'+L[j:]
for g,vals in new.items():
    h='  "'+g+'": ['+nl;s0=L.index(h);e0=L.index(nl+'  ]',s0)
    L=L[:e0]+','+''.join(nl+'    '+json.dumps(v,ensure_ascii=False)+(',' if k<2 else '') for k,v in enumerate(vals))+L[e0:]
wr(lo,L)
print('ok')
