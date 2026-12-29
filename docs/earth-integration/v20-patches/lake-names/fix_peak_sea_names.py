# Peak / sea label names: 6 clear errors found by label-check.mjs (peak-check.json, sea-check.json; Wikidata read
# 2026-12-29 09:22). Each new value is a Wikidata label or alias of the matched item; asserted against the check files.
# argv: natural-features.json out-fixes.json   (edited in place)
import json,sys
p=sys.argv[1];nf=json.load(open(p,encoding='utf-8'))
K=['en','zh-CN','zh-TW','es','fr','ja','ko']
F=[('peak-check.json','Jbel Toubkal','ko','제벨 투브칼','투브칼산','Arabic jbel transliterated'),
   ('peak-check.json','Mount Gongga','ko','공가 샨','공가산','Chinese shan transliterated'),
   ('peak-check.json','Denali','ko','다닐리산','디날리산','misspelt'),
   ('peak-check.json','Mount Takahe','ja','タカへ山','タカヘ山','hiragana he in katakana name'),
   ('peak-check.json','Mount Takahe','fr','Mount Takahe','Mont Takahé','left in English'),
   ('sea-check.json','Ungava Bay','ko','웅가바 베이','웅가바만','English bay transliterated')]
fx=[]
for f,en,c,b,a,why in F:
    o=next(x for x in json.load(open(f,encoding='utf-8'))['out'] if x['en']==en);k=K.index(c)
    assert o['names'][k]==b and a in o['wd'][k],(en,c)
    l=next(x for x in nf['labels'] if x[1]==o['lon'] and x[2]==o['lat'] and x[4][0]==en);assert l[4][k]==b;l[4][k]=a
    fx.append({'cls':l[0],'lon':l[1],'lat':l[2],'q':o['q'],'lang':c,'before':b,'after':a,'why':why})
nf['source']+=' Peak/sea label names: %d fields corrected from Wikidata labels (read 2026-12-29), see tools/peak-sea-name-fixes.json.'%len(fx)
json.dump(nf,open(p,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
json.dump({'fixes':fx},open(sys.argv[2],'w',encoding='utf-8'),ensure_ascii=False,indent=1);print(len(fx),'fields')
