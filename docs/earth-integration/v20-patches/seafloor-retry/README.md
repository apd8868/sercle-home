# Seafloor retry (V20 patch)

- **File:** earth-runtime/assets/js/pages/earth-platform-cesium.js (V20), function `syncSeafloor`. 3 lines added, 2 changed. Patched file SHA-256 `5e225f36ac78cab4fa59be724382bdd2dba0856eae04a578624b6ddc34d3d17c`.
- **Page / toolbar:** /earth-runtime/, Seafloor layer.
- **Change:** `retry(p)` = `EarthSurface.reliable(C,p)` when defined, else `p`. Wraps the NASA Blue Marble bathymetry UrlTemplateImageryProvider and the GEBCO 2026 WebMapServiceImageryProvider. Backoff 2 s, 8 s, 30 s, 1, 2, 4 min; at most 4 retries in flight per source; no retry for HTTP 4xx or cancelled tiles.
- **Needs:** V21 earth-surface.js (commits 04c0b20 + e6f49e8 define and export `EarthSurface.reliable`). With V20's earth-surface.js nothing changes.
- **Why:** 24 h production run run-v3-a: GEBCO failed on 71 of 406 requests (17.5 %).
- **Verified (simulated, headless Chromium, live V20 with files routed in):** GEBCO blocked 30 s over the Mid-Atlantic Ridge: failed tiles recovered 0 of 37 without the patch, 24 of 24 with it; page errors 0.
- **VM:** earth-008-seafloor-retry-0001, 14/14 checks, HOST-VERIFY verified, submission match.
