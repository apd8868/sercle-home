# Status-line translation, part 2 (V21 candidate)

**Found by:** status audit on production V20 in zh-CN with every left-toolbar layer on (simulated, headless Chromium on
RTX 5090, 2026-12-27 06:53 UTC; integration-v20/status-audit/audit-zh-before.json).

**Still English before this change:** tide gauges (whole line), weather map (temperature / pressure / humidity, whole line),
NASA EONET floods/fires/landslides (`.land-status` was also not watched), parts of the storms/volcanoes line and the
IMERG "N h ago" suffix.

**Change (earth-locale.js only):** `.land-status` watched; matchers for the tide-gauge line (with or without UHSLC), the
weather-map line (three fields), IMERG age, and V20's event-feed lines (`name · count · HH:MM:SS UTC[ · last available]` or
`name · unavailable`; EONET names translated, the USGS name kept). 13 keys in 7 languages (stTides stTidesU stTidesUOff stWxMap stWxT stWxP stWxH stImerg stAgo stFeed stFeedOff stEonetStorms stEonetLand). Counts, dates and times kept.

**Patch:** `status-i18n-2-v20.patch` applies after `../lightning-li/` and `../cloud-status-i18n/`.

**Verified (simulated, same audit after the change, 2026-12-27 07:24 UTC):** all 14 status lines shown read in Chinese,
0 page errors (integration-v20/status-audit/audit-zh.json).

**Panorae:** all Earth pages, Earth status panel; no toolbar change.
