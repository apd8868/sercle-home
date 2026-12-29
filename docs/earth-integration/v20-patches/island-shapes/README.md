# V20 patch group: island-shapes (islands named by outline, query only)

Panorae page: `/earth-runtime/`, location query panel ("Nearby named feature" row, new class "island" / 岛屿).
Left toolbar unchanged; no globe label added (the globe is unchanged). Applies after the undersea-land group:
`python apply_is.py <folder>` then `python apply_bbox.py <folder>`, then `python apply_grp.py <folder>`, then `python apply_rv56.py <folder>`, then `python apply_rv58.py <folder>`, then `python apply_nest.py <folder>`, then `python apply_lakeisl.py <folder>`, then `python apply_attr.py <folder>`, then `python apply_lakescore.py <folder>`, then `python apply_approx.py <folder>`, then `python apply_lakename.py <folder>`; serve `assets/data/earth/island-shapes.json`.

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

## Review earth-056 (2026-12-28, AE-V1 model review, 7 findings, all reproduced)

The prefilter had no finding (adversarial points near 180°, the poles and outlines with holes gave identical results).

| Finding | Change |
|---|---|
| Jeju outline named "Chuk-to" with Wikidata Q27296123 (an islet 35 km west); ko 제주 아일랜드 | en Jeju Island, fr île de Jeju, ko 제주도, item Q29151 (Wikidata labels; its coordinate is inside the outline) |
| Oahu, Viti Levu, Okinawa, Tahiti, Malé missing | island groups on land (1812b5d): Honolulu → Oahu, Suva → Viti Levu, Naha → Okinawa, Papeete → Tahiti; Malé left: its group has no full Wikidata labels |
| On land the panel showed a sea or ocean (Lisbon → Atlantic Ocean 0 km) | `apply_rv56.py`: on land a sea or ocean is not shown; the island group if any, else no row |
| Korean "I." abbreviations (아키미스키 I.) | 아키미스키섬, 프린스찰스섬, 프린스에드워드섬 |
| Flores: both records unlinked; Azores fr Florès | the Indonesian Flores keeps Q148440 (my earlier unlinking caught both); Azores fr Flores |
| Puerto Rico zh-TW 波多黎各 (territory) | 波多黎各島 |
| Islands in lakes (Isle Royale, Ometepe) not named; Lake Nicaragua has no hole for Ometepe | not changed: no Natural Earth island outline and no lake hole; documented |

Wikidata check after the changes: 262 inside (was 260), 24 within 10 km, 4 near, 3 without an item.

## Review earth-058 (2026-12-28, AE-V1 model review, 8 findings, all reproduced)

| Finding | Change |
|---|---|
| Mainland inside a hull: Cold Bay (Alaska Peninsula) named "Aleutian Islands" | group field 9 = Natural Earth 1:10m land polygons over 5 million km2 (Afro-Eurasia, the Americas, Australia, Antarctica) clipped to the outline's box (`mainland.py`); `apply_rv58.py`: a click inside it is not named by the group. 6 hulls touch a mainland (Aleutian, Alexander, Bijagós, Ionian, Greater Sunda, Canadian Arctic). Cold Bay, Juneau, Preveza, Bissau: no group; Unalaska, Sitka, Corfu, Bubaque keep theirs. Grid 16,800 points: 1 change (a Canadian mainland point) |
| Lau Group dropped as "no Wikidata item" | Natural Earth splits it at 180°; the half without an item now shares its same-name half's item (Q1062438) and the coordinate test uses both halves: 2 Lau Islands records. Drop reasons keyed by name and first vertex |
| Comoros dropped by a name rule while 26 single-island items are kept | general rule: an item typed island / volcanic island / autonomous island of the Comoros, without archipelago or island-group type and without a group word in its label, is not used for an outline holding 2+ land polygons over 10 km2: Comoros, New Georgia (12 islands), Whitsunday, Babuyan dropped; Oahu, Viti Levu, Tahiti ... kept (one island) |
| Faroe Islands kept although P31 has Q112099 (island country) | not changed: the drop rule is about names that are a country (Japan, Fiji, Vanuatu label the state); "Faroe Islands" names the archipelago itself and Q4628 is not a sovereign state (Q3624078) or country (Q6256) |
| Outer Hebrides zh = council area names (埃利安锡尔 / 錫爾島區) | zh-wiki article title 外赫布里底群岛 / 外赫布里底群島 |
| Channel Islands of California zh/ja/ko = British Channel Islands names | article titles with the qualifier: 海峡群岛（加利福尼亚州）, チャンネル諸島（カリフォルニア州）, 채널 제도 (캘리포니아주); fr "Channel Islands de Californie" is the fr-wiki title, kept |
| Ralik Chain es "Ralik Cadena" | es-wiki title "Cadena Ralik" |
| Male, Nassau, Hamilton get no feature row on land | not changed: their groups have no full labels (Maldive Islands, Bahama Islands items: English only) and Bermuda has no outline; no row is shown rather than a sea |

