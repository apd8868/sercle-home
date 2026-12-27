# Wind status translation (V21 candidate)

**Found by:** model review earth-023 on AE-V1 (2026-12-27; 3 bugs reproduced) and the V20 check below. Lines that stayed
English in every language:
- upper-air lines "NOAA GFS model · <level> · valid … UTC" (850-200 hPa);
- "Upper-air wind unavailable · showing <level>" (only the bare "Upper-air wind unavailable" was matched);
- V20's level-switch loading line "NOAA GFS · <level> …";
- branch only: "NOAA GFS model · valid … UTC · last available".

**Change:** earth-locale.js: matchers for those lines (English returned exactly as emitted; unknown levels pass through),
7 keys in 7 languages (stLv10 stWindUp stAnalysis stFcRun stWindLast stUpperShow stWindLoad), level names reuse the
existing windLevel* keys; es/fr "1013,25 hPa" -> "1013.25 hPa" like every other number. earth-wind.js: the upper-air
line carries the relay's model run when present (" (analysis)" if run = valid time, else " (forecast, run … UTC)").
On V20 today neither the relay nor earth-wind-core.js parseRelay passes a run, so V20 shows no label (never a wrong one);
the label appears with the branch relay/parser (b6ef4b0, wind-run-label).

**Patch:** `wind-status-i18n-v20.patch` (earth-locale.js + earth-wind.js) applies after `../wind-forecast-label/`.

**Verified (simulated, headless Chromium on RTX 5090, production V20 with both patched files routed in, zh-CN, wind
level switched to 850 then 250 hPa, 2026-12-27 17:2x UTC):** "NOAA GFS 模式 · 高空风 850 百帕 · 约 1.5 公里 · 有效时间
2026-12-27 18:00 UTC" and the 250 hPa line, 0 page errors (integration-v20/wind-status-i18n/audit-after-2.json). A first
run showed "高空风数据不可用" at 850 hPa once (relay answered 200 in 0.4 s right after; second run clean): recorded, not hidden.
Loading line checked in Node (V20 and branch locale): "NOAA GFS · 850 百帕 · 约 1.5 公里 · 加载中…".

**Panorae:** Earth wind layer status and height selector (left toolbar wind); no toolbar change.
Branch commits d2d7c0c, 4e4c2ac and the stWindLoad commit.
