# nearby-feature: query panel row "Nearby named feature" (附近地名)

Apply after query-i18n (the base is V20 with the query-i18n patch, as integrated in V21 b3fe1eb). Files: earth-natural.js, earth-query.js, earth-locale.js.

- earth-natural.js: `EarthNatural.nearest(lat, lon, lang)` reads natural-features.json (the same file the Geographic labels layer uses, loaded once). It returns the nearest summit within 10 km, canyon or valley within 40 km, or lake within 25 km of the label point.
  - Undersea features are matched by their mapped outline. The click must be inside an area, or within 50 km of a line, an area edge or a point group.
  - The outlines come from the new data file assets/data/earth/undersea-shapes.json (95 KB, read on the first query, not drawn): the same 727 GEBCO features and geometry as the labels, simplified to 0.05° and rounded to 0.01°. Build script: build-undersea-shapes.js.
  - If the outlines cannot be read, undersea features fall back to 250 km of the label point.
- earth-query.js: one row after the elevation rows. It shows the name in the page language, the type, the distance and the source (IHO-IOC GEBCO for undersea, otherwise Natural Earth). The distance reads "inside the mapped feature" or "N km from the mapped feature" for undersea features, and "N km from its label point" for the others. No row when nothing is in range.
- earth-locale.js: 8 keys in 7 languages (qFeature, qFeatUndersea, qFeatPeak, qFeatCanyon, qFeatLake, qFeatAway, qFeatInside, qFeatFromShape).
- Undersea names come from the GEBCO gazetteer and are shown as officially named (English). They appear only with the V21 natural-features.json; V20's file has no undersea class.
- Limit: summits, canyons and lakes are still matched by label point only.

Headless check (simulated: V20 production with these files and the branch natural-features.json, zh, RTX 5090), 0 page errors:

| Point | Row |
|---|---|
| Everest | 珠穆朗玛峰 · 山峰 · 距标注点 1.8 公里 · Natural Earth |
| Grand Canyon | 科罗拉多大峡谷 · 峡谷或河谷 · 距标注点 11 公里 · Natural Earth |
| Mariana Trench (mid) | Mariana Trench · 海底地名 · 距标注点 32 公里 · IHO-IOC GEBCO |
| Lake Baikal (V20 data) | 贝加尔湖 · 湖泊 · 距标注点 21 公里 |
| Challenger Deep, Beijing | no row |

Panorae: /earth-runtime/ location query panel (click on the globe). Does not change the left toolbar.

Second check with the outlines (same setup, plus undersea-shapes.json), 0 page errors:

| Point | Row |
|---|---|
| Challenger Deep | Mariana Trench · 海底地名 · 距该地形 5.0 公里 · IHO-IOC GEBCO |
| Mid-Atlantic Ridge 0.5° N 25° W | Mid-Atlantic Ridge · 海底地名 · 距该地形 16 公里 |
| open Pacific 20° N 150° W | no row |

## Independent review (earth-029, 2026-12-27) and fixes

A model review on the VM reported 8 findings. All were reproduced with its test script. Fixed:

- Distances near the poles and across the click's antimeridian were wrong in the earlier flat frame. Outline edges are now straight in longitude/latitude as in GeoJSON (the short way across 180°), sampled about every 1 km, with great-circle distances. About 19 ms per click in Node.
- A smaller undersea area inside a larger one now wins the tie (both read 0 km inside), so the feature is named rather than its basin.
- Single-point line or area parts count as points, and an unclosed area ring gets its closing edge (both latent; not in the data).
- earth-locale.js language detection: zh-MO now selects zh-TW, like zh-TW, zh-HK and Hant.

Kept on purpose:

- A label that has no outline entry uses the label-point fallback (all 727 have one).
- An area wider than 180° of longitude is left out of the inside test when the click's antimeridian splits it (none in the data).
- Clicking a basin's label point that lies inside a smaller nested feature names the smaller feature.

Headless V20 + patch (simulated, zh), 0 page errors: Challenger Deep → Mariana Trench 5.0 km; 63.9° S 179.9° E → Pitman Fracture Zone 3.2 km; open Pacific → no row.

## Lake outlines (2026-12-27)

`assets/data/earth/lake-shapes.json` (144 KB, loaded on the first query, not drawn) holds the outline of each of the 199 lake labels, from Natural Earth 1:50m lakes (public domain). Built with `build-lake-shapes.js`:
- Every polygon that contains the label is kept. Five labels lie in two overlapping same-name polygons.
- Island holes (53) are kept.
- Simplified with Douglas-Peucker at 0.01°. Two lakes keep full detail because simplification would put their label outside.

