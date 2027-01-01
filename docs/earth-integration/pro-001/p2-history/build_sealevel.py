# Franziskakis, Vérard, Castelltort & Giuliani 2025 (ISPRS Archives XLVIII-4-W13-2025, 111-118), PANALESIS sea-level
# summaries, Zenodo 15396265, CC BY 4.0. dSL = eustasy-adjusted sea-level height (Airy isostasy), metres.
import sys,json,csv
def rd(f):
  r=list(csv.reader(open(f,encoding='utf-8')));h=[x.strip() for x in r[0]];i=h.index('age');d=h.index('dSL')
  return [[int(float(x[i])),round(float(x[d]),1)] for x in r[1:] if x]
v0=rd('panalesis/Sea_level_v0_000-545.txt');v1=rd('panalesis/Sea_level_v1_330-550.txt')
json.dump({'source':'Franziskakis, Verard, Castelltort & Giuliani 2025, ISPRS Archives XLVIII-4-W13-2025, 111-118, doi:10.5194/isprs-archives-XLVIII-4-W13-2025-111-2025; PANALESIS model via TopoChronia; Zenodo 15396265, CC BY 4.0','field':'dSL, eustasy-adjusted sea level (m), Airy isostasy','note':'Model-derived from synthetic palaeotopography, not a proxy record; the 0 Ma value is the model residual (about -12 m), not the observed present level','v0':v0,'v1':v1},open(sys.argv[1]+'/paleosealevel.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print(len(v0),len(v1),v0[:3],max(v0,key=lambda x:x[1]),min(v0,key=lambda x:x[1]),v1[:2])
