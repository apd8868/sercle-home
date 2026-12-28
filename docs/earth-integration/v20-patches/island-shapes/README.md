# V20 patch group: island-shapes (islands named by outline, query only)

Panorae page: `/earth-runtime/`, location query panel ("Nearby named feature" row, new class "island" / 岛屿).
Left toolbar unchanged; no globe label added (the globe is unchanged). Applies after the undersea-land group:
`python apply_is.py <folder with earth-natural.js, earth-locale.js>`; serve `assets/data/earth/island-shapes.json`.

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
