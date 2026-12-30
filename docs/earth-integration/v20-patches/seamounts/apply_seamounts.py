# NGU seamount summits (assets/data/earth/seamounts-ngu.json): a "Seamount summit depth" row in the location query, within
# 1.5 km of a peak (same rule as summits and deeps), beside the grid depth rows. The value is NGU's grid analysis (shallowest
# depth inside the peak's closed contour of a compiled 2024 grid), labelled with NGU's data-quality class.
# argv: earth-query.js earth-locale.js   (edited in place, line endings kept; each anchor must occur exactly once)
import json,sys
q,l=sys.argv[1],sys.argv[2]
def rd(p):return open(p,encoding='utf-8',newline='').read()
def wr(p,s):open(p,'w',encoding='utf-8',newline='').write(s)
def one(s,a):
    assert s.count(a)==1,(s.count(a),a[:80]);return a
Q=rd(q)
a=one(Q,"let deeps=[];fetch('assets/data/earth/deeps.json',{credentials:'omit'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&Array.isArray(j.deeps))deeps=j.deeps;}).catch(()=>{});")
Q=Q.replace(a,a+"\n// NGU seamount summits (assets/data/earth/seamounts-ngu.json, Dolan et al. 2025, NLOD 2.0): grid-analysis summit depth with\n// NGU's data-quality class (share of directly measured data within 20 km, GEBCO TID), shown within 1.5 km of a peak.\nlet seamounts=[];fetch('assets/data/earth/seamounts-ngu.json',{credentials:'omit'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&Array.isArray(j.peaks))seamounts=j.peaks;}).catch(()=>{});\nfunction nearSeamount(lat,lon){const D=Math.PI/180;let best=null,bd=1.5;for(const s of seamounts){const d=6371*Math.acos(Math.min(1,Math.sin(lat*D)*Math.sin(s[1]*D)+Math.cos(lat*D)*Math.cos(s[1]*D)*Math.cos((lon-s[2])*D)));if(d<=bd){bd=d;best=s;}}return best;}")
a=one(Q,"  {const dp=nearDeep(state.lat,state.lon);if(dp)row(dl,t('qDeep'),fmt(dp[3])+' ± '+fmt(dp[4])+' m',dp[0]+' · '+dp[5]+' · '+t('qDeepNote'));}")
Q=Q.replace(a,a+"\n  {const sm=nearSeamount(state.lat,state.lon);if(sm)row(dl,t('qSeamount'),fmt(sm[3])+' m',(sm[6]?sm[6]+' · ':'')+t('qRelHeight')+' '+fmt(sm[4])+' m · '+t({dd:'qSmDd',di:'qSmDi',ii:'qSmIi'}[sm[5]])+' · NGU, Dolan et al. 2025 (NLOD 2.0) · '+t('qSeamountNote'));}")
wr(q,Q)
L=rd(l)
keys=L[L.index("const keys='")+12:].split("'")[0].split(' ');i=keys.index('qDeepNote')
nl='\r\n' if '\r\n' in L else '\n'
T={'en':['Seamount summit depth','shallowest depth inside the peak\'s contour on a compiled depth grid (automated analysis by NGU, not a spot sounding)','height above surroundings','over 90 % of data within 20 km measured directly','50–90 % of data within 20 km measured directly','under 50 % of data within 20 km measured directly (mostly interpolated)'],
 'zh-CN':['海底山顶水深','汇编水深网格上山顶等深线内的最浅值（NGU自动分析，非单点测深）','相对高度','周边20公里内超过90%为直接测量','周边20公里内50–90%为直接测量','周边20公里内不足50%为直接测量（以插值为主）'],
 'zh-TW':['海底山頂水深','彙編水深網格上山頂等深線內的最淺值（NGU自動分析，非單點測深）','相對高度','周邊20公里內超過90%為直接測量','周邊20公里內50–90%為直接測量','周邊20公里內不足50%為直接測量（以內插為主）'],
 'es':['Profundidad de la cima del monte submarino','profundidad mínima dentro del contorno de la cima en una malla batimétrica compilada (análisis automático de NGU, no un sondeo puntual)','altura sobre el entorno','más del 90 % de los datos en 20 km medidos directamente','50–90 % de los datos en 20 km medidos directamente','menos del 50 % de los datos en 20 km medidos directamente (sobre todo interpolado)'],
 'fr':['Profondeur du sommet du mont sous-marin','profondeur minimale dans le contour du sommet sur une grille bathymétrique compilée (analyse automatique du NGU, pas un sondage ponctuel)','hauteur au-dessus des environs','plus de 90 % des données dans un rayon de 20 km mesurées directement','50 à 90 % des données dans un rayon de 20 km mesurées directement','moins de 50 % des données dans un rayon de 20 km mesurées directement (surtout interpolé)'],
 'ja':['海山頂部の水深','編集水深格子上の頂部等深線内の最浅値（NGUの自動解析。単点測深ではありません）','周囲からの比高','周囲20 km以内のデータの90 %超が直接測深','周囲20 km以内のデータの50–90 %が直接測深','周囲20 km以内のデータの50 %未満が直接測深（主に補間）'],
 'ko':['해산 정상 수심','편집 수심 격자에서 정상 등심선 안의 최소 수심(NGU 자동 분석, 단일 측심 아님)','주변 대비 높이','반경 20 km 내 자료의 90 % 이상 직접 측정','반경 20 km 내 자료의 50–90 % 직접 측정','반경 20 km 내 자료의 50 % 미만 직접 측정(주로 보간)']}
for k,v in T.items():
    h='"'+k+'": [';s0=L.index(h);e0=L.index(nl+'  ]',s0);arr=json.loads(L[s0+len(h)-1:e0+len(nl)+3])
    assert len(arr)==len(keys),(k,len(arr),len(keys))
    anc='    '+json.dumps(arr[i],ensure_ascii=False)+','+nl
    assert L.count(anc)==1,(k,L.count(anc))
    L=L.replace(anc,anc+''.join('    '+json.dumps(x,ensure_ascii=False)+','+nl for x in v))
a=one(L," qDeep qDeepNote ");L=L.replace(a," qDeep qDeepNote qSeamount qSeamountNote qRelHeight qSmDd qSmDi qSmIi ")
wr(l,L)
print('ok')
