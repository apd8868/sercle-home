# P2.8 Research Lab (EARTH-PRO-001)

## P2.8a Spatial measurement and vertical cross-section (2027-01-01 ~07:30 PT)
- New runtime module earth-research.js; Research Lab now opens the globe runtime with these tools in its toolbar.
  While either tool is on, a click on the globe adds a point (hook in earth-query.js) instead of opening the query.
- Spatial measurement: geodesic distance and initial azimuth on WGS84 (Cesium EllipsoidGeodesic), area by spherical
  excess on the authalic sphere; undo / clear / close polygon / GeoJSON export. Checks: London–Paris 343.92 km;
  1°×1° equatorial square 12,364 km².
- Vertical cross-section along the same line: 64 samples by geodesic distance; elevation from the runtime terrain
  (EGM96) and WOA23 annual mean ocean temperature (10 depths), masked below the seabed. Atlantic check (40.5°N 70°W →
  36.5°N 9.5°W, 5,192 km): seabed to −5,549 m with the Mid-Atlantic Ridge, 2.2–18.6 °C.
- Fix: distances were rounded to whole km above 100 km; now two decimals (one above 1,000 km).
- rl.json 8/8, 0 page errors (headless simulation), including a real mouse click.

## P2.8b Time series, dataset comparison, uncertainty (2027-01-01 ~07:36 PT)
- CSP: runtime connect-src gains the exact host https://power.larc.nasa.gov only (NASA POWER; CORS `*`; NASA open
  data, citation requested, no use restriction). Direct browser request, no relay.
- Time series at the last clicked point: POWER monthly T2M and corrected precipitation since 1981 (MERRA-2,
  0.5° × 0.625°), OLS trends on annual means. London: 1981–2025, +0.36 °C/decade.
- Dataset comparison: bundled GPCP v2.3 (2.5°) vs POWER daily precipitation averaged to months over the 12 GPCP months
  (GPCP series accessor added to earth-gpcp.js). London: bias −0.67 mm/day, RMSD 0.81, r 0.97; scale mismatch stated.
- Uncertainty: trend 95 % interval with lag-1 autocorrelation effective n (Santer et al. 2000), London ±0.14 °C/decade
  (r1 0.09, n_eff 37.4 of 45); comparison bias ±0.30 mm/day (t, 11 df). Fit uncertainty only, stated.
- Fix: the daily request asked for 2026-09-31 (HTTP 422); now uses each month's real last day.
- rl.json 11/11, 0 page errors. With this every Research Lab item is connected; P2.8 complete.
