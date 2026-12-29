# earth-063 nits 3/4 (2026-12-29): evidence only, shipped names unchanged.
# - 'not dominant' reasons name both items by QID (an item without an English label printed 'undefined');
# - names.zhs / names.zht hold what add_lake_islands.py ships (zhconv zh-cn / zh-tw of the Wikidata label used);
#   names.zh_label and src.zhs / src.zht record the label and that the script form was converted.
import json,sys,re,zhconv
P=json.load(open('picked.json',encoding='utf-8'));W=json.load(open('wd-lakeislands.json',encoding='utf-8'))
hits={(o['lake'],o['hole']):list({h['q']:h for h in o['hits']}.values()) for o in W['out']}
n=0
for r in P['rej']:
    if 'not dominant' in r[2]:
        a,b=hits[(r[0],r[1])][:2];r[2]=f"{a.get('en')} {a['q']} not dominant ({a['sl']} vs {b.get('en') or '(no en label)'} {b['q']} {b['sl']})";n+=1
for o in P['acc']:
    nm,src,l=o['names'],o['src'],o['labels']
    if nm.get('zhs') is None and nm.get('zht') is None:continue
    raw=nm.get('zh_label') or (l.get('zh-hans') or l.get('zh-cn') or l.get('zh-hant') or l.get('zh-tw') or l.get('zh') or nm['zhs'])
    nm['zh_label']=raw
    cs=zhconv.convert(nm['zhs'],'zh-cn');ct=zhconv.convert(nm['zht'],'zh-tw').replace('裡','里').replace('託','托')
    for k,v,want in (('zhs',cs,('zh-hans','zh-cn')),('zht',ct,('zh-hant','zh-tw'))):
        own=any(l.get(x)==v for x in want)
        if src[k] in ('label','title') and not own and v!=nm[k] or (src[k]=='label' and not own):
            src[k]=src[k].split(' ')[0]+' zh, converted with zhconv' if not src[k].endswith('zhconv') else src[k]
        nm[k]=v
json.dump(P,open('picked.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print('reasons fixed',n,'| sample',[(o['names']['en'],o['names']['zhs'],o['names']['zht'],o['src']['zhs'],o['src']['zht']) for o in P['acc'] if o['names']['en'] in ('Ukerewe Island','Chizumulu Island')])
