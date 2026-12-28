# V20 patch group: canyon-shapes (canyons and valleys by outline)

Panorae page: `/earth-runtime/`, location query panel ("Nearby named feature" row). Left toolbar unchanged.
Applies after the river-shapes group: `python apply_cn.py <folder with earth-natural.js>`, and serve
`assets/data/earth/canyon-shapes.json` beside the other shape files.

## What changes

The 7 canyon and valley labels matched only within 40 km of one label point: most of the Great Rift Valley or the
Central Valley never matched, and a click 39 km off a gorge did. `canyon-shapes.json` (6 KB) holds the Natural Earth
1:10m Valley and Gorge polygons of the same names (public domain; Douglas-Peucker 0.005°): 3 gorges (Grand Canyon,
Three Gorges, Yarlung Tsangpo Grand Canyon) and 4 valleys (Great Rift Valley in 2 pieces, Fergana, Central Valley,
Chilean Central Valley). A click inside or within 5 km of an outline names the feature:

- a gorge scores km/5 (0 inside), as lakes do;
- a broad valley ranks at tier 0.99: below any peak, lake, river or undersea feature near the click, above mountain
  ranges (1) and land regions (1.01).

The 40 km label-point radius stays only as the fallback when the outline file cannot be read. The feature row keeps
the existing "canyon or valley" wording (the outline class is not shown).

## Checks

Wikidata coordinates of the 7 items (`wdcheck-canyon.mjs`, `evidence-wikidata-canyon.json`): 6 inside their outline,
Yarlung Tsangpo Grand Canyon (Q19742) 10 km outside.

Headless software rendering on V20 + patches (simulated, not a real device), en and zh, 0 page errors:

| Point | Result |
|---|---|
| Grand Canyon Village; Wikidata point 36.3 N 112.6 W; 39 km west of the old label point | Grand Canyon (科罗拉多大峡谷), inside |
| Qutang and Xiling gorges | Three Gorges (长江三峡), inside |
| Medog | Yarlung Tsangpo Grand Canyon, inside |
| Fresno, Sacramento; Fergana; Talca | Central Valley; Fergana Valley; Chilean Central Valley |
| Lake Naivasha (Kenya) | Great Rift Valley (东非大裂谷) |
| Addis Ababa (on the plateau, outside the rift outline) | Ethiopian Highlands |
| Kilimanjaro summit; Yangtze at Wuhan | summit and river still win |

## Review earth-052 (2026-12-28)

Gorge outlines are coarse (Three Gorges reaches Wanzhou upstream; Yarlung Tsangpo reaches Along in India), so every
canyon outline now ranks at tier 0.99 + km/5 like the valleys (`coast-shapes/apply_rv52.py`), and the Yarlung Tsangpo
Grand Canyon outline is left out (its label keeps the 40 km label-point radius): canyon-shapes.json holds 6 outlines.
