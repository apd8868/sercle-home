# Early Earth timeline: event ages from peer-reviewed literature (cited per event; facts, with ranges where published),
# locality coordinates from Wikidata P625 (CC0), fetched once into wd.json. No coordinate is entered by hand: an event
# whose locality has no Wikidata coordinate is listed without a map marker.
import sys,json
wd=json.load(open('wd.json',encoding='utf-8'))['entities']
def loc(q):
  c=wd[q]['claims'].get('P625')
  if not c:return None
  v=c[0]['mainsnak']['datavalue']['value'];return [round(v['latitude'],3),round(v['longitude'],3),q]
# [name_en, name_zh, age Ma (central), [older, younger] Ma or None, status, reference, wikidata locality or None]
EM=[
 ['Oldest Solar System solids (CAIs): start of the Solar System','太阳系最古老固体（CAI）：太阳系开始',4567.3,[4567.46,4567.14],'measured (Pb-Pb)','Connelly et al. 2012, Science 338, 651',None],
 ['Earth accretion and core formation (most within tens of Myr)','地球吸积与地核形成（主要在数千万年内）',4530,[4560,4500],'model age range (Hf-W)','Kleine et al. 2009, Geochim. Cosmochim. Acta 73, 5150',None],
 ['Moon-forming giant impact','形成月球的大碰撞',4450,[4510,4350],'debated range','Barboni et al. 2017, Sci. Adv. 3, e1602365 (>=4.51 Ga); Borg et al. 2011, Nature 477, 70 (~4.36 Ga)',None],
 ['Oldest terrestrial mineral: Jack Hills detrital zircon','地球最古老矿物：杰克山碎屑锆石',4404,[4412,4396],'measured (U-Pb)','Wilde et al. 2001, Nature 409, 175','Q4571428'],
 ['Nuvvuagittuq belt: possibly oldest crust','努夫亚吉图克绿岩带：可能最古老地壳',4280,[4280,3800],'disputed (4.28 vs ~3.8 Ga)','O\'Neil et al. 2008, Science 321, 1828','Q1219139'],
 ['Oldest intact rock: Acasta Gneiss','最古老完整岩石：阿卡斯塔片麻岩',4030,[4033,4027],'measured (U-Pb)','Bowring & Williams 1999, Contrib. Mineral. Petrol. 134, 3','Q338146'],
]
OL=[
 ['Last universal common ancestor (LUCA), molecular-clock estimate','最后共同祖先（LUCA），分子钟估计',4200,[4330,4090],'model estimate','Moody et al. 2024, Nature Ecol. Evol. 8, 1654',None],
 ['Possible microfossils, Nuvvuagittuq','可能的微化石（努夫亚吉图克）',3770,[4280,3770],'disputed','Dodd et al. 2017, Nature 543, 60','Q1219139'],
 ['Possible stromatolites, Isua','可能的叠层石（伊苏亚）',3700,[3710,3690],'disputed','Nutman et al. 2016, Nature 537, 535; Allwood et al. 2018, Nature 563, 241','Q1626318'],
 ['Stromatolites in hot-spring deposits, Dresser Formation','德雷瑟组温泉沉积中的叠层石',3480,None,'widely accepted','Djokic et al. 2017, Nature Commun. 8, 15263',None],
 ['Stromatolite reef, Strelley Pool Formation','斯特雷利池组叠层石礁',3430,None,'widely accepted','Allwood et al. 2006, Nature 441, 714',None],
 ['Microbial mats, Barberton greenstone belt','微生物席（巴伯顿绿岩带）',3416,None,'widely accepted','Tice & Lowe 2004, Nature 431, 549','Q25379514'],
 ['Great Oxidation Event','大氧化事件',2330,[2430,2220],'range','Poulton et al. 2021, Nature 592, 232; Gumsley et al. 2017, PNAS 114, 1811',None],
 ['Gunflint chert microfossils','冈弗林特燧石微化石',1880,None,'widely accepted','Fralick et al. 2002, Can. J. Earth Sci. 39, 1085',None],
 ['Ediacaran biota, Mistaken Point','埃迪卡拉生物群（米斯塔肯角）',567,[574,564],'measured (U-Pb)','Matthews et al. 2021, J. Geol. Soc. 178, jgs2020-040','Q3301928'],
 ['Base of the Cambrian (Cambrian explosion begins)','寒武纪开始（寒武纪大爆发）',538.8,[539,538.6],'ICS 2024','International Chronostratigraphic Chart v2024/12',None],
]
pack=lambda L:[{'en':a,'zh':b,'ma':c,'range':d,'status':e,'ref':f,'loc':loc(g) if g else None} for a,b,c,d,e,f,g in L]
out={'source':'Event ages: cited literature per event; locality coordinates: Wikidata P625 (CC0), present-day positions','earthmoon':pack(EM),'origin':pack(OL)}
json.dump(out,open(sys.argv[1]+'/early-earth.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
for k in('earthmoon','origin'):print(k,[(e['ma'],bool(e['loc'])) for e in out[k]])
