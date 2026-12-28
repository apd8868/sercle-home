# Inland water, part 2 (runs after apply_iw.py): the GMRT multibeam row and the terrain-tile row also read inland water
# as sea ("depth 669 m" from 0 m, "sea-floor elevation -29 m" for the Caspian surface). Inside inland water they show the
# elevation with a lake-area label instead (key qInlandMultibeam; qInlandWater reused for the terrain-tile note).
import sys,os,json
D=sys.argv[1]
def rd(f):return open(os.path.join(D,f),encoding='utf-8',newline='').read()
def wr(f,s):open(os.path.join(D,f),'w',encoding='utf-8',newline='').write(s)
def rep(s,a,b):
    assert s.count(a)==1,a[:70];return s.replace(a,b)
q=rd('earth-query.js')
# the branch and V20 differ in the row's condition and loading text: change only the label and the value
q=rep(q,"row(dl,t('qMultibeam'),","row(dl,inland(state.feature)?t('qInlandMultibeam'):t('qMultibeam'),")
q=rep(q,"fmt(state.gmrt)+' m'","fmt(inland(state.feature)?-state.gmrt:state.gmrt)+' m'")
q=rep(q,"  if(state.local){const [l,v,n]=describe(state.local,t('qElevation'));row(dl,t('qLocalPreview'),v,(n?n+' · ':'')+",
"  if(state.local){const iwl=inland(state.feature)&&Number.isFinite(state.local.elevation);const [l,v,n]=iwl?[null,fmt(state.local.elevation)+' m',t('qInlandWater')]:describe(state.local,t('qElevation'));row(dl,t('qLocalPreview'),v,(n?n+' · ':'')+")
wr('earth-query.js',q)
LANGS=['en','zh-CN','zh-TW','es','fr','ja','ko']
T={'qInlandMultibeam':["Lake-area elevation (multibeam synthesis)","湖区高程（多波束合成）","湖區高程（多波束合成）","Elevación en el lago (síntesis multihaz)","Altitude dans le lac (synthèse multifaisceau)","湖域の標高（マルチビーム合成）","호수 지역 고도(멀티빔 합성)"]}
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
wr('earth-locale.js',s);print('applied inland water 2')
