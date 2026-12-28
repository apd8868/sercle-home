# V20 patch: land-shapes (2026-12-28)

**Panorae page:** /earth-runtime/, location query panel, "nearby named feature" row. The left toolbar is unchanged.

**Applies after:** the range-shapes group. It changes `earth-natural.js`, `earth-query.js` and `earth-locale.js`, and adds the data file `assets/data/earth/land-shapes.json` (219 KB, same-origin, no CSP change).

## Problem

`natural-features.json` holds 172 land-region labels (deserts, plateaus, plains, basins, peninsulas and capes, deltas, isthmuses, lowlands, foothills, wetlands, tundra), but the matcher had no rule for class `land`. A click in the Sahara, on the Tibetan Plateau or in the Nile Delta named nothing.

## Change

- **Outlines:** `land-shapes.json` holds Natural Earth 1:10m geography regions (public domain).
  - All 172 labels matched a polygon by name, with the label inside it.
  - Each record stores the Natural Earth region class as a seventh field. The 12 classes: Desert 35, Plateau 43, Cape 32, Plain 21, Delta 12, Basin 9, Lowland 5, Isthmus 4, Tundra 3, Foothills 3, Peninsula 2, Wetlands 2.
  - Built by `build-land-shapes.js`, with Douglas–Peucker simplification at 0.02°.
- **Matching:** a region counts only when the click is inside it, at tier 0.97. That puts it below ranges (Himalaya stays a range) and above seas. Nested regions go to the smaller area, so Ténéré wins inside the Sahara.
- **Display:** `nearest()` returns `kind`, and the feature row names the region type. New keys qLandDesert, qLandPlateau and so on: 12 keys in 7 languages.
- **Speed:** 5.1 ms per query on a 2,460-point global grid.

## Left out

**Putorana Plateau:** its Natural Earth polygon spans 100.5–107.3 E, about 300 km east of the plateau (Wikidata Q277576 at 69 N 93 E; the plateau spans roughly 87–100 E). An outline would name the wrong ground, so the label stays without an outline.

## Wikidata check (`wdcheck-land.mjs`, `evidence-wikidata-land.json`)

For the 172 regions, the Wikidata coordinate of the Natural Earth polygon's item:

- 130 lie inside the outline, 16 within 150 km, and 21 items have no coordinate.
- 5 are far from the outline:
  - **Putorana:** left out, as above.
  - **Canadian Shield, Laurentian Upland, Sahel:** very large regions; the coordinate sits at one end.
  - **Ténéré:** the Wikidata coordinate (22.7 N 16.5 E) is in Chad, while the desert lies in Niger.

## Checks

Headless V20 + patch (simulated), zh and en, 0 page errors:

- The Tibetan Plateau shows "plateau" and the Nile Delta "delta".
- The Himalaya stays a mountain range, and Everest stays a summit.

## Review earth-045 fixes (2026-12-28)

An independent model review (AE-V1 task earth-045, 8 findings, each reproduced locally) led to:

| Finding | Fix |
|---|---|
| Canadian Shield outline was a small extra piece near Ottawa (63 km²) | Pieces of one Wikidata item that touch or overlap the labelled piece are kept: the shield outline now spans 119.7–55.7 W, 42.8–69.9 N (18 rings) |
| Land label at 56.70 N 112.41 E named "Stanovoy Range" in en/es; its polygon is the Stanovoy Highlands (Natural Earth STANOVOY UPLAND) | en "Stanovoy Highlands", es "Tierras altas de Stanovoi"; the Stanovoy Range proper keeps its own range outline (123–138 E) |
| Salt Range outline (72.6–75.3 E, 32.9–34.2 N) does not cover the range (Khewra 32.65 N 73.01 E, Sakesar 32.53 N 71.94 E outside) | Salt Range left out of range-shapes.json; Cordillera Blanca left out too (Natural Earth attaches it to its CORD. CENTRAL polygons) |
| en "Grande Sertão Veredas National Park" for a 165,000 km² plateau | en "Campos Sertão" (as Natural Earth NAME and the other languages) |
| fr "Col d'Alataw" (the pass) for the Dzungarian Alatau range | fr "Alataou de Dzoungarie" |
| ja "ウイラ低地" (lowland) for the Huíla Plateau | ja "ウイラ高原", fr "plateau de Huíla" |
| Transantarctic Mountains outline stopped at 180° | The piece east of 180° is kept: Horlick (85.5 S 120 W) and Thiel (85.2 S 90 W) Mountains now match |
| A summit 9.5–10 km away lost to the range around it | Tiers moved to range 1, land 1.01, sea 1.02, ocean 2 (`apply_tier.py`, after `apply_ld2.py`): any feature within its radius scores below 1 |

range-shapes.json now holds 120 ranges; land-shapes.json 171 regions (235 KB).
