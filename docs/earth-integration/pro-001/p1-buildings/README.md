# P1.3 3D buildings near view: stalls (EARTH-PRO-001 phase 1) — diagnosed, not fixed

Page: Panorae earth-runtime, left toolbar 三维建筑 (PLATEAU Tokyo 23 wards; OSM volumes elsewhere).
Headless Chromium with ANGLE D3D11 GPU (simulation, not a physical device), 2026-12-31 PT. Each site: descend to
650 m, pitch −22°, slow rotation, 25 s of frames.

| visit (production V24, one session) | worst frame | frames > 250 ms |
|---|---:|---:|
| Tokyo Shinjuku, first PLATEAU visit | 1,077 ms | 2 |
| Tokyo Shibuya | 556 ms | 1 |
| Tokyo Chiyoda | 203 ms | 0 |
| Shinjuku again | 205 ms | 0 |
| Paris (OSM volumes) | 216 ms | 0 |
| New York (OSM volumes) | 78 ms | 0 |

With the 三维建筑 layer off, Shinjuku's worst frame is 248 ms (0 frames > 250 ms).

Cause (CPU profile of the longest busy stretch, `tokyo-shinjuku-busy-profile.txt`): 1,347 of 1,621 ms are inside
`WebGLRenderingContext.getProgramParameter`, called from Cesium's lazy `ShaderProgram` bind. This is the synchronous
link of the textured-model shaders on their first draw. It happens once per session per shader variant. The vendored
Cesium build does not use `KHR_parallel_shader_compile`, so it cannot be moved off the main thread from page code.

Tried and reverted (no measurable effect within run-to-run noise; production's own first-arrival worst frame ranged
113–1,077 ms across runs):
- PLATEAU requests limited to 6 at a time.
- Loading ward tilesets from 25 km instead of 7 km, to compile during the approach.

No request timeouts in any 25 s window. The OSM vector-tile and PLATEAU requests that failed were `ERR_ABORTED`,
which is Cesium cancelling requests while the camera moves.

Status: [B] technical. A real fix needs parallel shader compilation (a Cesium upgrade or an engine patch). That is
evaluated in phase 4 (3D globe). Recorded here so it is not re-investigated.
