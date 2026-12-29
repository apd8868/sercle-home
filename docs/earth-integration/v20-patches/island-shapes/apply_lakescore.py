# earth-063 finding 1 (2026-12-29, after apply_attr.py): a click inside a lake island scored 0, which also hid peaks,
# rivers and canyons on the island (they win on ordinary islands). Now the lake whose hole is that island is skipped,
# and the island scores TIER.valley-0.005: it beats valleys, ranges and land regions that enclose the whole lake
# (Great Rift Valley on Likoma, Central Lowlands on Manitoulin), and loses to point features within 98.5% of their radius.
import sys,os
D=sys.argv[1]
def rep(f,a,b):
    p=os.path.join(D,f);s=open(p,encoding='utf-8',newline='').read();assert s.count(a)==1,(f,a[:60]);open(p,'w',encoding='utf-8',newline='').write(s.replace(a,b))
rep('earth-natural.js',"let best=null,score=Infinity,size=Infinity,bestL=null,scoreL=Infinity,sizeL=Infinity;\n",
 "let best=null,score=Infinity,size=Infinity,bestL=null,scoreL=Infinity,sizeL=Infinity;\n"
 " // Lake island holding the click (island-shapes.json field 9 'lake'): its own lake is skipped below.\n"
 " let LI=null;if(S.island)for(const f of S.island.values())if(f[9]==='lake'&&!far(f,lat,lon,0)&&shapeKm(lat,lon,f,false).km===0){LI=f[4][0];break;}\n")
rep('earth-natural.js',"  if(!f&&!r)continue;\n","  if(!f&&!r)continue;\n  if(LI&&f&&l[0]==='lake'&&(f[5]||[]).some(h=>h.length===LI.length&&h[0]===LI[0]&&h[1]===LI[1]&&h[2]===LI[2]))continue;\n")
rep('earth-natural.js',"const sc=f[9]==='lake'&&m.km===0?0:TIER.island+m.km/1000;","const sc=f[9]==='lake'&&m.km===0?TIER.valley-0.005:TIER.island+m.km/1000;")
print('applied lake score')
