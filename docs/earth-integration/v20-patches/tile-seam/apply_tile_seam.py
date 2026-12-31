# Terrain Tiles reading flagged as unreliable in the ocean where it is known to be wrong (2026-12-30 survey):
# - within 0.5 deg of the 180 deg meridian (data seam: Kiribati 1 N z9 -1,939 m vs ETOPO -5,787 m; Fiji -17.5 z9 -1,341 vs -2,533);
# - a 0 m tile value where the NOAA NCEI reference is 50 m or more below sea level (missing deep-ocean tiles, e.g. z12 west of 180).
# Only when the reference disagrees by more than max(25 m, 2 %) (the existing qSourcesDiffer rule). The value is kept and labelled;
# nothing is replaced. Panorae page: Earth globe, location query panel; left toolbar: Elevation / Depth query.
# argv: earth-query.js earth-locale.js (edited in place; line endings kept).
import sys,json
q,lo=sys.argv[1:3]
def rd(p):return open(p,encoding='utf-8',newline='').read()
def wr(p,s):open(p,'w',encoding='utf-8',newline='').write(s)
def r(s,a,b):
    assert s.count(a)==1,(s.count(a),a[:90]);return s.replace(a,b)
Q=rd(q)
nlq='\r\n' if '\r\n' in Q else '\n'
a="row(dl,t('qLocalPreview'),v,(n?n+' · ':'')+'Terrain Tiles ('+t('qOpenData')+') · '+fmt(state.local.resolution)+' m '+t('qTileSpacing'));}"
b=("row(dl,t('qLocalPreview'),v,(n?n+' · ':'')+'Terrain Tiles ('+t('qOpenData')+') · '+fmt(state.local.resolution)+' m '+t('qTileSpacing')+(tileSuspect(state)?' · '+t('qTileSeam'):''));}")
Q=r(Q,a,b)
a2="function render(state){"
b2=("// Terrain Tiles are wrong in the ocean near 180 deg and read 0 where deep-ocean tiles are missing: label the reading when the NOAA NCEI reference disagrees.\n"
    "function tileSuspect(state){\n"
    " const q=state.local?.elevation,ref=state.reference;if(!Number.isFinite(q)||!Number.isFinite(ref)||ref>=0)return false;\n"
    " const d=Math.abs(ref-q);if(!(d>Math.max(25,Math.abs(q)*.02)))return false;\n"
    " return Math.abs(state.lon)>=179.5||(q===0&&ref<=-50);\n"
    "}\n"
    "function render(state){").replace('\n',nlq)
Q=r(Q,a2,b2)
wr(q,Q)
L=rd(lo)
new={'en':"tile data known to be wrong here (ocean near 180° or missing deep-ocean tile); use the NOAA NCEI value",
 'zh-CN':"此处瓦片数据已知有误（180° 经线附近海域或缺失的深海瓦片）；以 NOAA NCEI 数值为准",
 'zh-TW':"此處瓦片資料已知有誤（180° 經線附近海域或缺失的深海瓦片）；以 NOAA NCEI 數值為準",
 'es':"datos de teselas erróneos aquí (océano cerca de 180° o tesela oceánica ausente); use el valor de NOAA NCEI",
 'fr':"données de tuiles connues comme erronées ici (océan près de 180° ou tuile océanique manquante) ; utiliser la valeur NOAA NCEI",
 'ja':"この地点のタイルデータは誤りが判明しています（180° 経線付近の海域、または深海タイルの欠落）。NOAA NCEI の値を参照してください",
 'ko':"이 지점의 타일 데이터는 오류가 확인됨(180° 경선 부근 해역 또는 누락된 심해 타일). NOAA NCEI 값을 참조하세요"}
nl='\r\n' if '\r\n' in L else '\n'
i=L.index("const keys='");j=L.index("'",i+12)
assert ' qTileSeam ' not in ' '+L[i+12:j]+' '
L=L[:j]+' qTileSeam'+L[j:]
for g,v in new.items():
    h='  "'+g+'": ['+nl;s0=L.index(h);e0=L.index(nl+'  ]',s0)
    L=L[:e0]+','+nl+'    '+json.dumps(v,ensure_ascii=False)+L[e0:]
wr(lo,L)
print('ok')
