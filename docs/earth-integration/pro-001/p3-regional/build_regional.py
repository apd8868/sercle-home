# EARTH-PRO-001 P3.1: CMIP6 regional ensemble for Future Earth from the IPCC WGI AR6 Atlas repository
# (Iturbide et al. 2022, Sci Data 9:629; datasets CC BY 4.0 under the CMIP6 terms of use; one run per model).
# Inputs: monthly regional means (land+sea, cos-lat weighted, 1 deg) for tas (degC) and pr (mm/day); W5E5 obs.
# Output (outdir): regional.json (meta, regions, period table, baselines, obs) + regional.i16 (annual percentiles).
# Anomalies: tas in degC, pr in % of the baseline, relative to 1995-2014 (AR6 Atlas baseline) per model, then the
# ensemble percentiles across models. Annual series 1850-2014 from historical, 2015-2100 per SSP (historical+SSP
# only for models that have both). Percentiles: 10/50/90 annual; 5/17/50/83/95 for 20-year period means.
import sys,os,glob,json,csv,re
import numpy as np
OUT=sys.argv[1];SSP=['ssp126','ssp245','ssp370','ssp585']
def read(f):
  rows=[r for r in csv.reader(l for l in open(f,encoding='utf-8') if not l.startswith('#'))]
  head=rows[0][1:];d=np.array([[float(x) if x not in('','NA','NaN') else np.nan for x in r[1:]] for r in rows[1:]])
  yrs=np.array([int(r[0][:4]) for r in rows[1:]]);mon=np.array([int(r[0][5:7]) for r in rows[1:]])
  Y=np.unique(yrs);A=np.full((len(Y),len(head)),np.nan)
  for k,y in enumerate(Y):
    m=yrs==y
    if m.sum()==12:A[k]=d[m].mean(0)
  return head,Y,A
def models(v):
  M={}
  for f in glob.glob(f'{v}/CMIP6_*.csv'):
    m=re.match(r'.*CMIP6_(.+)_(historical|ssp\d+)_(r\d+i\d+p\d+f\d+)\.csv',f.replace('\\','/'));M.setdefault(m.group(1),{})[m.group(2)]=f
  return M
res={};regions=None
for v in ['tas','pr']:
  M=models(v);ens={s:[] for s in SSP};hist=[];base_abs=[];used={s:[] for s in SSP}
  for name,fs in sorted(M.items()):
    if 'historical' not in fs:continue
    h,Yh,Ah=read(fs['historical']);regions=regions or h;assert h==regions
    hh=np.full((165,len(h)),np.nan);ix=Yh-1850;ok=(ix>=0)&(ix<165);hh[ix[ok]]=Ah[ok]
    for s in SSP:
      if s not in fs:continue
      h2,Ys,As=read(fs[s]);assert h2==regions
      ss=np.full((86,len(h)),np.nan);ix=Ys-2015;ok=(ix>=0)&(ix<86);ss[ix[ok]]=As[ok]
      full=np.vstack([hh,ss]);b=np.nanmean(full[145:165],0)   # 1995-2014
      an=full-b if v=='tas' else (full/b-1)*100
      ens[s].append(an);used[s].append(name)
    b=np.nanmean(hh[145:165],0);hist.append(hh-b if v=='tas' else (hh/b-1)*100);base_abs.append(b)
  res[v]=dict(ens={s:np.array(ens[s]) for s in SSP},hist=np.array(hist),base=np.array(base_abs),models=used,nhist=len(hist))
R=len(regions);pct=lambda a,q:np.nanpercentile(a,q,axis=0)
# annual percentiles: historical block (1850-2014, all historical models) then each SSP (2015-2100)
blocks=[];scale={'tas':100,'pr':10}
for v in ['tas','pr']:
  H=pct(res[v]['hist'],[10,50,90]);blocks.append(H)                                  # 3 x 165 x R
  for s in SSP:blocks.append(pct(res[v]['ens'][s][:,165:],[10,50,90]))               # 3 x 86 x R
arr=np.concatenate([np.round(b*(scale['tas'] if i<5 else scale['pr'])).ravel() for i,b in enumerate(blocks)])   # block-major: each block percentile x year x region
arr=np.where(np.isnan(arr),-32768,np.clip(arr,-32767,32767)).astype('<i2');arr.tofile(f'{OUT}/regional.i16')
periods=[[2021,2040],[2041,2060],[2081,2100]];table={}
for v in ['tas','pr']:
  table[v]={}
  for s in SSP:
    E=res[v]['ens'][s];table[v][s]=[]
    for a,b in periods:
      m=np.nanmean(E[:,a-1850:b-1850+1],1)   # models x R
      table[v][s].append({'q':np.round(pct(m,[5,17,50,83,95]),2).tolist(),'agree':np.round((np.sign(m)==np.sign(np.nanmedian(m,0))).mean(0)*100).tolist()})
