# Earth patches against Panorae V20 (for Panorae integration review)

Two independent patches to the V20 file `earth-runtime/assets/js/pages/earth-platform-cesium.js` as served by https://panorae.sercle.com (Panorae V20, source commit 751d48a; file SHA-256 `5932947d8f24e8adc47ca603c21369a9a9322eecac88c894e4235b70ac3dbf3d`). They are delivered as patches because this Earth branch carries the older 1e4a745 version of that file, and the V20 version depends on V20-only files (earth-horizon.js, earth-wind-display.js and others). Nothing in this folder is loaded by any page; no Panorae page, toolbar or runtime file is changed by this commit.

| Patch | Panorae page / toolbar | What it changes | Needs |
|---|---|---|---|
| seafloor-retry/ | /earth-runtime/, Seafloor layer (Earth tools) | Seafloor NASA bathymetry and GEBCO providers retried after network failures via EarthSurface.reliable | V21 earth-surface.js (04c0b20 + e6f49e8); without it the patch is a no-op |
| msaa-adaptive/ | /earth-runtime/, all views; no toolbar control | MSAA 4 -> 1 sample on software WebGL (no usable GPU); hardware unchanged | nothing |

Both apply cleanly to the V20 file, alone or together (they touch different lines). Each folder has the patch, a README with verification, and the regression test that ran on the AE-V1 VM.

To run a test: put the V20 file as `src/v20-earth-platform-cesium.js`, the patched result as `src/earth-platform-cesium.js` and the patch under its folder's file name in `src/`, next to `test/`, then `node test/regression.test.cjs`.
