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
- Part 1: started 2027-01-01 15:02 PT (gate 6 GB). Stopped cleanly at minute 52 (15:55 PT) at the request of the AE-V1
  VM session, to free memory for an Owner-approved 33 GB run at 22:30 PT (the Owner's standing rule lets the VM pause
  Earth work). 52 minutes: 52–60 fps, 0 page errors, WebGL context live, first partial outage (GIBS/PacIOOS failing,
  minutes 30–39) passed with no errors; at minute 40 five EOX tile connection resets (the host network issue in
  p6-buttons), imagery retried. Memory at minute 45: about 2.0 GB working set, 2.4 GB private. File: 24h-part1-stopped-for-VM.jsonl.
- Part 2: a fresh 24 h run restarts on the VM's go-ahead (about 23:00 PT) with a 5 GB request (SOAK_GATE_GB=5, the
  previous 24 h peak). Results are added when it ends.