A click on a lake, or within 10 km of its shore, names it: "inside the mapped feature", or "{n} km from the mapped feature". A click on an island in a lake is not "inside"; it reports the distance to the island shore. Before this, lakes matched only within 25 km of the label point, so most of Lake Superior got no name. That radius stays as the fallback when the file can't be read.

**Independent check** (`crosscheck-lake-shapes.js`) against Natural Earth 1:10m lakes, a separate and more detailed digitisation: a 5×5 grid over each lake.
- 3,260 of 3,286 points agree (99.2%). 1,289 points within 2 km of the 1:10m shore were left out for map scale.
- The 26 that differ are scale or survey differences: ephemeral salt lakes (Eyre, Frome, Gairdner, Mackay), reservoir shorelines (Manicouagan, Kainji, Kremenchuk) and one IJsselmeer polder.
- 16 labels have no 1:10m polygon at the label point.

**Headless V20 + patch** (simulated, zh), 0 page errors:
- Lake Superior east → inside
- Isle Royale → 3.8 km from the lake
- Baikal north → inside
- Beijing → no row

V20 integration: add `lake-shapes.json` next to `undersea-shapes.json`, under the same CSP (same origin).

## Speed (2026-12-27)

`nearest()` measured every outline (727 undersea + 199 lakes) on every click, at about 20–90 ms in Node. The VM regression earth-031 timed out on that. Each outline's latitude band is now computed on load, and an outline whose band is farther from the click than its match radius is skipped. Great-circle distance is never less than the latitude difference, so the results are unchanged. Mean time is now about 3.5 ms per query. Headless V20 + patch (zh), 0 page errors, same rows as before.

## Seas and oceans (2026-12-27)

`assets/data/earth/marine-shapes.json` (236 KB, loaded on the first query, not drawn) holds outlines for 103 sea labels and the 5 oceans, from Natural Earth 1:50m marine polygons (public domain). Built with `build-marine-shapes.js`:
- A sea label takes the polygon that contains its point (Natural Earth label points are polygon centroids). Excluded are an ocean polygon, and a polygon named for another label.
- An ocean label takes every ocean polygon whose name contains it, so "Pacific Ocean" gets both the North and South Pacific polygons.
- Island holes are kept. Simplified with Douglas-Peucker at 0.05°.
- Four labels get no outline because they have no polygon of their own: Luzon Strait, Scotia Sea, Drake Passage and Strait of Gibraltar.

A click on open water names the sea, gulf, bay or strait, or else the ocean. This applies only inside the polygon, and seas rank below every other class: a trench, ridge, basin, lake or peak in range always wins, and a sea wins over an ocean. New locale keys qFeatSea and qFeatOcean in all 7 languages.

A related fix: rings that wrap all longitudes, the Arctic and Southern Ocean polar caps stored closed along ±180° the way Natural Earth stores them, were left out of the inside test. They are now tested in plain longitude/latitude. Narrow rings that cross 180° keep the unwrapped test.

**Independent check** (`crosscheck-marine-shapes.js`) against Natural Earth 1:10m marine polygons, a separate digitisation, on a 2° global grid:
- 7,925 of 7,943 water points agree (99.77%). The 18 that differ are single points on coastlines or boundaries.
- 2,841 points were left out because another feature ranks first there.
- Before the polar fix, the result was 90.4%.

**Headless V20 + patch** (simulated), zh and fr, 0 page errors:
- Bohai → 渤海 (sea)
- South China Sea → 南海
- South Pacific → 太平洋 (ocean)
- Challenger Deep → Mariana Trench (unchanged)
- Beijing → no row

V20 integration: add `marine-shapes.json` next to the other outline files, same origin.

## Second independent review (earth-034, 2026-12-27) and fixes

A model review on the VM covered the lake and marine outlines, island holes, ranking tiers, the latitude-band skip, the polar-cap rings, the fallbacks, the data files and the locale keys. It reported 4 findings with 6 DEFECT checks (79 checks in total). All were reproduced. Fixed:

- A sea or ocean label without an outline matched an exact click on its label point at 0 km, for example the Strait of Gibraltar. Sea and ocean now match only by outline. Clicking that label point now reads Atlantic Ocean, the Natural Earth polygon that contains it.
- The click longitude is normalised to [−180°, 180°), because +180° and −180° gave different results in the polar caps.
- Ray casting holds the latitude just inside ±90°, because a click exactly at the North Pole missed the Arctic Ocean cap.

Kept: three undersea label points lie 0.08–0.11 km outside their simplified outlines: West Norfolk Ridge, Vavilov Deep and Macclesfield Canyon Province. They still match by edge distance at about 0.1 km. The reviewer found no problem with the latitude-band skip.

After the fixes, the reviewer test fails only on that nit (78 of 79 pass). Headless V20 + patch (zh): 0 page errors.
