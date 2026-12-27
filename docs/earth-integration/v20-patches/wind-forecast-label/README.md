# 10 m wind status: forecast label (V21 candidate)

**Found by:** label audit of every status line on production V20 (2026-12-27): the 10 m wind line was the only model
line with no observed / analysis / forecast label ("NOAA GFS model · 10 m wind · valid … UTC").

**Source check:** the wind comes from PacIOOS ERDDAP `ncep_global`; its metadata (read 2026-12-27 06:55 PT) describes
"GFS … 8-day, 3-hourly forecast". The weather map reads the same dataset and already shows "(forecast)".

**Change:** earth-wind.js appends " (forecast)"; earth-locale.js stWind10 gets the label in 7 languages, and its matcher
accepts the line with or without the label (so an unpatched earth-wind.js still translates).

**Patch:** `wind-forecast-label-v20.patch` (earth-locale.js + earth-wind.js) applies after `../status-i18n-3/`.

**Verified (simulated, headless Chromium on RTX 5090, production V20 with both patched files routed in, zh-CN,
2026-12-27 15:3x UTC):** "NOAA GFS 模式 · 10 m 风 · 有效时间 2026-12-27 15:00 UTC（预报）", same style as the waves and
weather-map lines, 0 page errors (integration-v20/wind-forecast-label/audit-after.json).

**Panorae:** Earth wind layer status (left toolbar wind switch); no toolbar change. Branch commit 0fb480d.
