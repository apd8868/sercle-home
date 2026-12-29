# Name attribution (2026-12-29, after apply_lakeisl.py): island-group and lake-island names come from Wikidata
# (labels / Wikipedia titles), outlines from Natural Earth. Results carry wd:1 and the query panel's source note reads
# 'Natural Earth · Wikidata' for them (it read 'Natural Earth' only; found in the 00:55 headless check).
import sys,os
D=sys.argv[1]
def rep(f,a,b):
    p=os.path.join(D,f);s=open(p,encoding='utf-8',newline='').read();assert s.count(a)==1,(f,a[:60]);open(p,'w',encoding='utf-8',newline='').write(s.replace(a,b))
rep('earth-natural.js',"const c=()=>({cls:'island',km:m.km,ref:'shape',name:(f[7]&&f[7][Math.max(0,langIndex(code))])||f[0],en:f[0]});",
    "const c=()=>Object.assign({cls:'island',km:m.km,ref:'shape',name:(f[7]&&f[7][Math.max(0,langIndex(code))])||f[0],en:f[0]},f[9]==='lake'?{wd:1}:{});")
rep('earth-natural.js',"grp={cls:'group',km:gk,ref:'shape',name:","grp={cls:'group',wd:1,km:gk,ref:'shape',name:")
rep('earth-query.js',"+' · '+(f.cls==='undersea'?'IHO-IOC GEBCO':'Natural Earth'));}","+' · '+(f.cls==='undersea'?'IHO-IOC GEBCO':'Natural Earth'+(f.wd?' · Wikidata':'')));}")
print('applied attribution')
