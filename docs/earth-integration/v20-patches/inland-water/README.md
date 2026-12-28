# V20 patch: inland-water (2026-12-28)

**Panorae page:** /earth-runtime/, location query panel. The left toolbar is unchanged.

**Applies after:** the nearby-feature and lake-datum groups. Run `apply_iw.py <dir>` on `earth-query.js`, `earth-natural.js` and `earth-locale.js`, or apply `inland-water-v20.patch`.

## Problem

Inside lakes outside the Great Lakes, V20 classified the DEM value as if the lake were land or sea. Headless V20 audit:

- Lake Baikal (53.2 N 108.1 E) showed "ground elevation −1,148 m, land below sea level", and an ellipsoid height for that bed.
- The Caspian (42.0 N 50.5 E) showed "water depth 673 m" measured from 0 m, and an ellipsoid height for a 0 m surface. The Caspian surface is about −29 m (HydroLAKES).

## Change

- Inside a Natural Earth lake outline (`lake-shapes.json`), or inside the Caspian Sea polygon (`marine-shapes.json`), the reference row is now "lake-area elevation". Its note says that the grid holds the lake bed where the lake's bathymetry is mapped, and otherwise roughly the water surface.
- The ellipsoid row is the height of that grid value, and says it is not the lake surface.
- No lake surface level or depth is computed. No authoritative live lake level is available here: the DEM-derived HydroLAKES elevations are integers and sometimes clearly wrong (Ladoga −10 m), so they are used only as evidence.
- The Great Lakes keep their chart-datum lake-bed row.
- Three new keys in 7 languages: qInlandWater, qInlandNote ({0} lake name), qInlandH.
- `earth-natural.js` now also returns the English name (`en`) of the nearest feature, used to recognise the Caspian.

## Evidence (`evidence-hydrolakes.json`)

The panel's ETOPO reading against the HydroLAKES v1.0 surface elevation (CC BY 4.0, independent, approximate):

- **Lake bed:** Baikal −1,148 vs 449; Caspian −673 vs −29.
- **About the water surface:** Tanganyika 770 vs 767 (ETOPO has no bathymetry there); Titicaca 3,809 vs 3,815; Victoria 1,133 vs 1,134.
- **Dead Sea:** −427 vs −415.

## Checks

Headless V20 + patch (simulated), zh and en, 0 page errors:

- Baikal, Tanganyika, Caspian and the Dead Sea show the new row.
- Superior keeps its lake-bed row (−72 m, depth 255 m).
- Challenger Deep and Everest are unchanged.

**Precedence (regression earth-040):** in the ellipsoid row, a known Great Lakes chart datum now comes before the ocean rule (0 m surface). Before, a Great Lakes point whose terrain tile was classed as ocean would have got 0 m. This did not happen at the audited points (Superior 146.7 m), but the order was fragile.

## Part 2: multibeam and terrain-tile rows (`apply_iw2.py`, runs after `apply_iw.py`)

The summary screenshot showed two more Caspian rows still treating it as the ocean:

- **GMRT multibeam row:** it showed "water depth 669 m". Inside inland water, it now shows the elevation (−669 m) labelled "lake-area elevation (multibeam synthesis)". New key qInlandMultibeam, 7 languages.
- **Terrain-tile row:** it called the −29 m water surface "sea-floor elevation". It now shows the value with the lake-area label.

The Caspian terrain-tile value of −29 m agrees with the HydroLAKES Caspian surface (−29 m).

Headless V20 + patch, zh and en, 0 page errors: Challenger Deep and the sea off Guam are unchanged.

## Part 3: independent review earth-041 (`apply_iw3.py`, runs after `apply_iw2.py`)

A model review on the VM returned 3 findings. All three are fixed:

- **Risk:** in the Caspian, with no NCEI value (loading or unavailable), the ellipsoid row fell back to the ocean's 0 m surface. The terrain tile classes the Caspian as ocean, as the V20 readout −11.6 m = 0 + N shows. Inland water now uses the terrain-tile value (Caspian about −29 m) with the inland note.
- **Risk:** three Natural Earth "lakes" are coastal lagoons open to the sea: Lake Kaliningradskiy Zaliv (Vistula Lagoon), Lake Laguna Madre and Lake Syvash. Their ellipsoid row now uses 0 m sea level, with the note qLagoonLevel (7 languages). Excluded after checking: Mirim (behind a lock, above sea level), IJsselmeer (dammed), and low inland lakes (Tai Hu, Gaoyou Hu, Izabal).
- **Nit:** the inside test is now `km===0`. Before, points up to 50 m off the shore counted as inside.

The reviewer's own test (64 checks) passes on the fixed code. Its harness was extended to read the `SEA_LAGOON` constant.

Headless V20 + patch, zh and en, 0 page errors: the three lagoons show "lake-area elevation" with the ellipsoid on sea level. Caspian, Baikal, Superior and Challenger Deep are unchanged.
