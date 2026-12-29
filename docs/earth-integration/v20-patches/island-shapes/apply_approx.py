# Approximate island outlines (2026-12-29, after apply_lakescore.py): island records with field 9 'approx' (circles from
# the Wikidata coordinate and area, replacing Natural Earth placeholder squares) carry wd:1, so the panel source note
# reads 'Natural Earth · Wikidata'.
import sys,os
D=sys.argv[1];p=os.path.join(D,'earth-natural.js');s=open(p,encoding='utf-8',newline='').read()
a="f[9]==='lake'?{wd:1}:{});";assert s.count(a)==1;open(p,'w',encoding='utf-8',newline='').write(s.replace(a,"f[9]==='lake'||f[9]==='approx'?{wd:1}:{});"));print('applied approx credit')
