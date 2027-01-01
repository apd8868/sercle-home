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

## P2.5c Temperature at depth and dissolved oxygen (2027-01-01 ~04:10 PT)
- `earth-runtime/assets/js/pages/earth-woa.js` + `assets/data/earth/woa/` (3.1 MB): World Ocean Atlas 2023 annual 1°
  climatology (NOAA NCEI, public domain) at 0, 50, 100, 200, 500, 1000, 2000, 3000, 4000, 5000 m, built by build_woa.py
  (h5py in a test-workspace venv; the WOA23 files are NetCDF4/HDF5). No network access.
- Depth selector panel; click row gives the value at the chosen depth and the whole profile. Kind tag
  "Climatology (long-term mean) / 气候态（长期平均）".
- Checks: 1000 m max 21.8 °C (Red Sea), 3000–4000 m max 14 °C (Mediterranean), 2000 m oxygen 0 (Black Sea);
  equatorial Pacific 0.5N 150.5W: 26.95 °C at 0 m → 1.41 °C at 4000 m; oxygen minimum zone 10.5N 100.5W: 4.9 µmol/kg at 500 m.
- Fixed: woa23.json was written in cp1252 (°C showed as "�C"); now UTF-8, and all data JSON files were checked as valid UTF-8.
  Test harness: probes no longer use eval inside the page (the runtime CSP forbids it).
