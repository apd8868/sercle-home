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
