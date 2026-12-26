# Adaptive anti-aliasing (V20 patch)

- **File:** earth-runtime/assets/js/pages/earth-platform-cesium.js (V20). Adds `SOFTWARE_GL` and `adaptAntialiasing(viewer)` (11 lines) and one call right after `configureBaseEarthScene(C,viewer)`. Nothing removed. Patched file SHA-256 `5e3f12e78f6a418ec1967e4069302e450eb101616ba4e64e57d299fe31fceabd`.
- **Page / toolbar:** /earth-runtime/, all views; automatic, no toolbar control.
- **Change:** if the WebGL renderer string matches SwiftShader, Microsoft Basic Render Driver, llvmpipe or softpipe (software rendering, no usable GPU), `scene.msaaSamples = 1`. Hardware GPUs keep Cesium's default (4). Imagery, terrain, data and positions unchanged. Any error leaves the default.
- **Verified (simulated, whole-globe view, live V20 with the file routed in):** RTX 5090 4 samples / 60 fps unchanged; Microsoft WARP 18 -> 35.8 fps; SwiftShader 15.8 -> 29.4 fps; page errors 0; screenshots differ only at edges (mean pixel difference ≤ 0.57/255). No real phone or other physical GPU tested.
- **Not included:** a frame-time trigger for slow hardware GPUs (with requestRenderMode, frame intervals are not frame cost).
- **VM:** earth-009-msaa-adaptive-0001, 19/19 checks, HOST-VERIFY verified, submission match.