- Test deferred one tick (host CPU 93–100% from another project's render job); then 4/4 pass, 0 page errors.

## P2.5d Forest cover (2027-01-01 ~04:20 PT)
- GIBS engine key `forest`: MODIS annual IGBP land cover (500 m, newest 2024), new multi-class filter `any:` keeps
  classes 1–5 (evergreen/deciduous needleleaf and broadleaf forests, mixed forests); other classes transparent.
- Click: 4.5S 65W → "Evergreen Broadleaf Forests"; 3.1S 60W (Manaus city) → "not forest (Urban and Built-up Lands)".
- Wetlands (single-class filter, same code path) re-tested: pass. forest.json 2/2, 0 page errors. Page: Biosphere.

## P2.5e Species observations (2027-01-01 ~04:30 PT)
- `earth-runtime/assets/js/pages/earth-gbif.js`: GBIF occurrence search, live, `license=CC0_1_0&license=CC_BY_4_0`.
  CSP: exact host `https://api.gbif.org` (CORS *). GBIF density map tiles ignore the licence filter (identical bytes
  with and without it), so they are not used: they would include CC BY-NC records.
- Licence check (SF Bay box): unfiltered CC BY 63.5 M, CC BY-NC 5.1 M, CC0 2.5 M; filtered CC BY 55.9 M, CC0 2.0 M, no NC.
- Up to 300 points in view, reloaded on camera stop, coloured by kingdom. Click (37.77N 122.45W): 3.9 M records within
  10 km, most recorded Anna's Hummingbird (129,153). gbif.json 1/1, 0 page errors. Page: Biosphere.
- Biodiversity richness stays to connect (needs a species-count grid; not from this endpoint).

## P2.5f Plate boundaries on Living Earth (2027-01-01 ~04:40 PT)
- The Living Earth item "Plate boundaries" now binds the PB2002 `plates` engine (P2.3a) — the same feature shown on a
  second page, not one button standing in for two features. Click near 11.3N 142.2E → PS/PA subduction zone, 25.2 mm/yr.
- Water resource change is NOT bound to GRACE: GRACE already serves "Ice sheet mass" and "Groundwater" (labelled total
  water storage); a third binding would be a shared button. It needs a distinct product (storage trend, cm/yr) from a
  commercial-use source (GFZ GravIS CC BY 4.0 under check; CSR mascons licence unclear).

## P2.5g Precipitation anomaly (2027-01-01 ~05:05 PT)
- `earth-runtime/assets/js/pages/earth-gpcp.js` + `assets/data/earth/gpcp/` (0.8 MB, build_gpcp.py): GPCP v2.3 monthly
  (NOAA NCEI CDR, public domain, 2.5°). Anomaly = month − mean of the same month 1991–2020 (360 files), latest 12 months
  (2025-10 … 2026-09). NOAA PSL and GFZ GravIS did not answer from this host; NCEI did.
- Month selector; opacity grows with |anomaly| (first render was an opaque white wash — fixed). Kind "Monthly analysis / 月分析".
- Click: Mumbai 2026-09 2.79 mm/day, −5.55 (−67 %) vs mean 8.34; Sahara mean 0.05 → no percent (shown only where mean ≥ 0.5).
- precip.json 1/1, 0 page errors. Page: Climate & cryosphere.
- Water resource change stays to connect: GRACE already serves two items; GravIS (CC BY 4.0) unreachable from this host.

## P2.5h Coral reefs (2027-01-01 ~05:10 PT)
- `earth-runtime/assets/js/pages/earth-reefs.js` + `assets/data/earth/reefs.json` (176 KB, build_reefs.py): Natural Earth
  10m reefs, public domain, 1,043 lines all within 30°S–28°N. Labelled "reef type not classified; not a coral survey".
  UNEP-WCMC coral reefs (non-commercial licence) and Allen Coral Atlas (download needs an account) not used.
- One Primitive with per-instance colours (no shared polyline material). Click: 18.3S 147.7E → 34.4 km to nearest reef;
  Denver → 2,724.7 km. reefs.json 1/1, 0 page errors. Page: Biosphere.

## P2.5i Ocean pH / acidification (2027-01-01 ~05:20 PT)
- GLODAPv2.2016b mapped climatology (NOAA NCEI 0162565; "freely available" with citation), 223 MB archive, pH (total
  scale, in situ) and aragonite saturation Ω at the 10 WOA depths; bundled (woa/glodap*.{png,i16,json}, +2.9 MB).
  build_glodap.py (longitudes 20.5–379.5 rolled to −180..180). Normalised to 2002; status quotes the IPCC AR6 decline
  (0.016–0.019 per decade) rather than shifting values.
- The WOA module now serves this key too (same depth panel). Click: 0.5N 150.5W pH 8.01 at 0 m → 7.68 at 500 m, Ω 0.83
  (undersaturated). ph.json 3/3 with the WOA temperature and oxygen regression, 0 page errors. Page: Oceans.

## P2.5j Permafrost (2027-01-01 ~05:30 PT)
- `earth-runtime/assets/js/pages/earth-permafrost.js` + `assets/data/earth/permafrost.{png,i16,json}` (1.6 MB,
  build_permafrost.py): Obu et al. 2019 (PANGAEA 888600, CC BY 3.0), 10 km, EPSG:3995 resampled by inverse mapping;
  formula checked against the file's own lat/lon (≤ 1 m). Zones from probability (≥90 / 50–90 / 10–50 / <10 %).
- Area on the 0.25° grid 15.2 M km² probability-weighted vs 13.9 in the paper — stated in the status line, not adjusted.
- Click: Yakutsk 99.8 % continuous, −6.0 °C; Fairbanks 22 % sporadic, +0.9 °C; Oslo none. 1/1, 0 page errors.
- Surface runoff not connected: GRUN's figshare record states no licence; GLDAS / ERA5 need accounts.

## P2.5 close (2027-01-01 ~05:40 PT): four items BLOCKED, with reasons
- Surface runoff: GRUN states no licence; GLDAS / ERA5 need accounts; GRDC fields restrict commercial use.
- Erosion risk: ESDAC GloSEM needs a data request form; ESDAC was temporarily unavailable, licence not re-read.
- Water resource change: would be a third GRACE binding; distinct trend needs Earthdata (JPL) or GFZ (unreachable).
- Biodiversity richness: GBIF facets cap at 1,000 species per request (measured: 1,001 entries for a 10° cell);
  per-cell counts need a GBIF download (account); IUCN / BiodiversityMapping are non-commercial.
- P2.5 connected 11 items (CO₂, glaciers, temperature at depth, oxygen, forest, species, Living Earth plates,
  precipitation anomaly, reefs, pH, permafrost). Owner options are in ledger.json `blocker`.
