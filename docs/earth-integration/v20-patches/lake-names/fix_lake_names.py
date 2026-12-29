# Lake name corrections (2026-12-29 07:22 cross-check, lake-check.mjs -> lake-check.json: Natural Earth 1:50m wikidataid,
# Wikidata labels/aliases/Wikipedia titles read 2026-12-29). Only these patterns, each from the Wikidata label:
#  en: "Lake " was prefixed to a name that already holds a generic lake word (Hu, Nuur, Köli, Co, Ozero, Réservoir, Rés.,
#      Res, Laguna, Represa, Zaliv, Meer, Lagoon, L., Ringeo) -> Wikidata en label ("Lake Hongze Hu" -> "Hongze Lake");
#  es/fr: names without a lake word whose Wikidata label holds one and all their words ("Gran Esclavo" ->
#      "Gran Lago del Esclavo", "Kariba" -> "Lago Kariba");
#  ko: transliterated foreign generic words (라고, 레저보어, 씨, 누르, 콜리, 후, 코) -> Wikidata ko label ending in 호/해/저수지;
#  ja: a name without Japanese script -> Wikidata ja label.
# The en name is also the key of lake-shapes.json (and field 10 of lake islands): all are renamed together.
# argv: natural-features.json lake-shapes.json island-shapes.json (edited in place). Writes lake-name-fixes.json.
import json,sys,re
D=json.load(open('lake-check.json',encoding='utf-8'))['out'];NF=json.load(open(sys.argv[1],encoding='utf-8'));LS=json.load(open(sys.argv[2],encoding='utf-8'));IS=json.load(open(sys.argv[3],encoding='utf-8'))
GEN=re.compile(r"(^|\s)(Hu|Nuur|Köli|Co|Ozero|Réservoir|Rés\.|Res|Laguna|Represa|Zaliv|Meer|Lagoon|L\.|Ringeo)(\s|$)")
LW={'es':re.compile(r'\b(lago|laguna|embalse|presa|represa|mar)\b',re.I),'fr':re.compile(r'\b(lac|lagune|réservoir|barrage|mer)\b',re.I)}
words=lambda t:re.findall(r"[\w']+",t.lower().replace('é','e').replace('è','e'))
KO=re.compile(r'(라고 |레저보어|씨$| 누르$| 콜리$| 후$| 코$)')
fx=[];ren={}
for o in D:
    w=o.get('wd');n=o['names']
    if not w:continue
    lab=lambda k:(w[k][0] if w[k] else None)
    new=list(n)
    if n[0].startswith('Lake ') and GEN.search(n[0][5:]) and lab(0) and lab(0)!=n[0]:new[0]=lab(0)
    for k,c in ((3,'es'),(4,'fr')):
        L=[x for x in w[k] if LW[c].search(x) and set(words(n[k]))<=set(words(x))] if w[k] else []
        if not LW[c].search(n[k]) and L:new[k]=L[0][0].upper()+L[0][1:]
    if KO.search(n[6]):
        L=[x for x in (w[6] or []) if re.search(r'(호|해|저수지)$',x)]
        if L:new[6]=L[0]
    if not re.search(r'[\u3040-\u30ff\u4e00-\u9fff]',n[5]) and w[5]:new[5]=w[5][0]
    for k in range(7):
        if new[k]!=n[k]:fx.append({'q':o['q'],'lon':o['lon'],'lat':o['lat'],'lang':['en','zh-CN','zh-TW','es','fr','ja','ko'][k],'before':n[k],'after':new[k]})
    if new!=n:
        for l in NF['labels']:
            if l[0]=='lake' and l[4][0]==n[0] and l[1]==o['lon'] and l[2]==o['lat']:l[4][:]=new
        if new[0]!=n[0]:
            for s in LS['features']:
                if s[0]==n[0] and s[1]==o['lon'] and s[2]==o['lat']:s[0]=new[0]
            ren[n[0]]=new[0]
for f in IS['features']:
    if len(f)>10 and f[10] in ren:f[10]=ren[f[10]]
note=' Lake names corrected from Wikidata labels (read 2026-12-29): %d fields (redundant "Lake" prefix, truncated es/fr, transliterated ko generics, Latin-script ja).'%len(fx)
if 'Lake names corrected' not in NF['source']:NF['source']+=note
if len(ren) and 'Lake names corrected' not in LS['source']:LS['source']+=note
for p,j in ((sys.argv[1],NF),(sys.argv[2],LS),(sys.argv[3],IS)):open(p,'w',encoding='utf-8').write(json.dumps(j,ensure_ascii=False,separators=(',',':')))
json.dump({'read':'2026-12-29','fixes':fx,'renamed_en':ren},open('lake-name-fixes.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print(len(fx),'fields,',len(ren),'en renames');[print(' ',x['lang'].ljust(3),x['before'],'->',x['after']) for x in fx]