def obs(f,v):
  h,Y,A=read(f);A=A[:,[h.index(r) for r in regions]];k=(Y>=1995)&(Y<=2014);b=np.nanmean(A[k],0)
  an=A-b if v=='tas' else (A/b-1)*100;return Y,b,an
Yo,bt,at=obs('obs/W5E5_tas.csv','tas');_,bp,ap=obs('obs/W5E5_pr.csv','pr')
G=json.load(open('regions.geojson',encoding='utf-8'));meta={f['properties']['Acronym']:f['properties'] for f in G['features']};meta['world']={'Name':'World','Type':'Land-Ocean','Continent':'WORLD'}
out={'source':'IPCC WGI AR6 Atlas repository, regionally aggregated CMIP6 (Iturbide et al. 2022, Scientific Data 9:629, doi:10.1038/s41597-022-01739-y); CC BY 4.0 under the CMIP6 terms of use; observations W5E5 v1.0 (Lange 2019, CC BY 4.0)',
 'baseline':'1995-2014 (per model, then ensemble)','units':{'tas':'degC anomaly','pr':'% of 1995-2014'},'scale':scale,
 'layout':'int16 LE, -32768 = none; for v in [tas, pr]: [historical 1850-2014 (165 yr)] + [ssp126, ssp245, ssp370, ssp585 2015-2100 (86 yr each)]; each block: percentile (10, 50, 90) x year x region',
 'years':{'historical':[1850,2014],'ssp':[2015,2100]},'ssps':SSP,'regions':[{'id':r,'name':meta[r]['Name'],'type':meta[r]['Type'],'continent':meta[r]['Continent']} for r in regions],
 'models':{v:{'historical':res[v]['nhist'],**{s:len(res[v]['models'][s]) for s in SSP}} for v in ['tas','pr']},'model_names':{v:res[v]['models'] for v in ['tas','pr']},
 'periods':periods,'period_percentiles':[5,17,50,83,95],'table':table,
 'baseline_abs':{'tas':{'model_median':np.round(np.nanmedian(res['tas']['base'],0),2).tolist(),'w5e5':np.round(bt,2).tolist()},'pr':{'model_median':np.round(np.nanmedian(res['pr']['base'],0),3).tolist(),'w5e5':np.round(bp,3).tolist()}},
 'obs':{'years':[int(Yo[0]),int(Yo[-1])],'tas':np.round(at,2).tolist(),'pr':np.round(ap,1).tolist()}}
json.dump(out,open(f'{OUT}/regional.json','w',encoding='utf-8'),separators=(',',':'),allow_nan=False)
# simplified region polygons (Douglas-Peucker-free: drop points closer than 0.5 deg)
def thin(ring):
  o=[ring[0]]
  for p in ring[1:]:
    if abs(p[0]-o[-1][0])+abs(p[1]-o[-1][1])>=0.5:o.append(p)
  if o[-1]!=ring[-1]:o.append(ring[-1])
  return [[round(x,2),round(y,2)] for x,y in o]
polys={}
for f in G['features']:
  g=f['geometry'];rs=[g['coordinates']] if g['type']=='Polygon' else g['coordinates']
  polys[f['properties']['Acronym']]=[thin(p[0]) for p in rs]
json.dump({'source':'IPCC-WGI reference regions v4 (Iturbide et al. 2020, ESSD 12:2959; CC BY 4.0)','polygons':polys},open(f'{OUT}/regions.json','w',encoding='utf-8'),separators=(',',':'))
i=regions.index;t=table['tas']
print('regions',R,'models',out['models'])
for r in ['NEU','MED','SAH','ARO','EAS']:print(r,'ssp245 2081-2100',t['ssp245'][2]['q'][i(r)] if False else [round(t['ssp245'][2]['q'][k][i(r)],2) for k in range(5)],'ssp585',[round(t['ssp585'][2]['q'][k][i(r)],2) for k in range(5)],'pr585 %',[round(table['pr']['ssp585'][2]['q'][k][i(r)],1) for k in range(5)],'bias',round(out['baseline_abs']['tas']['model_median'][i(r)]-bt[i(r)],2))
bad=[(v,s,regions[j]) for v in ['tas','pr'] for s in SSP for j in range(R) if np.isnan(table[v][s][2]['q'][2][j])]
print('nan period cells',bad[:10]);print('world ssp245/585 2081-2100',[round(table['tas'][s][2]['q'][k][i('world')],2) for s in ['ssp245','ssp585'] for k in (0,2,4)],'obs nan regions',[regions[j] for j in range(R) if np.isnan(at[:,j]).all()])
print(os.path.getsize(f'{OUT}/regional.i16'),os.path.getsize(f'{OUT}/regional.json'),os.path.getsize(f'{OUT}/regions.json'))
