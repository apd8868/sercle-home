# Summit authority notes in the user's language (location query "Surveyed summit height" row).
# The notes in summits.json are English provenance strings from three regular templates (Kartverket, swisstopo, GSI);
# the panel now rebuilds them from locale strings. English output is byte-identical to the stored note; a note that
# matches no template (the 4 one-off survey notes) is shown unchanged. Point numbers, dates, rows and accuracies are
# copied from the note, never recomputed.
# argv: earth-query.js earth-locale.js   (edited in place, line endings kept; each anchor must occur exactly once)
import json,sys
q,l=sys.argv[1],sys.argv[2]
def rd(p):return open(p,encoding='utf-8',newline='').read()
def wr(p,s):open(p,'w',encoding='utf-8',newline='').write(s)
def one(s,a):
    assert s.count(a)==1,(s.count(a),a[:80]);return a
Q=rd(q)
a=one(Q,"  {const sm=nearSummit(state.lat,state.lon);if(sm)row(dl,t('qSurveyed'),")
fn=("  // Summit authority note in the user's language: the three regular templates are rebuilt from locale strings with the\n"
    "  // point number, accuracy, list date and row copied from the stored note; anything else is shown as stored.\n"
    "  const smNote=n=>{let m=n.match(/^Kartverket trig point (\\S+) on the top \\(NN2000; stated ±([\\d.]+) m; (theodolite and tape|theodolite and EDM|levelling|static GNSS|unknown method); (bolt height|height at the foot of the cairn)\\)$/);\n"
    "   if(m)return t('qKvNote',m[1],m[2],t({'theodolite and tape':'qMTape','theodolite and EDM':'qMEdm','levelling':'qMLevel','static GNSS':'qMGnss','unknown method':'qMUnknown'}[m[3]]),t(m[4]==='bolt height'?'qRefBolt':'qRefCairn'));\n"
    "   m=n.match(/^swisstopo swissNAMES3D (\\d{4}) \\((main|alpine) summit, LN02, metre\\)$/);if(m)return t('qChNote',m[1],t(m[2]==='main'?'qChMain':'qChAlpine'));\n"
    "   m=n.match(/^Geospatial Information Authority of Japan \\(GSI\\), ([\\d,]+)-mountain list (\\d{4}-\\d\\d-\\d\\d), row (\\d+) \\((triangulation point|spot height|measured point), metre(; kanji not encodable in the Shift_JIS CSV restored)?\\)$/);\n"
    "   if(m)return t('qGsiNote',m[1],m[2],m[3],t({'triangulation point':'qGsiTri','spot height':'qGsiSpot','measured point':'qGsiMeas'}[m[4]]),m[5]?t('qGsiKanji'):'');\n"
    "   return n;};\n")
