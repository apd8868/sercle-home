# P6.4 stability soak (EARTH-PRO-001) — real GPU (RTX 5090, ANGLE Direct3D 11), headless Chromium
Harness: soak-pro001.mjs (derived from the 24 h soak-v2 used for V24). Build: commit 52a2bbd, frozen 2027-01-01 14:09 PT
(includes every P6 fix). Queued through the host resource gate (1 worker, 6 GB, 2 GB VRAM). Hardware rendering,
headless; software-rendering results are reported separately in the other P6 evidence.

## Trials before the 24 h run
- Trial 1 (10 min): 9 minutes at 60 fps, then the harness stopped: `EarthView.street` missing, i.e. the page was on the
  basic-globe fallback. Its context probe read `null` from minute 1: the Cesium canvas never existed.
- Cause (harness, not product): panorae-candidate holds only the 195 files that differ from production; Cesium workers
  and assets, textures, the geoid and brand images are production's. The test route used everywhere else passes a
  missing file through to panorae.sercle.com; the soak's own server answered 404 (local.mjs lists 18 missing paths),
  so the engine could not start and Panorae correctly showed "Basic globe · 3D engine unavailable".
  gpu.mjs confirms that with the same GPU flags and the production files available, Cesium starts and stays native.
- Fix: the soak server proxies a file the candidate lacks from panorae.sercle.com (memory only, nothing saved); each
  view step records the engine state and continues instead of aborting.
- Trial 3 (22 min): 58–60 fps, WebGL context live and never lost, 0 page errors, both view steps (min 10 globe,
  min 20 Atlantic) on the native Cesium engine, JS heap 92–157 MB with no upward trend, 57 files / 5 MB proxied.

## Deployment note
The candidate cannot run on its own: it must be laid over the complete production tree, or the 3D engine cannot start.
Nothing has been deployed.

## 24 h run
Started 2027-01-01 ~15:05 PT; results are added when it ends.
