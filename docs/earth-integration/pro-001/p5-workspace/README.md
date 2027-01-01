# Phase 5 research workspace (EARTH-PRO-001, 2027-01-01 ~10:15 PT)
Research Lab page, left toolbar, new group "Workspace / 研究工作区": seven separate toggles, each with its own status
line (no shared button): Point profile, Earthquake depth section, Atmospheric profile, Statistics and anomalies,
Region grid and raster calculation, Export, Research project. They work on the Research Lab study points; with any
of them on, a globe click adds a point (and the points are drawn) instead of opening the point query.
Libraries (new, in earth-runtime/assets/js/pages): earth-analysis.js, earth-export.js, earth-projects.js,
earth-workspace.js. No new hosts: USGS and NCEI were already in connect-src.
Verification (all headless simulation):
- verify-exporters.txt 7/7: files read back by PIL (GeoTIFF), SciPy (NetCDF-3), zipfile (KMZ), ElementTree (KML),
  csv (RFC 4180), json.
- verify-analysis.txt 10/10: statistics, Pearson/Spearman, OLS, t quantile, bilinear sampling, registration,
  area-weighted means compared with NumPy/SciPy.
- e2e.json 14/14: a full study on a line across the Japan Trench (38°N 140°E → 146°E): point profile (−3,754 m,
  slope 12°), 3,474 USGS hypocentres showing the westward-dipping slab (142 deep events under Honshu, 0 on the
  Pacific side), Akita radiosonde 545 km away, 20 × 5 region grid with slope and 0–100 m stratification, NASA POWER
  statistics (trend +0.36 °C/decade, 95 % 0.13–0.60, effective n 16.6), 30 export files, a real browser download,
  project save → restore → replay identical, second save appends v2, Sercle Account adapter reserved and
  unavailable, all off, 0 page errors.
- verify-study-files.txt 11/11: the study's exported files read back independently (GeoTIFF = NetCDF elevation;
  stratification in the NetCDF equals surface − 100 m exactly).
Fixes found by the study test: a line along one parallel produced a 0.04°-tall "region" (now padded to a quarter of
the long side, stated in the panel); repeated renders logged duplicate workflow steps (now deduplicated).
Limits stated in the UI: USGS query capped at 4,000 events (largest first); WOA is 1° nearest-cell; radiosonde
station distance shown; projects live in this browser only.
