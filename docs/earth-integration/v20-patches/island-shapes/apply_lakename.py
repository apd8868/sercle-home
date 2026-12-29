# earth-067 (2026-12-29, after apply_approx.py): lake islands carry field 10 = their lake's English name; a click inside
# one skips that lake by name (approximate-circle lake islands no longer equal a lake hole). Hole equality still works.
import sys,os
D=sys.argv[1];p=os.path.join(D,'earth-natural.js');s=open(p,encoding='utf-8',newline='').read()
def rep(a,b):
    global s
    assert s.count(a)==1,a[:60];s=s.replace(a,b)
rep("shapeKm(lat,lon,f,false).km===0){LI=f[4][0];break;}","shapeKm(lat,lon,f,false).km===0){LI=f;break;}")
rep("if(LI&&f&&l[0]==='lake'&&(f[5]||[]).some(h=>h.length===LI.length&&h[0]===LI[0]&&h[1]===LI[1]&&h[2]===LI[2]))continue;",
    "if(LI&&l[0]==='lake'&&(l[4][0]===LI[10]||f&&(f[5]||[]).some(h=>h.length===LI[4][0].length&&h[0]===LI[4][0][0]&&h[1]===LI[4][0][1]&&h[2]===LI[4][0][2])))continue;")
open(p,'w',encoding='utf-8',newline='').write(s);print('applied lake name skip')