Q=Q.replace(a,fn+a)
a=one(Q,"sm[0]+' · '+sm[4]+' · '+t('qSurveyedNote')")
Q=Q.replace(a,"sm[0]+' · '+smNote(sm[4])+' · '+t('qSurveyedNote')")
wr(q,Q)
NEW='qKvNote qMTape qMEdm qMLevel qMGnss qMUnknown qRefBolt qRefCairn qChNote qChMain qChAlpine qGsiNote qGsiTri qGsiSpot qGsiMeas qGsiKanji'.split()
T={
'en':['Kartverket trig point {0} on the top (NN2000; stated ±{1} m; {2}; {3})','theodolite and tape','theodolite and EDM','levelling','static GNSS','unknown method','bolt height','height at the foot of the cairn',
      'swisstopo swissNAMES3D {0} ({1}, LN02, metre)','main summit','alpine summit',
      'Geospatial Information Authority of Japan (GSI), {0}-mountain list {1}, row {2} ({3}, metre{4})','triangulation point','spot height','measured point','; kanji not encodable in the Shift_JIS CSV restored'],
'zh-CN':['挪威测绘局（Kartverket）三角点 {0}，位于峰顶（NN2000；标称精度 ±{1} m；{2}；{3}）','经纬仪加钢尺','经纬仪加电磁波测距','水准测量','静态GNSS','测量方法未知','标志高程','石堆底部高程',
      '瑞士联邦测绘局 swisstopo swissNAMES3D {0}（{1}，LN02，米）','主峰','高山峰顶',
      '日本国土地理院（GSI）{0}座山岳名录 {1}，第{2}行（{3}，米{4}）','三角点','标高点','测定点','；已恢复Shift_JIS CSV无法编码的汉字'],
'zh-TW':['挪威測繪局（Kartverket）三角點 {0}，位於峰頂（NN2000；標稱精度 ±{1} m；{2}；{3}）','經緯儀加鋼尺','經緯儀加電子測距','水準測量','靜態GNSS','測量方法未知','標石高程','石堆底部高程',
      '瑞士聯邦測繪局 swisstopo swissNAMES3D {0}（{1}，LN02，公尺）','主峰','高山峰頂',
      '日本國土地理院（GSI）{0}座山岳名錄 {1}，第{2}列（{3}，公尺{4}）','三角點','標高點','測定點','；已還原Shift_JIS CSV無法編碼的漢字'],
'es':['vértice geodésico de Kartverket {0} en la cima (NN2000; precisión declarada ±{1} m; {2}; {3})','teodolito y cinta','teodolito y distanciómetro','nivelación','GNSS estático','método desconocido','altura del clavo','altura al pie del hito de piedras',
      'swisstopo swissNAMES3D {0} ({1}, LN02, metros)','cumbre principal','cumbre alpina',
      'Autoridad de Información Geoespacial de Japón (GSI), lista de {0} montañas {1}, fila {2} ({3}, metros{4})','vértice geodésico','cota','punto medido','; kanji no codificables en el CSV Shift_JIS restaurados'],
'fr':['point géodésique Kartverket {0} au sommet (NN2000 ; précision annoncée ±{1} m ; {2} ; {3})','théodolite et ruban','théodolite et distancemètre','nivellement','GNSS statique','méthode inconnue','hauteur du repère','hauteur au pied du cairn',
      'swisstopo swissNAMES3D {0} ({1}, LN02, mètres)','sommet principal','sommet alpin',
      'Autorité d\u2019information géospatiale du Japon (GSI), liste des {0} montagnes {1}, ligne {2} ({3}, mètres{4})','point géodésique','point coté','point mesuré',' ; kanji non codables dans le CSV Shift_JIS restitués'],
'ja':['ノルウェー地図局（Kartverket）三角点 {0}、山頂（NN2000、公称精度 ±{1} m、{2}、{3}）','セオドライトと巻尺','セオドライトと光波測距','水準測量','スタティックGNSS','測量方法不明','標識の高さ','ケルン基部の高さ',
      'スイス連邦地形局 swisstopo swissNAMES3D {0}（{1}、LN02、メートル）','主峰','高山の山頂',
      '国土地理院（GSI）日本の主な山岳標高 {0}山 {1}、{2}行目（{3}、メートル{4}）','三角点','標高点','測定点','、Shift_JISのCSVで表せない漢字を復元'],
'ko':['노르웨이 지도청(Kartverket) 삼각점 {0}, 정상(NN2000, 공칭 정확도 ±{1} m, {2}, {3})','경위의와 줄자','경위의와 전자거리측정','수준측량','정적 GNSS','측량 방법 미상','표지 높이','돌무더기 밑부분 높이',
      '스위스 연방지형청 swisstopo swissNAMES3D {0}({1}, LN02, 미터)','주봉','고산 정상',
      '일본 국토지리원(GSI) {0}개 산 목록 {1}, {2}행({3}, 미터{4})','삼각점','표고점','측정점','; Shift_JIS CSV로 표기할 수 없는 한자 복원'],
}
L=rd(l)
keys=L[L.index("const keys='")+12:].split("'")[0].split(' ');i=keys.index('qSmIi')
assert not set(NEW)&set(keys)
nl='\r\n' if '\r\n' in L else '\n'
for k,v in T.items():
    assert len(v)==len(NEW),(k,len(v))
    h='"'+k+'": [';s0=L.index(h);e0=L.index(nl+'  ]',s0);arr=json.loads(L[s0+len(h)-1:e0+len(nl)+3])
    assert len(arr)==len(keys),(k,len(arr),len(keys))
    anc='    '+json.dumps(arr[i],ensure_ascii=False)+','+nl
    assert L[s0:e0+4].count(anc)==1,(k,)
    p0=L.index(anc,s0);L=L[:p0+len(anc)]+''.join('    '+json.dumps(x,ensure_ascii=False)+','+nl for x in v)+L[p0+len(anc):]
a=one(L," qSmDd qSmDi qSmIi ");L=L.replace(a," qSmDd qSmDi qSmIi "+' '.join(NEW)+" ")
wr(l,L)
print('ok')
