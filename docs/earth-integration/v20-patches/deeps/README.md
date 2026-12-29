# Measured deepest points (2026-12-29)

Panorae page: /earth-runtime/ location query panel, new row "Measured deepest point depth" (7 languages), shown within
1.5 km of a listed deep beside the grid depth rows (NCEI DEM, GMRT), never instead of them; left toolbar unchanged.

Source: Bongiovanni, C., Stewart, H.A. & Jamieson, A.J. (2022) High-resolution multibeam sonar bathymetry of the deepest
place in each ocean. Geoscience Data Journal 9:108-123, doi 10.1002/gdj3.122, CC BY 4.0. Read 2026-12-29 from the open
copy at https://nora.nerc.ac.uk/id/eprint/530930 (NERC Open Research Archive). The publisher's copy returns 403 to
scripts and was not used. Table 1: 8 deeps, calibrated Kongsberg EM 124 depth +/- uncertainty, coordinates to 0.001 deg.
- `deeps.json.py` writes assets/data/earth/deeps.json from Table 1 as printed; `apply_deeps.py` adds the fetch, the
  nearDeep lookup (same 1.5 km rule as nearSummit) and the qDeep / qDeepNote locale keys.
- Independent check `gmrt-check.mjs` / `gmrt-check.json`: GMRT PointServer at the 8 coordinates differs by -22..+9 m from
  the paper for 7 deeps (Challenger Deep 0 m); Horizon Deep -52 m (GMRT shallower there). Paper values kept.
- Headless (local simulation, production page, routed files, V20-patched copy): Challenger Deep en "10,924 +/- 15 m" and
  zh "实测最深点深度", pick error 0 km; 1.6 km away no row; NCEI grid 10,530 m, GMRT 10,924 m; 0 page errors.
- Not the deepest in GEBCO terms for every trench; only these 8 expedition points. Other deeps need a source of the same
  kind (published measured depth with coordinate and uncertainty).
