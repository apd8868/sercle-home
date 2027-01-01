# IPCC AR6 WGI Figure SPM.8 data (CEDA, catalogue 98af2184e13e4b91893ab72f301790db, CC BY 4.0).
# a: GSAT anomaly vs 1850-1900 (5%, mean, 95%), b: September Arctic sea-ice area (10^6 km2), c: global ocean surface pH,
# d: GMSL vs 1900 (decadal, central and 17-83% where published; SSP5-8.5 low-confidence 83/95%), e: 2300 assessed ranges.
import sys,csv,json
S=['SSP1_1_9','SSP1_2_6','SSP2_4_5','SSP3_7_0','SSP5_8_5'];K={'SSP1_1_9':'ssp119','SSP1_2_6':'ssp126','SSP2_4_5':'ssp245','SSP3_7_0':'ssp370','SSP5_8_5':'ssp585'}
def rd(f,nd):
  r=list(csv.reader(open('spm8/'+f,encoding='utf-8-sig')));return [[int(float(x[0]))]+[round(float(v),nd) for v in x[1:4]] for x in r[1:] if x]
out={'source':'IPCC AR6 WGI Summary for Policymakers, Figure SPM.8 data (Fyfe, Fox-Kemper, Kopp, Garner), CEDA catalogue 98af2184e13e4b91893ab72f301790db, CC BY 4.0','baseline':{'tas':'1850-1900','sl':'1900 (subtract 0.158 m for a 1995-2014 baseline)'},'tas':{},'sia':{},'ph':{}}
for v,pre,nd in(('tas','tas_global_',3),('sia','sia_arctic_september_',3),('ph','phos_global_',4)):
  out[v]['hist']=rd(pre+'Historical.csv',nd)
  for s in S:out[v][K[s]]=rd(pre+s+'.csv',nd)
r=list(csv.reader(open('spm8/global_sea_level_projected.csv',encoding='utf-8-sig')));h=r[0]
out['sl']={'cols':h[1:],'rows':[[int(x[0])]+[round(float(v),3) for v in x[1:]] for x in r[1:] if x]}
r=list(csv.reader(open('spm8/global_sea_level_observed.csv',encoding='utf-8-sig')));out['slobs']=[[int(x[0])]+[round(float(v),3) for v in x[1:4]] for x in r[1:] if x]
r=list(csv.reader(open('spm8/global_sea_level_2300_assessed.csv',encoding='utf-8-sig')));out['sl2300']=dict(zip(r[0][1:],[round(float(v),2) for v in r[1][1:]]))
json.dump(out,open(sys.argv[1]+'/future-ar6.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print({k:(v['ssp245'][-1] if isinstance(v,dict) and 'ssp245' in v else None) for k,v in out.items()},out['sl']['cols'],out['sl2300'])
