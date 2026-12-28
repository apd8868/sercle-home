# Tsunami-model DEMs in the NCEI mosaic named *_mhw* hold heights relative to Mean High Water, not mean sea level. They
# win only where no finer NAVD88 grid exists (mostly Alaska: Kodiak, Sitka). Keep the value (finest data) and say so in
# the source note (key qMhwDatum). Runs after apply_ld.py.
import sys,os,json
D=sys.argv[1]
def rd(f):return open(os.path.join(D,f),encoding='utf-8',newline='').read()
def wr(f,s):open(os.path.join(D,f),'w',encoding='utf-8',newline='').write(s)
q=rd('earth-query.js')
a="'NOAA NCEI DEM Global Mosaic · '+(state.refSource||'')+"
assert q.count(a)==1
q=q.replace(a,"'NOAA NCEI DEM Global Mosaic · '+(state.refSource||'')+(/mhw/i.test(state.refSource||'')?' · '+t('qMhwDatum'):'')+")
wr('earth-query.js',q)
LANGS=['en','zh-CN','zh-TW','es','fr','ja','ko']
T={'qMhwDatum':["heights relative to mean high water (MHW), not mean sea level","高程以平均高潮面（MHW）为基准，非平均海平面","高程以平均高潮面（MHW）為基準，非平均海平面","alturas referidas a la pleamar media (MHW), no al nivel medio del mar","altitudes rapportées aux pleines mers moyennes (MHW), pas au niveau moyen de la mer","高さは平均高潮面（MHW）基準で、平均海面ではない","높이는 평균고조면(MHW) 기준이며 평균해수면이 아님"]}
T={k:dict(zip(LANGS,v)) for k,v in T.items()}
s=rd('earth-locale.js')
k0="const keys='";i=s.index(k0)+len(k0);j=s.index("'",i);keys=s[i:j].split(' ')
assert not any(x in keys for x in T)
a=s.index('const values=')+13;d=0;e=a
while True:
  if s[e]=='{':d+=1
  elif s[e]=='}':
    d-=1
    if d==0:e+=1;break
  e+=1
vals=json.loads(s[a:e]);assert list(vals)==LANGS
ins=' '+' '.join(T);s=s[:j]+ins+s[j:];a+=len(ins);e+=len(ins);blocks=s[a:e]
for lang in vals:
  hdr='"'+lang+'": [';bi=blocks.index(hdr);be=blocks.index('\n  ]',bi)
  blocks=blocks[:be]+''.join(',\n    '+json.dumps(T[x][lang],ensure_ascii=False) for x in T)+blocks[be:]
s=s[:a]+blocks+s[e:];assert all(len(v)==len(keys)+len(T) for v in json.loads(blocks).values())
wr('earth-locale.js',s);print('applied mhw')
