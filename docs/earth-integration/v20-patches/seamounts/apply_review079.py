# Fixes from model review earth-079 for the NGU seamount row (keeps line endings).
# argv: earth-query.js earth-locale.js
# - e5: an unknown quality code no longer throws (class text left out instead of t(undefined)).
# - c7: label says "undersea mountain" (NGU "undersjøiske fjell": mounds, knolls, banks, rises, not only seamounts).
# - c6: "(mostly interpolated)" dropped; NGU defines ii only as < 50 % direct (indirect = interpolated and/or satellite-based).
# - c5: Korean dd text "90 % 이상" (>=) -> "90 % 초과" (>), as NGU's > 90 %.
import sys
q,l=sys.argv[1],sys.argv[2]
def edit(p,pairs):
    s=open(p,encoding='utf-8',newline='').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,s.count(a),a[:60]);s=s.replace(a,b)
    open(p,'w',encoding='utf-8',newline='').write(s)
edit(q,[("' m · '+t({dd:'qSmDd',di:'qSmDi',ii:'qSmIi'}[sm[5]])+' · NGU",
         "' m'+({dd:1,di:1,ii:1}[sm[5]]?' · '+t({dd:'qSmDd',di:'qSmDi',ii:'qSmIi'}[sm[5]]):'')+' · NGU")])
edit(l,[('"Seamount summit depth"','"Undersea mountain summit depth"'),
        ('"Profundidad de la cima del monte submarino"','"Profundidad de la cima de la montaña submarina"'),
        ('"Profondeur du sommet du mont sous-marin"','"Profondeur du sommet de la montagne sous-marine"'),
        ('"海山頂部の水深"','"海底の山の頂部水深"'),
        ('"해산 정상 수심"','"해저산 정상 수심"'),
        (' measured directly (mostly interpolated)"',' measured directly"'),
        ('为直接测量（以插值为主）"','为直接测量"'),
        ('為直接測量（以內插為主）"','為直接測量"'),
        (' medidos directamente (sobre todo interpolado)"',' medidos directamente"'),
        (' mesurées directement (surtout interpolé)"',' mesurées directement"'),
        ('が直接測深（主に補間）"','が直接測深"'),
        ('50 % 미만 직접 측정(주로 보간)"','50 % 미만 직접 측정"'),
        ('90 % 이상 직접 측정"','90 % 초과 직접 측정"')])
print('ok')
