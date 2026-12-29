# Surveyed summit heights: swisstopo swissNAMES3D 2026 (2026-12-29)

Panorae page: /earth-runtime/ location query panel, "Surveyed summit height" row (within 1.5 km); left toolbar unchanged.

Source: swisstopo swissNAMES3D 2026 (https://data.geo.admin.ch/ch.swisstopo.swissnames3d/swissnames3d_2026/
swissnames3d_2026_2056.csv.zip, published 2026-04-29, read 2026-12-29), swisstopo OGD terms (free use, source
"swisstopo"). Points with OBJEKTART "Alpiner Gipfel" (231) and "Hauptgipfel" (2,978); "Gipfel" and hills are not added.
- Height: HOEHE in metres above the Swiss levelling network LN02 (HOEHE = Z for all 10,174 summit/hill points).
  LN02 is a national levelling datum, not EGM96; the panel's DEM row stays separate.
- Position: LV95 (EPSG:2056) converted with swisstopo's approximate formulas (about 1 m).
- Name: every official name (border peaks such as "Piz Cotschen / Rötlspitz" have two), then other-language names of the same name group ("Matterhorn / Mont Cervin / Monte
  Cervino"). Groups are keyed by name group and position (one group can hold peaks at several positions).
- 2,977 added (none within 100 m of an entry from another source); summits.json now 4,040 entries.
Independent checks (`swiss-check.mjs`, `swiss-check.json`, 30 random summits):
- height vs swisstopo height service (swissALTI3D-based): DEM minus listed height median -0.2 m, -6.7 to +1.3 m;
- conversion vs swisstopo REFRAME: median 0.59 m, max 1.53 m.
(The check first matched a same-name summit "Mittaghorn" 110 km away: fixed in the check, not the data.)
Source values are kept as published: Dufourspitze is 4,633 m in swissNAMES3D (often quoted 4,634 m elsewhere).
Gaps: summits outside Switzerland except Japan and the 5 curated ones; Swiss "Gipfel" and hills not included.
Fix (same day, found by regression earth-074): the first build kept only the first official name of a group, so the
second official name of border peaks (Rötlspitz beside Piz Cotschen) was missing; names, not positions or heights.
Fix 2 (same day, also found by earth-074): the 100 m duplicate rule was applied among the Swiss entries too and dropped
3 distinct peaks (Dunantspitze 4,631 m, 55 m from Grenzgipfel; Schwarz Horn; Gulderturm). It now applies only against
entries from other sources.
