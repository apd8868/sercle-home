# P6.2 cross-engine and emulated devices (EARTH-PRO-001), 2027-01-01 ~14:15 PT
**All results here are headless emulation on a Windows host (software WebGL), not real devices.**
WebKit is the engine behind Safari, not Safari itself; the "iPhone/iPad/Android" rows are Playwright device profiles
(viewport, pixel ratio, touch, user agent), not hardware. Real devices are P6.5 (blocked: none available here).

| Engine | Profile | Globe + WebGL | Globe fits screen | No sideways scroll | Tap/click toggle | Tab focus visible | Rotated, no overflow | Fullscreen |
|---|---|---|---|---|---|---|---|---|
| Chromium | Desktop 1600×900 | yes | yes (1045 px) | yes | click ok | yes | yes | entered and exited |
| Firefox | Desktop 1600×900 | yes | yes | yes | click ok | yes | yes | entered and exited |
| WebKit | Desktop 1600×900 | yes | yes | yes | click ok | yes | yes | entered and exited |
| WebKit | iPhone 15 (393×659, 3×) | yes | yes (393 px) | yes | tap ok | yes | yes | refused -> "全屏不可用" message shown |
| WebKit | iPad Pro 11 (834×1194, 2×) | yes | yes | yes | tap ok | yes | yes | refused -> message shown |
| Chromium | Pixel 7 (412×839, 2.625×) | yes | yes | yes | tap ok | yes | yes | entered and exited |
| Chromium | Galaxy Tab S4 (712×1138, 2.25×) | yes | yes | yes | tap ok | yes | yes | entered and exited |
| Firefox | Desktop 1280×720 | yes | yes | yes | click ok | yes | yes | entered and exited |

8/8 pass, 0 page errors; no control smaller than the minimum touch target. Fullscreen is refused by emulated WebKit
on phone/tablet; real iPhone Safari also has no element fullscreen, and Panorae shows "全屏不可用 · 当前浏览器不允许此操作"
instead of failing silently (screenshot webkit-iPhone_15.jpg). Geolocation: the API is present; permission is not
granted in the harness, so real GPS cannot be tested here (P6.5).
Note: the globe's drawing buffer is capped at 960 px (an existing performance setting), so high-density screens render
below their native sharpness (iPhone 15: 590 px buffer for 393 CSS px at 3×). Recorded, not changed.
The first run failed 8/8 on a test fault (a checkbox handle went stale when the layer list re-rendered); fixed.
