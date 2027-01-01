# P1.7 WebGL context loss and restore (headless simulation, software GL, 2027-01-01 ~01:00 PT)

Forced with WEBGL_lose_context on the Cesium canvas, twice, at Tokyo (2,000 km).

| Step | Production (V24) | Candidate |
|---|---|---|
| Loss 1 → basic globe | yes | yes |
| Full 3D globe back, same place | no (basic globe for the rest of the session) | yes, after 20 s |
| Loss 2 → back again | no 3D canvas left | yes, after 60 s |

Rule: retries after 20 s, 60 s and 180 s, only while the tab is visible; after three losses within 30 minutes the basic
globe stays. The failed iframe document is removed, so its render loops and caches are released. Memory over long runs was
measured earlier (24 h soak, no heap growth) and is re-checked in phase 6.
Page: all Panorae globe pages; toolbar: globe view.