## Nested island groups (`apply_nest.py`, 2026-12-28)

Headless panel check (local simulation): the page's Honolulu pick landed on the shore at 21.2925 N, outside the
simplified Oahu outline but inside the Hawaiian Islands hull, and the panel said "Hawaiian Islands". Now a smaller
group whose label point lies inside the chosen hull and which is within 2 km wins over the hull. Neighbouring groups
that are not nested keep the old rule. Grid 16,800 points: no change. Rings 0.3-1.7 km off 6 nested groups: 772 points
change, all from the archipelago to the island (Oahu 138, Maui 120, Hawaii 183, Kauai 81, Okinawa 132, Amami 118).

## Lake islands (`apply_lakeisl.py`, `add_lake_islands.py`, 2026-12-29; earth-056 finding 4)

A click on an island in a lake named the lake (Olkhon → Lake Baikal at the distance to the shore): a lake within
10 km scores at most 1, below the island tier 1.015, and no lake island had an outline.
- Outlines: the 53 island holes already in lake-shapes.json (Natural Earth 1:50m). Names: `wd-lakeislands.mjs`
  queries Wikidata for island items whose coordinate lies inside each hole (box query, read 2026-12-29);
  `pick.mjs` keeps the top item when it has 5+ sitelinks, 3x the next item's, and is not a township, county,
  peninsula or polder (26 holes rejected, e.g. Saimaa clusters, Flevopolder, Drummond Township); `fill.mjs` takes
  the 7 names from labels, else Wikipedia titles. Only items with all 7 names and no 아일랜드: 5 islands appended to
  island-shapes.json with field 9 'lake' (Olkhon, Manitoulin, Ukerewe, Likoma, Chizumulu). 17 named items lack a
  language (Isle Royale: no Korean) and stay unnamed.
- Matcher: a click inside a 'lake' island scores 0 (beats its lake). Open water still names the lake.
- Limits: 1:50m holes are coarse (Little Current on Manitoulin's north shore lies in the lake polygon, so it still
  names Lake Huron); Ometepe has no hole in Lake Nicaragua at this scale.
- Grid 16,800 points: no change (the holes are small); targeted points: Khuzhir, central Manitoulin, Nansio, Likoma,
  Chizumulu → island (en, zh-CN; central Manitoulin was the land region Central Lowlands, the others the lake at 1.3-1.8 km); Baikal and Huron water → lake.

## Name attribution (`apply_attr.py`, 2026-12-29)

The 00:55 headless check showed the source note "Natural Earth" for Olkhon Island, whose name comes from Wikidata.
Island-group results and lake-island results now carry `wd:1`, and the panel note reads "Natural Earth · Wikidata"
(outline · names). Grid 4,240 points: no change except the new field (116 results).

## Review earth-063 (2026-12-29): 4 findings

1. **Fixed** (`apply_lakescore.py`): a click inside a lake island scored 0 and so also hid peaks, rivers and canyons on
   the island. Now the lake whose hole is that island is skipped and the island scores `TIER.valley-0.005` (0.985): it
   beats valleys, ranges and land regions that enclose the whole lake (Great Rift Valley over Likoma and Chizumulu,
   Central Lowlands over Manitoulin) and loses to a point feature within 98.5% of its radius, as the reviewer's synthetic
   peak 0.55 km from the click on Olkhon now does. Grid 4,240 points: no change; the 5 lake-island probes unchanged.
2. **Documented**: Chizumulu zh-TW 奇祖穆盧島 and Ukerewe zh-CN 乌凯雷丰岛 are zhconv conversions of the single Wikidata
   `zh` label (add_lake_islands.py converts every name to the target script); they are not separate Wikidata labels.
3. **Fixed** (evidence only, `fix_evidence.py`): `names.zhs` / `names.zht` in evidence-lake-islands.json now hold the
   converted forms that ship, with `names.zh_label` the label used and `src` "label zh, converted with zhconv".
4. **Fixed** (evidence only): "not dominant" reasons name both items with their QIDs ("(no en label)" instead of
   `undefined`); `pick.mjs` writes them that way. Shipped island-shapes.json rebuilt from the new evidence: identical.

## Lake-island area check (2026-12-29 03:52)

`area-check.mjs` compares each lake-island ring (an island hole of the 1:50m lake outline) with the island area in
Wikidata (P2046), read 2026-12-29: Manitoulin 2,742 vs 2,766 km² (0.99), Olkhon 691 vs 730 (0.95), Ukerewe 620 vs 530
(1.17), Likoma 95 vs 18 (5.3), Chizumulu 82 vs 3 (27). The 8-vertex holes of the two small Lake Malawi islands are
blobs several km wider than the islands, so a click on open water could be named as the island. `add_lake_islands.py`
now keeps a ring only within 0.5–2× the recorded area: 3 lake islands remain (296 records); Likoma and Chizumulu again
name Lake Malawi (1.8 / 1.6 km). Grid 4,240 points: no change.

