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

## Rausu-dake 2.3 km pick offset (reproduced 2026-12-29 10:16-10:23; local simulation, headless Chromium, RTX host GPU)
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

## The -23.5 m sample (Arakawa-dake Mae-dake, GSI row 616, spot height 3,068 m) (2026-12-29 10:25)
`ring-check.mjs` / `ring-check.json`: GSI elevation API (1 m lidar DEM) on a 7x7 grid, about 20 m spacing, around the
list point. The point lies on the edge of a steep west-facing scarp (Arakawa-dake's large collapse face): the DEM falls
from 3,044.5 m at the point to 2,978-3,010 m 40-60 m west; the ridge 40-60 m east-south-east reaches 3,063.3 m.
So the -23.5 m is the list coordinate on a slope of about 1 m/m, not a wrong height: the nearby ridge is 4.7 m below
the spot height (a map spot height in whole metres vs a later lidar DEM). Height and coordinate are kept as published
(no coordinate is moved to improve agreement); the panel shows the survey value beside the DEM value.

## Fix 3 (2026-12-29, model review earth-076)
The VM review (worker claude, reviewer codex, 41 checks, 10 defect checks) found real romanisation faults; all reproduced
locally and fixed in `build_gsi_summits.py`; summits.json rebuilt from the 12 curated entries (old builder chain reproduces
the previous file exactly; the new chain changes 16 distinct names, no height or coordinate):
- sokuon before a suffix was dropped: 月山 Ga-san -> Gassan, 別山 Be-san -> Bessan (stem ending in っ is not split);
- long vowels: Oōsu -> Ōusu (大有珠), Ooe-yama -> Ōe-yama, Ooasahi -> Ōasahi, Sanpouiwa -> Sanpōiwa, Juunishin -> Jūnishin,
  Ooamami, Ooetaka; u before syllabic n still starts a new syllable (白雲岳 Hakuun), ooo = o + ō (鈴ノ大谷山 Suzunoōtani);
- name and reading split differently (蔵王山 rows 212-215): Zaōzan (Zaōsan) – Kumanodake -> Zaō-zan (Zaō-san) – Kumano-dake;
- 4 names showed '?': the GSI CSV is Shift_JIS and cannot hold 萊 U+840A, 屛 U+5C5B, 朳 U+6733 (the encodable variants 莱
  and 屏 would have survived). Restored to 薬萊山, 蔵王山＜屛風岳＞, 朳差岳, 屛風山; identity checked on Wikidata at the same
  point (薬莱山 Q24865304 0 km, 屏風岳 Q11465722 0.01 km, 朳差岳 Q11261089 0.01 km; 屛風山 row 701 not on Wikidata, same
  lost character and reading びょうぶ). The authority text of these rows says the kanji was restored;
- curated Mount Fuji entry now cites row 396 (measured point) like the other curated GSI entries.
Panel (apply_review076.py, branch + V20 + V23 copies): heights keep their published decimals (Ben Nevis 1,344.527 m, was
1,344.53); the survey notes say the grid "usually" reads lower / shallower (GSI DEM +5.5 m at Kiyosumi, GMRT 8,387 m at
Brownson Deep vs 8,378 m). Headless local simulation (production page, routed): Ben Nevis 1,344.527 m, 月山 (Gassan), Challenger
Deep row, notes with "usually" (qaudit-review076.txt in ../deeps).
