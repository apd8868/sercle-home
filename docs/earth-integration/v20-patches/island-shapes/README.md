# V20 patch group: island-shapes (islands named by outline, query only)

Panorae page: `/earth-runtime/`, location query panel ("Nearby named feature" row, new class "island" / 岛屿).
Left toolbar unchanged; no globe label added (the globe is unchanged). Applies after the undersea-land group:
`python apply_is.py <folder>` then `python apply_bbox.py <folder>`, then `python apply_grp.py <folder>`; serve `assets/data/earth/island-shapes.json`.

## Data

`island-shapes.json` (484 KB, 183 KB gzip, loaded on the first query only): 293 Natural Earth 1:10m geography regions
of class Island (public domain), outlines Douglas-Peucker 0.005° (about 500 m), 7-language names from the Natural
Earth NAME_* fields. Built by `build_island_shapes.py` from `ne_10m_geography_regions_polys` (Natural Earth 5.1).

Left out: the 160 Island group polygons (hulls over open sea: Polynesia covers the Kaiwi Channel, the Maldives group
open ocean), Labrador and Nova Scotia (mainland regions filed as Island). Name fixes: zh-TW 裡/託 in 14
transliterations written 里/托 (克里特, 斯里蘭卡島, 特內里費島 ...), 4 Spanish names in capitals title-cased (Sri Lanka,
Tasmania, Islandia, Madagascar), English "Mainland Tasmania" shown as Tasmania, Flores (Azores) unlinked from the
Wikidata item of Flores, Indonesia.

## Matching

A click inside or within 2 km of an outline names the island: score 1.015 + km/1000. Ranges (1), coasts (1.004),
land regions such as plateaus, deltas and capes (1.01), canyons and near point features rank above it; seas (1.02) and
oceans rank below. With an undersea result it is also offered as `result.land` (undersea-land group).

## Checks

- Independent source: Wikidata coordinate (P625) of each island's item read 2026-12-28 (`wdcheck-island.json`): 260
  inside the outline, 25 within 10 km (atolls whose coordinate is in the lagoon, small islands), 4 near (11-27 km:
  Nukufetau, Butaritari, Suwarrow atolls; Zanzibar Archipelago item), 4 without an item or coordinate.
- Global grid (4,240 points, 3° × 4.5°) vs the matcher before: 113 changes, all to island (108 from no feature, 5
  from a sea within 2 km of the coast); no other result changed; 18 ms per query pair.
- Headless software rendering on V20 + patches, all shape files served (simulated, not a real device), en and zh,
  0 page errors: Taipei → Taiwan / 台湾, Palermo → Sicily / 西西里岛, Sapporo → Hokkaidō / 北海道, Hobart → Tasmania
  (1.4 km) / 塔斯马尼亚岛, North Sea and Everest unchanged.

## Longitude prefilter (`apply_bbox.py`)

Regression earth-054 failed only its timing check on the VM (51 ms per query against 40 ms; on this host the same
code ran 8 ms, like earth-053), and islands added about 35% per query. Each outline now also keeps its longitude
extent; an outline is skipped when the click is provably farther than the match radius from it (latitude band as
before, plus a longitude gap scaled by the cosine of the highest latitude involved; no longitude test above 80° or
for rings crossing 180°). Exact by construction and by test: the 4,240-point grid and 4,000 random points (including
2,500 uniform on the sphere, 500 near 180°, 500 above 80°, 500 around islands) give identical results. Host timing,
grid of 1,080 points: 8.0 ms (before islands) → 11.3 ms (islands) → 5.4 ms (islands + prefilter).

## Island groups on land (`apply_grp.py`, `group-shapes.json`)

Cities whose island Natural Earth has only as an Island group (hull over sea) had no island name: Tórshavn, Kirkwall,
Stornoway, Honolulu, Puerto Ayora returned nothing; Papeete, Mykonos, Naha, Majuro returned the surrounding sea.

- Data: 104 of the 160 Natural Earth 1:10m Island group outlines (96 KB). Names are the Wikidata item labels read
  2026-12-28 (`wd-groups.json`), not the Natural Earth NAME_* fields, which transliterate "Islands" in Korean
  (아일랜즈), use 拱门 ("arch") for archipelago (廖内拱门), and mislabel records (a "Batu Islands" at 70.8 N is
  Bear Island). Left out (`group-dropped.json`): 16 without an item, 15 whose item is a country, sovereign state or
  geographic region (Japan, Philippines, Fiji, Polynesia, West Indies ...), 21 without all 7 labels (Maldives, Bahamas
  ...), Comoros (item is Grande Comore only). Brackets removed (海峽群島(加利福尼亞州) → 海峽群島).
- Matcher: the smallest group containing the click (or the nearest within 2 km) is attached as `result.group` to a
  sea, ocean or undersea result, or returned alone (cls `group`) when nothing else matched.
- Panel: shown only when the elevation sample says land (kind land / below-sea-land) and the feature it would show is
  none, a sea or an ocean; a `group` result at sea is not shown. Key qFeatGroup: island group / 群岛 / 群島 /
  archipiélago / archipel / 諸島 / 제도.
- Grid (4,240 points) vs before: 17 none → group, 99 sea/ocean/undersea results gain a group field; no other result
  changed. Headless panel check pending (host CPU 55-90 %).
