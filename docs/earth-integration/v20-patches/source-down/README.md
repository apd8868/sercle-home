# Source-down hints in the location query panel (GLOBAL-002 item 3)

Panorae page: /earth-runtime/ location query panel (click on the globe); left toolbar unchanged.

Found with a headless outage probe (local simulation: production page, current JS routed, one data host aborted
at a time; `qaudit.mjs` options QBLOCK / QHOSTS):
- Terrain Tiles (s3.amazonaws.com) down: "Quick reading (terrain tiles)" and "Height above WGS84 ellipsoid"
  disappeared without a word (`block-s3-en.txt`). The tile lookup tries every zoom down to 0 and returns null when all
  fail; the tiles cover the globe, so null is a failure, not "does not apply".
- NASA GIBS down: a "Sea surface temperature: Not available" row appeared at Oslo, a land point (`block-gibs-en.txt`).
- Three "unavailable" rows (elevation reference, GFS, IMERG) did not say which source was missing.

Fix (`apply_sourcedown.py`, earth-query.js only, 6 lines):
- a failed terrain lookup gives two "unavailable · Terrain Tiles / EGM96" rows;
- every unavailable row names its source;
- waves and sea surface temperature do not say unavailable at a point known to be land: the terrain-tile result decides
  when it answered, the elevation reference (above sea level, not inland water) only otherwise. The VM regression caught
  a first version that let the coarser reference overrule tiles saying "ocean" at a coastal point.

Evidence: VM regression earth-084-source-down-0001 144/144 (the previous file fails 5); headless en/zh with GIBS and
S3 both blocked (`final-*.txt`): Oslo and a North Sea point show each missing source by name, Oslo no sea row, North Sea
"sea surface temperature unavailable", 0 page errors. Normal run unchanged apart from newer observations (`base-en.txt`).
Not tested: relay (panorae.sercle.com path) outages, real device.

## Relay outages (2026-12-30)
Headless probe blocking the site's own relays one at a time (`relay-20261230/`; note: under Git Bash a pattern given in
an environment variable must not start with "/", which it rewrites into a Windows path):
- /api/earth-metar blocked: "Airport observation: unavailable · NOAA AWC METAR" at all three points: already correct.
- /api/earth-currents blocked: the "Surface current" row at the North Sea point vanished. Fixed by
  `apply_currents_down.py`: EarthCurrents.failed() (relay failed and no field) and an "unavailable · NOAA AOML" row unless
  the point is known land (`cur-down-en.txt`: North Sea shows it, Oslo not). VM regression earth-086-currents-down-0001
  149/149 (the previous files fail 3).
- /api/earth-upper-wind and /api/earth-sealevel were not requested at these points; lightning over Europe comes from
  EUMETSAT MTG LI, not the relay: not exercised.
