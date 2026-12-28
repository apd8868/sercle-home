# Great Lakes depths in the location query (V20 patch)

**Page:** Panorae /earth-runtime/, location query panel: the elevation/depth row and the WGS84 ellipsoid row. The left toolbar is unchanged.
**Applies after:** query-i18n and nearby-feature. `lake-datum-v20.patch` is the diff from `a/` (V20 + those patches) to `b/`. `apply_ld.py` makes the same change to any tree.

## Problem (live on V20)

Over the Great Lakes, the NOAA NCEI DEM Global Mosaic returns its item `greatlakes_lakedatum`. That item stores lake-bed heights relative to each lake's chart datum (IGLD 1985 Low Water Datum), not relative to sea level. The panel showed them as sea-level elevations.

Example, Lake Superior at 47.48° N 86.5° W:
- V20 showed "water depth 202 m, sea-floor elevation −202 m" and a WGS84 ellipsoid height of −238.5 m.
- ETOPO 2022 gives −23 m for the same point, in the same response.

Where the lake-datum item has no value (Niagara River, below the St. Marys rapids), the mosaic value actually comes from ETOPO, but V20 still named `greatlakes_lakedatum` as the source.

The reverse also happens. In eastern Lake Ontario, `crm_vol1_2023` (the Coastal Relief Model) is listed first but has no data there, so the value comes from `greatlakes_lakedatum`. V20 named CRM as the source and showed the raw lake-datum value. At 43.33° N 76.98° W it showed −46.7 m, while ETOPO gives +25 m.

## Fix

- **Source item:** the value and its source name now come from the item that actually supplied the value: the first item, finest first, with data at the point. This applies everywhere. See `check-crm.mjs` for live responses.
- **Conversion:** that item's value plus the chart datum of the lake the point lies in. Datums are from NOAA, IGLD 1985: Superior 183.2 m, Michigan-Huron 176.0, St. Clair 174.4, Erie 173.5, Ontario 74.2. The lake is chosen by a bounding box.
- **Fallback:** with no known lake, or no value from that item, the next item's value (ETOPO 2022) is used and named.
- **Row:** a dedicated row, "lake-bed elevation", with "depth X m below the chart datum Y m (IGLD 1985)". The generic labels (ground elevation, or depth below sea level) were both wrong over the lakes. There is no "sources differ" note, because the terrain tile reads the lake surface.
- **Ellipsoid row:** over these lakes it uses the chart datum as the water surface unless the sea-floor view is on, the same way the ocean uses 0. The note says the actual level varies by about 1 m.
- **Locale:** new keys qLakeBed, qLakeDatum and qLakeLevel in 7 languages.

## Evidence

**`evidence-samples.json`:** 55 points on grids inside the five lakes, from a live NCEI identify (2026-12-28). The converted value is compared with ETOPO 2022 15″ at the same point. Raw lake-datum values sit −75 to −183 m off ETOPO; the converted values agree closely:

| Lake | Points | Converted − ETOPO, median | Range |
|---|---|---|---|
| Superior | 12 | +0.3 m | −9.2 to +12 m |
| Michigan | 14 | +0.6 m | −1 to +3.9 m |
| Huron | 8 | +0.5 m | −2 to +1.6 m |
| Erie | 10 | −0.5 m | −1.1 to −0.4 m |
| Ontario | 9 | −0.4 m | −4.5 to +8.6 m |

All 55 sample points fall in the right lake's box.

**`evidence-edges.json`:**
- Georgian Bay, the North Channel and Green Bay agree within 1.4 m.
- Lake St. Clair comes out 3–4 m below ETOPO. The lake is only about 3–6 m deep, and ETOPO's coarse cells nearly reach the surface there.
- The Detroit River uses Erie's datum, about 1 m low for the river.
- The Niagara River, the St. Marys below the rapids and the St. Lawrence fall back to ETOPO.

**Headless V20 + patch** (simulated), zh and en, 0 page errors:
- Superior: lake-bed elevation −72 m, depth 255 m below 183.2 m; ellipsoid 146.7 m (was −291.9 m).
- Georgian Bay: 117 m, depth 59 m.
- Erie west: 167 m, depth 6 m.
- Niagara River: ETOPO 169 m, correctly attributed.
- Challenger Deep and Everest: unchanged.

## Mean-high-water grids (2026-12-28)

I listed all 1,908 source items in the NCEI mosaic. Apart from `greatlakes_lakedatum`, the only other non-sea-level vertical datum is about 45 NOAA tsunami-model DEMs named `*_mhw*`, which use Mean High Water. Many have NAVD88 twins.

A live probe at 12 coastal points (`probe-mhw.mjs`, `evidence-mhw.json`) shows they win only where no finer NAVD88 grid (CUDEM `ncei19`) exists, mostly in Alaska: Kodiak (`kodiak_mhw`) and Sitka (`sitka_ak_1-3sec_mhw`).

Dropping them would fall back to ETOPO or a coarser grid of unknown datum. So the value is kept, and the source note says "heights relative to mean high water (MHW), not mean sea level" (key qMhwDatum, 7 languages). `apply_mhw.py` runs after `apply_ld.py`.

Headless V20 + patch (simulated), zh and en, 0 page errors: Kodiak and Sitka show the note, and Santa Monica (NAVD88) does not.

## Independent review earth-038 (2026-12-28)

A model review on the VM returned 3 findings. I checked each against live NCEI responses (`probe-review038.mjs`, `evidence-review038.json`):

- **Bug, fixed:** the Huron box (to 79.6 W) overlapped western Lake Ontario, and Huron was listed first. Off Burlington (43.30 N 79.75 W), the lake bed came out 176.0 − 18 = 158 m. With Ontario's datum it is 74.2 − 18 = 56.2 m, against ETOPO 57 m. Ontario is now listed before Huron. Huron has no water in that strip south of Georgian Bay (44.45 N); Nottawasaga Bay stays Huron (128.3 m vs ETOPO 127).
- **Risk, fixed:** if a response had no `properties.Values` and the lake-datum item was listed first, the mosaic value (possibly ETOPO) was shifted by the datum. That case now returns no value ("unavailable").
- **Nit, not changed:** the upper St. Clair River falls in the Erie box. Live, the lake-datum grid has no data on the river (St. Clair MI, Marine City, Port Huron), so ETOPO is used and named.

`apply_ld.py` includes the fixes; `apply_ld.py` followed by `apply_mhw.py` reproduces `b/`.
