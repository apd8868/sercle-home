# Adds the GSI (Geospatial Information Authority of Japan) list of Japanese mountains (1003zan20260331.csv, gsi.go.jp,
# read 2026-12-29; GSI content terms, attribution "Source: GSI") to summits.json. Heights are the GSI values in metres
# (triangulation point / spot height / measured point). Name = GSI name + Hepburn romanisation of the GSI reading.
# Rows within 100 m of an existing summits.json entry are skipped (the curated entry is kept).
# argv: zan.csv summits.json(in place)
import csv,io,json,math,re,sys
rows=list(csv.reader(io.StringIO(open(sys.argv[1],'rb').read().decode('cp932'))))
assert rows[0][:5]==['連番','索引番号','山名＜山頂名＞','山名よみ＜山頂名よみ＞','標高値(m)'],rows[0];rows=rows[1:]
K={'三角点':'triangulation point','標高点':'spot height','測定点':'measured point'}
B=dict(zip('あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん',
 'a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho ma mi mu me mo ya yu yo ra ri ru re ro wa o n'.split()))
B.update(dict(zip('がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽゐゑ','ga gi gu ge go za ji zu ze zo da ji zu de do ba bi bu be bo pa pi pu pe po i e'.split())))
SM={'ゃ':'ya','ゅ':'yu','ょ':'yo'};SV={'ぁ':'a','ぃ':'i','ぅ':'u','ぇ':'e','ぉ':'o'}
def kana(s):
    o='';i=0
    while i<len(s):
        c=s[i];n=s[i+1] if i+1<len(s) else ''
        if c=='っ':
            nx=kana(s[i+1:i+2]) if n else '';o+=('t' if nx.startswith('ch') else nx[:1]);i+=1;continue
        if c=='ん':o+='n'+("'" if n and (n in 'あいうえおやゆよ') else '');i+=1;continue
        r=B.get(c)
        if r is None:raise ValueError('kana '+c+' in '+s)
        if n in SM:r=(r[:-1] if r.endswith('i') and r not in('i',) else r)+SM[n][1:] if r in('shi','chi','ji') else r[:-1]+SM[n];i+=2
        elif n in SV:r=r[:-1]+SV[n];i+=2
        else:i+=1
        o+=r
    o=re.sub('ou(?![aeiou])','ō',o);o=re.sub('oo(?![aeiou])','ō',o);o=re.sub('uu(?!n)','ū',o)
    return o
SUF=[('岳',('だけ','たけ')),('嶽',('だけ','たけ')),('山',('さん','ざん','やま','せん','ぜん')),('峰',('みね','ほう','ぽう','ぼう')),('森',('もり',)),('岳',('がく',))]
def seg(name,yomi):
    y=yomi.replace('ー','')
    y=''.join(chr(ord(c)-0x60) if 'ァ'<=c<='ヶ' else c for c in y)
    for k,ys in SUF:
        if name.endswith(k):
            for s in ys:
                if y.endswith(s) and len(y)>len(s):return (kana(y[:-len(s)]).capitalize()+'-'+kana(s))
    return kana(y).capitalize()
def roman(name,yomi):
    DL=r'([（）＜＞・ 　\[\]])'
    ns=re.split(DL,name);ys=re.split(DL,yomi);out=''
    al=len(ns)==len(ys)
    M={'[':'[',']':']','（':' (','）':')','＜':' – ','＞':'','・':' ',' ':' ','　':' '}
    for i,y in enumerate(ys):
        if y in M:out+=M[y];continue
        if not y:continue
        out+=seg(ns[i] if al else '',y)
    return re.sub(r'\s+',' ',out).strip()
p=sys.argv[2];S=json.load(open(p,encoding='utf-8'));old=list(S['summits'])
def km(a,b,c,d):D=math.pi/180;return 6371*math.acos(min(1,math.sin(a*D)*math.sin(c*D)+math.cos(a*D)*math.cos(c*D)*math.cos((b-d)*D)))
add=[];skip=[]
for r in rows:
    seq,idx,name,yomi,h,kind,pref,lat,lon=r[:9];lat=float(lat);lon=float(lon);h=int(h)
    near=[o for o in old if km(lat,lon,o[1],o[2])<0.1]
    if near:skip.append((name,near[0][0],h,near[0][3]));continue
    add.append([name+' ('+roman(name,yomi)+')',lat,lon,h,'Geospatial Information Authority of Japan (GSI), 1,003-mountain list 2026-03-31, row %s (%s, metre)'%(seq,K[kind])])
S['summits']=old+add
S['source']=S['source'].split(' Japanese list:')[0]+' Japanese list: all %d rows of the GSI 1,003-mountain list (1003zan20260331.csv, read 2026-12-29; GSI content terms, source: Geospatial Information Authority of Japan), name with a Hepburn romanisation of the GSI reading; %d rows already listed above are kept as curated.'%(len(rows),len(skip))
json.dump(S,open(p,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print('rows',len(rows),'added',len(add),'skipped',len(skip))
for s in skip:print('  skip',s)
