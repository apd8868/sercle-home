# V20 patch: range-shapes (2026-12-28)

**Panorae page:** /earth-runtime/, location query panel, "nearby named feature" row. The left toolbar is unchanged.

**Applies after:** the inland-water group. It changes `earth-natural.js` and `earth-locale.js`, and adds the data file `assets/data/earth/range-shapes.json` (98 KB, same-origin, no CSP change). It also includes a one-label data correction in `assets/data/earth/natural-features.json`.

## Problem

`natural-features.json` holds 122 mountain-range labels, but the matcher had no rule for class `range`. A click in the Alps, the Himalaya or the Andes never named the range unless a peak or another feature was nearby.

## Change

- **Outlines:** `range-shapes.json` holds Natural Earth 1:10m geography regions, class Range/mtn (public domain).
  - All 122 labels matched a polygon by name. Where two polygons share a name, the one containing the label is used.
  - Douglas–Peucker simplification at 0.02°; every label lies inside its outline.
  - Built by `build-range-shapes.js`.
- **Matching:** a range counts only when the click is inside its outline, like seas. It ranks below a peak, lake, canyon or undersea feature near the click (tier 0.95), and above seas and oceans. Example: Lake Geneva still wins inside the Alps outline.
- **Label:** new key qFeatRange ("mountain range"), 7 languages.
- **Speed:** `nearest()` takes 4.3 ms per query on a 2,460-point global grid (before: 3.5–4.5 ms).

## Data correction (natural-features.json)

The label "Cordillera Oriental" at 14.24 S 69.88 W (Peru–Bolivia) carried the Chinese names of the Colombian range ("哥伦比亚东部山脉"). Natural Earth gives that polygon the Colombian range's Wikidata item, Q143014, which Wikidata places at 6 N 73 W.

The Chinese names are now those of Wikidata Q4794486 (Cordillera Oriental, Peruvian Andes): 秘鲁东部山脉 / 秘魯東部山脈. The source note in the file records this.

## Wikidata check of all 122 ranges (`wdcheck-ranges.mjs`, `evidence-wikidata-ranges.json`)

For each range, the Wikidata coordinate (P625, CC0) of the Natural Earth polygon's own item:

- 99 lie inside the outline, 8 within 150 km, and 9 items have no coordinate.
- 6 are far from the outline:
  - **Siwalik Hills, Vindhya Range, Pacific Coast Ranges, Serra do Mar:** the same ranges; the coordinate sits at one end of a long chain.
  - **Crystal Mountain:** Natural Earth links an Egyptian calcite hill (Q5191296). The label itself (Gabon, Monts de Cristal) and its names are correct, so nothing is changed.
  - **Cordillera Oriental:** corrected, as above.

## Checks

Headless V20 + patch (simulated), zh and en, 0 page errors:

- Alps, Himalaya, Rocky Mountains and Ural name their range.
- Peru names 秘鲁东部山脉 / Cordillera Oriental.
- Everest keeps the summit.
- The Mediterranean stays a sea; Paris has no feature.

## Outline accuracy (`crosscheck-shapes.js`, `crosscheck-shapes.json`)

The simplified outlines were compared with the full-detail Natural Earth 1:10m polygons, at 40 random points per outline in its bounding box (+0.3°):

| Outlines | Points | Inside/outside agreement | Inside full detail, also inside simplified |
|---|---|---|---|
| 122 ranges | 4,880 | 99.75% | 99.63% |
| 171 land regions (land-shapes group) | 6,840 | 99.85% | 99.83% |

The lowest single outlines score 95–97.5% (Kra Isthmus 95%; Stanovoy, Cascade, Pyrenees 97.5%).
