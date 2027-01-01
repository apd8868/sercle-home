# P1.1 Backside label occlusion (EARTH-PRO-001 phase 1)

Page: Panorae earth-runtime, left toolbar "地理标注 / Geographic labels" and natural-feature / undersea names.

Cause: place labels (earth-platform-cesium), natural labels and undersea labels (earth-natural) were
depth-tested only. With the translucent globe used by the seafloor layer, and at the limb, labels whose anchor
is behind the globe were still drawn (visible fragments such as 巴 / 洋 hanging over space).

Fix: `EarthHorizon(viewer).label(entity)` registers a label with the existing WGS84 scaled-space horizon test
(the same test already used for event pins and station points). The horizon drives `label.show` only; the
layer keeps `entity.show`, so the toolbar toggle is unchanged. A small limb margin (4 % of the horizon band)
hides names whose anchor sits at the edge.

Evidence (headless Chromium, simulation, not a real device; 2026-12-31 PT), 8 views: full Earth, antimeridian,
both poles, tilted 35°, near-ground 20° over the Alps, limb, heading 120°.

| run | labels drawn with anchor behind the limb | labels drawn in front |
|---|---:|---:|
| production V24 | 53 | 76 |
| candidate | 0 | 76 |
| production V24, seafloor on | 53 | 76 |
| candidate, seafloor on | 0 | 76 |

`limb-before-after.jpg`: production (left) vs candidate (right), seafloor on. 0 page errors in all runs.
Re-run: `node probe.mjs <out> [candidate pages folder]`, env `LAYERS=labels,seafloor`.
