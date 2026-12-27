# Status-line translation, part 3 (V21 candidate)

**Found by:** checking which `*-status` elements V20's earth-locale.js watches (2026-12-27 14:00 UTC). Three status lines
were never translated, and the part-2 audit had not turned their layers on (it used the name `sst`; V20's layer is `ocean`):
- `.sky-status` (day/night layer, earth-sky.js `text()`): "Sun overhead … · moon … % lit, waxing/waning · HH:MM UTC"
- `.ocean-status` (sea temperature and ice): "Sea temperature and ice: NASA JPL MUR · date (daily analysis) · …" and "Sea temperature unavailable"
- `.depthsource-status` (GEBCO depth sources): the fixed GEBCO_2026 TID colour legend

**Change (earth-locale.js only):** the three elements are watched; matchers for the three lines. 10 keys in 7 languages
(stSky stWaxing stWaning stLatN stLatS stLonE stLonW stOcean stOceanOff stDepthSrc). Numbers, dates and times kept;
the sun position's N/S/E/W becomes 北纬/南纬/东经/西经 etc. Source names (NASA JPL MUR, GEBCO_2026 TID) kept.

**Patch:** `status-i18n-3-v20.patch` applies after `../status-i18n-2/`.

**Verified (simulated, headless Chromium on RTX 5090, production V20 with the patched file routed in, zh-CN, every
left-toolbar layer plus day/night, sea temperature and depth sources on, 2026-12-27 13:54 UTC):** all three lines read in
Chinese, 0 page errors (integration-v20/status-i18n-3/audit-after.json). Values cross-checked: the shown sun position
南纬 23.3°，西经 28.4° at 13:54 UTC against the NOAA solar-calculator equations (declination −23.31°, subsolar
longitude −28.23° at 13:54:00; the line drops seconds, so up to 0.25° further west is expected).

**Panorae:** all Earth pages, Earth status panel; no toolbar change.
