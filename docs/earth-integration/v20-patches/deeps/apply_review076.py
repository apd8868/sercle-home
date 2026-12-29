# Review earth-076 fixes for the panel: summit heights keep their published decimals (Ben Nevis 1,344.527 m), and the two
# survey notes say the grid "usually" reads lower / shallower (evidence: GSI DEM +5.5 m at Kiyosumi, GMRT deeper at Brownson Deep).
# argv: earth-query.js earth-locale.js (in place, LF)
import sys
def sub(p,pairs):
    s=open(p,encoding='utf-8',newline='').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,a[:50],s.count(a));s=s.replace(a,b)
    open(p,'w',encoding='utf-8',newline='').write(s)
sub(sys.argv[1],[("fmt(sm[3],sm[3]%1?2:0)+' m'","fmt(sm[3],Math.min(3,(String(sm[3]).split('.')[1]||'').length))+' m'")])
sub(sys.argv[2],[
 ("averages the summit and reads lower)","averages the summit and usually reads lower)"),
 ("averages the trench floor and reads shallower)","averages the trench floor and usually reads shallower)"),
 ("网格单元会平均峰顶，读数偏低","网格单元会平均峰顶，读数通常偏低"),("网格单元会平均海沟底部，读数偏浅","网格单元会平均海沟底部，读数通常偏浅"),
 ("網格單元會平均峰頂，讀數偏低","網格單元會平均峰頂，讀數通常偏低"),("網格單元會平均海溝底部，讀數偏淺","網格單元會平均海溝底部，讀數通常偏淺"),
 ("la celda promedia la cumbre y da menos","la celda promedia la cumbre y suele dar menos"),("la celda promedia el fondo de la fosa y da menos","la celda promedia el fondo de la fosa y suele dar menos"),
 ("la cellule moyenne le sommet et donne moins","la cellule moyenne le sommet et donne en général moins"),("la cellule moyenne le fond de la fosse et donne moins","la cellule moyenne le fond de la fosse et donne en général moins"),
 ("格子は山頂を平均するため低く出ます","格子は山頂を平均するため通常は低く出ます"),("格子は海溝底を平均するため浅く出ます","格子は海溝底を平均するため通常は浅く出ます"),
 ("격자는 정상을 평균하여 낮게 나옵니다","격자는 정상을 평균하여 대개 낮게 나옵니다"),("격자는 해구 바닥을 평균하여 얕게 나옵니다","격자는 해구 바닥을 평균하여 대개 얕게 나옵니다")])
print('ok')
