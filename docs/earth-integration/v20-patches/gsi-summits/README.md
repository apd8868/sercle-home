# Surveyed summit heights: GSI list of Japanese mountains (2026-12-29)

Panorae page: /earth-runtime/ location query panel, "Surveyed summit height" row (within 1.5 km of a summit, beside the
DEM grid value); left toolbar unchanged.

`build_gsi_summits.py` adds every row of the Geospatial Information Authority of Japan list
(https://www.gsi.go.jp/KOKUJYOHO/MOUNTAIN/1003zan20260331.csv, read 2026-12-29, Shift_JIS, 1,059 rows; GSI content
terms, attribution "Geospatial Information Authority of Japan") to assets/data/earth/summits.json:
- height = the GSI value (metres; triangulation point 729, spot height 304, measured point 26), authority text names
  the list, row number and point kind;
- name = GSI name + Hepburn romanisation of the GSI reading ("羅臼岳 (Rausu-dake)"), bracketed alternative and summit
  names kept ("大雪山（ヌタプカウシペ）＜白雲岳＞ (Taisetsu-zan (Nutapukaushipe) – Hakuun-dake)");
- 8 rows within 100 m of an existing entry (Fuji and the 7 summits added on 2026-12-22/23) are skipped, and their
  heights equal the existing values; 1,051 added, 1,063 summits in total (188 KB).
Independent check (`dem-check.mjs`, `dem-check.json`): 30 random rows vs the GSI elevation API (DEM 5 m/10 m), DEM
minus survey median -0.4 m, range -23.5 to +5.5 m.
Headless (local simulation, production page with routed branch files): Rausu-dake row 1,660 m, GSI row 5, en and ja,
0 page errors. These heights are survey values, never used to change DEM values.

## Rausu-dake 2.3 km pick offset (reproduced 2026-12-29 10:20-10:30; local simulation, headless Chromium, RTX host GPU)
`pickprobe.mjs` (results `pickprobe-heights.json`, `pickprobe-boundary.json`): production page, branch data routed.
- Canvas and query host share one rect (0,0,1045,608), devicePixelRatio 1, drawing buffer = CSS size: no offset in
  the product mapping from click to canvas.
- At the 2,500 km test view 1 px = 2.77 km. The target lies at y = 303.14 px; the test tool (qaudit) queried at the host
  centre y = 304, 0.86 px away = 2.37 km. At 200 km the same centre pick is 0.02 km off, at 20 km 0 km.
- A real mouse click at the target's own window position picks the target exactly (0 km) at all three heights.
- 1.5 km boundary, real clicks 1.40/1.49/1.51/1.60 km north of the summit (20 km view): picked distances 1.400/1.490/
  1.510/1.600 km (error 0-0.001 km); surveyed row shown at 1.40 and 1.49, absent at 1.51 and 1.60.
Cause: test tool (fixed centre point at a coarse view), not the product pick. Fix in qaudit.mjs: query at the target's
window position and record pickErrKm/kmPerPx, failing when the error exceeds 1 px; no radius change, no offset.
After the fix, same view and original target: picked 44.07592 N, error 0 km, Rausu-dake 1,660 m row shown.
Note (product, not changed): at a 2,500 km view a user's click has about +/-1.4 km uncertainty, comparable to the
1.5 km summit radius; a pick-resolution hint in the panel is a possible follow-up.
