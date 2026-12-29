# Measured deepest points (Bongiovanni, Stewart & Jamieson 2022, GDJ 9:108-123, Table 1): a "Measured deepest point
# depth" row in the location query, within 1.5 km of a listed deep, beside the grid depth (never instead of it).
# argv: earth-query.js earth-locale.js   (edited in place; each anchor must occur exactly once)
import re,sys
q,l=sys.argv[1],sys.argv[2]
Q=open(q,encoding='utf-8').read()
def one(s,a):
    assert s.count(a)==1,(s.count(a),a[:80]);return a
a=one(Q,"let summits=[];fetch('assets/data/earth/summits.json',{credentials:'omit'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&Array.isArray(j.summits))summits=j.summits;}).catch(()=>{});")
Q=Q.replace(a,a+"\n// Measured deepest points (assets/data/earth/deeps.json): multibeam survey depths of the deepest places, shown within\n// 1.5 km beside the grid depth, which averages a narrow trench floor and reads shallower.\nlet deeps=[];fetch('assets/data/earth/deeps.json',{credentials:'omit'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&Array.isArray(j.deeps))deeps=j.deeps;}).catch(()=>{});\nfunction nearDeep(lat,lon){const D=Math.PI/180;let best=null,bd=1.5;for(const s of deeps){const d=6371*Math.acos(Math.min(1,Math.sin(lat*D)*Math.sin(s[1]*D)+Math.cos(lat*D)*Math.cos(s[1]*D)*Math.cos((lon-s[2])*D)));if(d<=bd){bd=d;best=s;}}return best;}")
a=one(Q,"  {const sm=nearSummit(state.lat,state.lon);if(sm)row(dl,t('qSurveyed'),fmt(sm[3],sm[3]%1?2:0)+' m',sm[0]+' · '+sm[4]+' · '+t('qSurveyedNote'));}")
Q=Q.replace(a,a+"\n  {const dp=nearDeep(state.lat,state.lon);if(dp)row(dl,t('qDeep'),fmt(dp[3])+' ± '+fmt(dp[4])+' m',dp[0]+' · '+dp[5]+' · '+t('qDeepNote'));}")
open(q,'w',encoding='utf-8',newline='\n').write(Q)
L=open(l,encoding='utf-8').read()
a=one(L," qSurveyed qSurveyedNote ");L=L.replace(a," qSurveyed qSurveyedNote qDeep qDeepNote ")
T={'en':('Measured deepest point depth','multibeam survey of the deepest point (EM 124, CTD-calibrated), not the grid value (a grid cell averages the trench floor and reads shallower)'),
 'zh-CN':('实测最深点深度','最深点多波束实测值（EM 124，经CTD校准），非网格值（网格单元会平均海沟底部，读数偏浅）'),
 'zh-TW':('實測最深點深度','最深點多波束實測值（EM 124，經CTD校準），非網格值（網格單元會平均海溝底部，讀數偏淺）'),
 'es':('Profundidad medida del punto más profundo','levantamiento multihaz del punto más profundo (EM 124, calibrado con CTD), no el valor de la malla (la celda promedia el fondo de la fosa y da menos)'),
 'fr':('Profondeur mesurée du point le plus profond','relevé multifaisceau du point le plus profond (EM 124, étalonné par CTD), pas la valeur de grille (la cellule moyenne le fond de la fosse et donne moins)'),
 'ja':('最深点の実測水深','最深点のマルチビーム実測値（EM 124、CTDで較正）。格子値ではありません（格子は海溝底を平均するため浅く出ます）'),
 'ko':('최심점 실측 수심','최심점 멀티빔 실측값(EM 124, CTD 보정)이며 격자값이 아닙니다(격자는 해구 바닥을 평균하여 얕게 나옵니다)')}
N={'en':'official survey, not the DEM grid value (a grid cell averages the summit and reads lower)',
 'zh-CN':'官方实测值，非数字高程网格值（网格单元会平均峰顶，读数偏低）','zh-TW':'官方實測值，非數值高程網格值（網格單元會平均峰頂，讀數偏低）',
 'es':'medición oficial, no el valor de la malla DEM (la celda promedia la cumbre y da menos)','fr':'relevé officiel, pas la valeur de grille du MNT (la cellule moyenne le sommet et donne moins)',
 'ja':'公式測量値。DEM格子値ではありません（格子は山頂を平均するため低く出ます）','ko':'공식 측량값이며 DEM 격자값이 아닙니다(격자는 정상을 평균하여 낮게 나옵니다)'}
for k,(a1,a2) in T.items():
    anc='    "'+N[k]+'",\n';one(L,anc)
    L=L.replace(anc,anc+'    "'+a1+'",\n    "'+a2+'",\n')
open(l,'w',encoding='utf-8',newline='\n').write(L)
print('ok')
