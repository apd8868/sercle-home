# Query panel translation: depth-source types and current source (V21 candidate)

**Found by:** query-panel audit on production V20 in zh-CN with all left-toolbar layers on, querying 5 points (open
Pacific, Beijing, Gulf of Mexico, Arctic sea ice, Mariana Trench; simulated, headless Chromium on RTX 5090,
2026-12-27 18:2x UTC; integration-v20/query-audit/production-zh.json). Product and dataset names (DEM Global Mosaic,
IMERG Early Run, ETOPO file names, Terrain Tiles) stay English on purpose. Real English phrases left:
- the GEBCO depth-source type ("multibeam echo-sounder", "gridded soundings, gravity-guided interpolation", "not measured
  (predicted or interpolated)", …) and the source note "GEBCO_2026 TID grid";
- the ocean-current source "NOAA AOML geostrophic (satellite altimetry)".

**Change:** earth-query.js translates the depth-source type by its GEBCO TID code (10, 11, 17, 40, 41, 44; any other code
keeps the English name from earth-depthsource.js), and the no-code fallbacks; "TID grid" -> "TID"; the current source
uses a key. The fallbacks no longer repeat the prefix ("not measured · not measured (…)" -> "not measured · predicted or
interpolated"). earth-locale.js: 9 keys in 7 languages (qTid10 qTid11 qTid17 qTid40 qTid41 qTid44 qTidMeasuredOther
qTidNotMeasured qGeostrophic). earth-depthsource.js is unchanged (its API keeps English names).

**Patch:** `query-i18n-v20.patch` (earth-locale.js + earth-query.js) applies after `../wind-status-i18n/`.

**Verified (simulated, same audit with the patched files routed in, 2026-12-27 18:38 UTC):** real-English phrases per
point production 4/0/4/2/4 -> 0/0/0/0/0, 0 page errors (integration-v20/query-i18n/patched-zh.json), e.g.
"实测 · 多波束测深 (TID 11)", "测深约束（间接） · 网格化测深，重力引导插值 (TID 44)", "非实测 · 推算或插值",
"NOAA AOML 地转流（卫星测高） · 逐日分析 2026-12-26 UTC · 1° 网格".

**Panorae:** Earth location query panel (click on the globe); no toolbar change.