## Island area check and approximate outlines (2026-12-29 04:22)

`area-check-all.mjs`: 290 Natural Earth island records vs Wikidata P2046, read 2026-12-29: 282 with an area, median
ratio 0.96. 22 records are 4-corner squares of 75-85 km² for islands of 0.02-40 km² (Gardner Pinnacles 0.024, Vostok
0.24, Pitcairn 4.5, Enewetak 5.85): markers, not outlines, so open ocean up to ~6 km away was named as the island, and
4 islands (Gardner Pinnacles 8.3 km, Salas y Gómez 9.4 km, Utirik 9 km, Clarion 3.7 km) lie outside their own square
(Wikidata P625, `placeholder-coords.mjs`). `approx_islands.py` replaces each with a 16-vertex circle around the
Wikidata coordinate with the Wikidata area (radius ≥ 0.1 km), label point = that coordinate, field 9 `approx`;
`apply_approx.py` credits Wikidata for them. The usual 2 km shore tolerance still applies.
- Near-corner probes of the 29 square records: 24 named the island before, 11 now (7 squares within 0.5-2x kept).
- Salas y Gómez at its Wikidata position: before "Pacific Ocean", now the island. Gardner Pinnacles stays the
  undersea Hawaiian Ridge (undersea outline wins, unchanged).
- Atolls (Penrhyn, Manihiki, Enewetak, ...): Wikidata area is land only, so most of a lagoon is no longer named.
- Low ratios (Seram 0.24, Kvitøya 0.31, Huahine 0.36) are not changed: Seram's 1:10m ring (16,950 km²) matches the
  usual 17,100 km²; the Wikidata value looks like an administrative area.
- Grid 4,240 points: no change.

## Review earth-067 (2026-12-29): 6 findings; data rebuilt by `fix_islands.py`

`fix_islands.py` rebuilds island-shapes.json and lake-shapes.json from the 47abe81 data with Wikidata P625 and P2046
for every record (`wd-facts.mjs`, units recorded and converted: km², ha, mi², m², acre; read 2026-12-29). Per-record
evidence with units and the action taken: `area-evidence.json`. It replaces the fba2181 drop and the 2c0ab46 rule.
1. **Fixed**: every Natural Earth 4-corner marker is a circle now (29, not only the 22 above 2x; Tubuai, Niuafoʻou,
   Mangaia, Tematangi, Anaa, Suwarrow, Nukufetau added). Suwarrow and Anaa at their Wikidata point: before Pacific
   Ocean, now the island.
2. **Fixed**: the inflated Likoma and Chizumulu holes are removed from Lake Malawi; open water there is inside the lake
   again (5 km W of Chizumulu: before "2.5 km from" Lake Malawi, now inside).
3. **Fixed**: Likoma and Chizumulu are kept as approximate circles (Wikidata coordinate and area) with field 10 = Lake
   Malawi; `apply_lakename.py` skips a lake island's own lake by that name (hole equality kept as a fallback).
4. **Fixed** (evidence): units of every P2046 value recorded. Morotai (20,270 vs 2,198 km²) and Seram (70,370 vs
   16,950 km²) Wikidata areas look administrative; their detailed outlines are unchanged.
5. **Fixed**: Huahine (10-vertex ring covering part of the island, 0.36x, Wikidata point ~4 km outside) is a circle:
   rule "every ring <= 10 vertices, area outside 0.5-2x and the Wikidata point outside it".
6. Nit, documented above: circles name the island to radius + 2 km; atoll lagoons beyond that are not named; at 5 of
   them an undersea outline remains the primary result (island in result.land), unchanged.
Totals: 30 approximate sea islands, 5 lake islands (3 holes, 2 circles), 298 records. Grid 4,240 points: no change.

## Island name check (2026-12-29 06:52)

`name-check.mjs`: the 7 names of every Natural Earth island record vs the Wikidata labels, aliases and Wikipedia titles
of its item (read 2026-12-29): 2,030 names, 1,779 match, 113 without a Wikidata label; after Simplified/Traditional
conversion 62 differ, mostly transliteration variants (kept). `fix_names.py` corrects only clear errors
(`name-fixes.json`, before/after):
- Utupua Island: en "Ryan Bullard" (a person's name in Natural Earth) -> "Utupua Island" (Wikidata en).
- Adelaide Island: fr "Terre Adélie" (Adélie Land, another place) -> "île Adélaïde".
- 12 Korean transliterations "… 아일랜드" -> the Wikidata ko label (세인트매튜섬, 코츠섬, 알렉산더섬, …).
- Not changed: 30 other Korean "아일랜드" names have no Korean label in Wikidata or Korean Wikipedia (unverified Natural
  Earth names, not replaced by invented forms); Long Island 롱아일랜드 and Ireland 아일랜드섬 are correct.
Geometry unchanged (0 records); 14 name fields in 13 records.
