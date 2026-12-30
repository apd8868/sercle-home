# Norwegian summit heights from Kartverket trig points (2026-12-30)

Panorae page: /earth-runtime/ location query panel, existing "Surveyed height" row (qSurveyed, within 1.5 km of a summit),
beside the DEM grid value, never instead of it; left toolbar unchanged. Data only: assets/data/earth/summits.json.

Source: Kartverket "Fastmerker - Trekantpunkter" (Geonorge uuid dc37b5b6-fa60-11e6-bc64-92361f002671; open data, no
conditions apply; credit Kartverket), national FGDB Basisdata_0000_Norge_5973_Fasttrekant_FGDB (EPSG 5973 = ETRS89 UTM 33 +
NN2000), read 2026-12-30, 41,560 trig points. Kartverket's own description: trig points were fixed by older angle and
distance surveys and are less accurate than GNSS network points.

- Height = hoydenormalnn2000 (metres above NN2000, 3 decimals as published). It is the height of the survey bolt, or of the
  foot of the cairn where the data says so (stated in the row).
- Stated accuracy = noyaktighethoydenn2000 in cm: the SOSI schema documents the NN1954 field in cm and the NN2000 field equals
  it + 10 cm in every large class (50->60, 150->160, 30->40, 500->510). Height method from code list målemetodehøydekode 4.5
  (13 theodolite and tape, 15 levelling, 93 static GNSS).
- Selection (`build_norway_trig.py`, strict): the surveyors' description has a sentence that is exactly "(PÅ) HØYESTE
  TOPP/PUNKT."; descriptions with "omtrent", "av nordligste topp", "ca 20 m", "****" warnings, towers, lights or "does not
  match the position" are left out; cairn-top, lamp and pipe heights are left out. 5,867 of 41,560 kept; 4,040 earlier
  entries unchanged.
- Not used: N50 Kartdata height points (all method "unknown", stated accuracy 10 m, whole metres: map copies).
- Cross-checks: Wikidata Norwegian mountains with elevation (1,948): 240 matched within 150 m, median difference 0, 5th/95th
  percentile -0.8/+1.2 m, 232 within 2 m (`wd-check.json`); the 4 over 10 m are Wikidata errors or another feature, confirmed
  with Kartverket DTM1 (ws.geonorge.no/hoydedata): Surtningssui 2,367.814 / DTM 2,367.34, Midtstølhydna 1,771.242 / 1,770.8,
  Skotjernet 595.559 / 595.46.
- Galdhøpiggen and Glittertind have no trig point, so they show no surveyed row. Snøhetta is left out by the strict rule (its
  description only gives the access).
- VM regression earth-081-norway-trig-0001: 136/136 (every entry equals its raw row, positions checked with an own Krüger-series
  UTM 33 inverse within 2e-6 deg).
- Headless (local simulation, production page, routed files, 04:2x PT): en/zh Surtningssui "2,367.814 m" with "stated ±1.6 m;
  theodolite and tape; bolt height", Store Memurutind "2,364.249 m" with "height at the foot of the cairn", pick error 0,
  0 page errors (qaudit-en.txt, qaudit-zh.txt). The authority text stays English in every language, as for the Swiss and GSI rows.
