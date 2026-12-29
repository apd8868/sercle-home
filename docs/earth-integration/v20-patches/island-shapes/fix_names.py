# Name corrections (2026-12-29 06:52 cross-check, name-check.mjs -> name-check.json, Wikidata labels read 2026-12-29):
#  - Korean names with the transliteration "아일랜드" (English "Island") are replaced by the Wikidata ko label when it is
#    a native "...섬" form (Wikipedia/Wikidata usage; 세인트 매튜 아일랜드 -> 세인트매튜섬);
#  - two wrong Natural Earth names: Utupua Island en "Ryan Bullard" (not the island; Wikidata en "Utupua Island"), Adelaide Island
#    fr "Terre Adélie" (another place; Wikidata fr "île Adélaïde").
# Only these; transliteration variants that both sources use are kept. Writes name-fixes.json (before/after per field).
import json,sys
I=json.load(open(sys.argv[1],encoding='utf-8'));D=json.load(open('name-check.json',encoding='utf-8'))
wd={};[wd.setdefault((o['q'],o['lang']),o['wd']) for o in D['diff'] if o['wd']]
fx=[]
FIX={('Q2081472',0):'Utupua Island',('Q353920',4):'île Adélaïde'}
for f in I['features']:
    if f[9]=='lake' if len(f)>9 else False:continue
    ko=f[7][6]
    if '아일랜' in ko:
        c=[x for x in (wd.get((f[8],6)) or []) if x.endswith('섬') and '아일랜' not in x]
        if c:fx.append({'en':f[0],'q':f[8],'lang':'ko','before':ko,'after':c[0],'source':'Wikidata ko label'});f[7][6]=c[0]
    for (q,k),v in FIX.items():
        if f[8]==q and f[7][k]!=v:
            fx.append({'en':f[0],'q':q,'lang':['en','zh-CN','zh-TW','es','fr','ja','ko'][k],'before':f[7][k],'after':v,'source':'Wikidata label / enwiki title'});f[7][k]=v
            if k==0:f[0]=v
if 'Name corrections' not in I['source']:I['source']+=' Name corrections from Wikidata labels (read %s): %d Korean "아일랜드" transliterations, Utupua (en), Adelaide Island (fr).'%(D['read'][:10],sum(1 for x in fx if x['lang']=='ko'))
open(sys.argv[1],'w',encoding='utf-8').write(json.dumps(I,ensure_ascii=False,separators=(',',':')))
json.dump({'read':D['read'],'fixes':fx},open('name-fixes.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print(len(fx),'fixes');[print(' ',x['lang'],x['en'],'|',x['before'],'->',x['after']) for x in fx]
