# Range/land label names: fix only clear errors found by label-check.mjs (range-check.json, Wikidata read 2026-12-29):
#  ko: transliterated English/French/Spanish generic word (레인지, 마운틴, 베이신, 페닌슐라, 체인, 코디렐라, 플래니시, 포인트)
#      -> Wikidata ko label ending in a Korean generic (산맥, 분지, 반도, 고원, 곶, 평원, 사막);
#  ja: katakana generic (・レンジ, ・マウンテンズ, アップランド) -> Wikidata ja label ending 山脈/高原;
#  fr/es: name still holding an English generic word (Upland/Mountains/Range/Plateau/Delta/Highlands) -> Wikidata label with a
#      local generic word; es "Guinea" for Guiana (Guayana).
# argv: range-check.json natural-features.json out-fixes.json   (natural-features edited in place)
import json,re,sys
rc=json.load(open(sys.argv[1],encoding='utf-8'));p=sys.argv[2];nf=json.load(open(p,encoding='utf-8'))
K=['en','zh-CN','zh-TW','es','fr','ja','ko']
KO_T=re.compile('레인지|마운틴|베이신|페닌슐라|체인 |코디렐라|플래니시|포인트');KO_G=re.compile('(산맥|분지|반도|고원|곶|평원|사막)$')
JA_T=re.compile('・レンジ|・マウンテンズ|アップランド');JA_G=re.compile('(山脈|高原)$')
EN_G=re.compile(r'\b(Upland|Mountains|Range|Plateau|Delta|Highlands?)\b')
LG={'fr':re.compile(r'(?i)\b(plateau|haut-plateau|haut plateau|delta|monts|montagnes|chaîne|plaine|désert)\b'),'es':re.compile(r'(?i)\b(altiplanicie|meseta|montañas|montes|cordillera|sierra|delta|llanura|tierras altas)\b')}
fx=[]
for o in rc['out']:
    if not o.get('wd'):continue
    l=next(x for x in nf['labels'] if x[0]==o['cls'] and x[1]==o['lon'] and x[2]==o['lat'] and x[4][0]==o['en'])
    for k,c in enumerate(K):
        n=l[4][k];w=o['wd'][k] or [];new=None
        if c=='ko' and KO_T.search(n+' '):new=next((x for x in w if KO_G.search(x)),None)
        elif c=='ja' and JA_T.search(n):new=next((x for x in w if JA_G.search(x)),None)
        elif c in('fr','es') and EN_G.search(n):new=next((x for x in w if LG[c].search(x)),None)
        if c=='es' and 'Guinea' in n and 'Guiana' in l[4][0]:new=next((x for x in w if 'Guayana' in x),None)
        if new:new=new[0].upper()+new[1:]
        if new and new!=n:
            fx.append({'cls':l[0],'lon':l[1],'lat':l[2],'q':o['q'],'lang':c,'before':n,'after':new});l[4][k]=new
nf['source']+=' Range/land label names partly corrected from Wikidata labels (read 2026-12-29): %d fields (transliterated or untranslated generic words), see tools/region-name-fixes.json.'%len(fx)
json.dump(nf,open(p,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
json.dump({'read':rc['read'],'rule':'see fix_region_names.py','fixes':fx},open(sys.argv[3],'w',encoding='utf-8'),ensure_ascii=False,indent=1)
print(len(fx),'fields');[print(' ',f['lang'],f['before'],'->',f['after']) for f in fx]
