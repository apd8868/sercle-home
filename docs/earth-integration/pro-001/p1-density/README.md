# P1.2 Label density, overlap and flicker (EARTH-PRO-001 phase 1)
Page: Panorae earth-runtime, left toolbar 地理标注 / Geographic labels (all science tabs that include it).

Finding (production V24): only 21 built-in place names (8 countries, 8 capitals, 5 cities) at scale 0.52–0.8, so
regional and near views had no place names at all (Japan 300 km: 0; Europe 600 km: 3), and one overlap at 11,500 km.

Change:
- `assets/data/earth/places.json` (903 KB): Natural Earth 10 m admin-0 country label points (258) and populated
  places (7,342), public domain; names in en / zh-CN / zh-TW / es / fr / ja / ko. Country display names come from
  the browser's CLDR region names by ISO code (中国, 韩国, 台湾 …), Natural Earth names as fallback. Built by
  `build_places.py` (fetched 2026-12-31 23:03 PT from nvkelso/natural-earth-vector).
- `earth-places.js`: zoom band from Natural Earth MIN_ZOOM / MIN_LABEL; horizon test with limb margin (same as
  P1.1); screen-space collision pass in priority order (countries, capitals, world cities, scalerank, population),
  at most 110 names; names already on screen keep a priority bonus (no flicker); natural-feature and undersea names
  from earth-natural are obstacles, so place names go around them. Labels are created lazily (cache 1,600).
- The 21 built-in names stay as fallback if places.json cannot load.

Headless simulation (not a real device), 2026-12-31 PT, same 8 views, overlaps counted across all label layers:
| view | production drawn | production overlaps | candidate drawn | candidate overlaps |
|---|---:|---:|---:|---:|
| asia-20000km | 8 | 0 | 11 | 0 |
| asia-11500km | 14 | 1 | 23 | 0 |
| asia-6000km | 20 | 0 | 38 | 0 |
| asia-3000km | 18 | 0 | 35 | 0 |
| europe-1500km | 11 | 0 | 45 | 0 |
| europe-600km | 3 | 0 | 22 | 0 |
| japan-300km | 0 | 0 | 15 | 0 |
| alps-120km | 0 | 0 | 2 | 0 |


Flicker test (24 steps of 0.25° pan at 6,000 km and 1,500 km): 0 visibility reversals (production 0, candidate 0).
Backside: 0 place names drawn behind the limb in every view; P1.1 probe still 0 / 8 views. 0 page errors.
`asia-3000km-before-after.jpg`: production left, candidate right.
