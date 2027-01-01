# P2.5 Biosphere / cryosphere / hydrology / oceans remainder (headless simulation)

## P2.5a Atmospheric CO₂ (2027-01-01 ~03:40 PT)
- `earth-runtime/assets/js/pages/earth-co2.js`: NOAA GML Mauna Loa monthly (1958–) with seasonally adjusted series and
  the global marine surface monthly mean (1979–), live CSV. CSP: exact host `https://gml.noaa.gov` (CORS *).
- Chart panel (top left, clear of the coordinate readout) with hover readout; status: Mauna Loa 429.18 ppm (2026-11,
  +2.72 ppm on a year earlier, +113.5 ppm since 1958-03), global 425.14 ppm (2026-09). Observed; recent months preliminary.
- 1/1 pass, 0 page errors (cand.json, co2.jpg). Page: Climate & cryosphere; toolbar: left layer panel, right data-status panel.

## P2.5b Glaciers (2027-01-01 ~03:50 PT)
- `earth-runtime/assets/js/pages/earth-glaciers.js` + `assets/data/earth/glaciers.json` (3.0 MB, build_glaciers.py):
  Natural Earth 10m glaciated areas (1,820 polygons) and Antarctic ice shelves (155), public domain, with holes.
  RGI 7.0 (planned) is not used: its NSIDC download needs an Earthdata account. Labelled coarser than RGI.
- Click row: Vatnajökull (64.4N 16.8W) → glaciated area "Vatnajökull"; 81S 175W → "Ross Ice Shelf"; Paris → none.
- 2/2 pass, 0 page errors (cand.json, glaciers.jpg). No network access.
