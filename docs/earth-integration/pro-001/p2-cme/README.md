# CME — space-weather-solaractivity-2 (EARTH-PRO-001, 2027-01-01 ~07:43 PT)
Previously left undone because NASA DONKI via api.nasa.gov needs an API key (and kauai.ccmc.gsfc.nasa.gov is
unreachable from here). Now connected with two keyless sources, shown separately and labelled:
- Forecast at Earth (live): NOAA SWPC WSA-Enlil time series (services.swpc.noaa.gov, already in the CSP; public
  domain). CME arrival = model 'cloud' tracer above 1 %. Model forecast, not a measurement.
- Observed CMEs: SOHO/LASCO CME catalog, CDAW Data Center (NASA, The Catholic University of America, NRL; SOHO is
  ESA-NASA). build_cme.py turns the monthly UNIVERSAL_ver2 text lists (2025-11..2026-08, the last published) into
  assets/data/earth/cme-cdaw.json: 1,490 CMEs, 44 full halos, fastest 1,842 km/s on 2026-01-18. The catalog lags
  by months (stated in the panel).
- No CSP change and no new relay. Own key `cme`, separate from the flare and X-ray layers.
- cme.json 5/5, 0 page errors (headless simulation). The live Enlil run (2026-12-29..2027-01-05) had no CME (peak
  tracer 0.2 %), so the arrival-window logic was checked with a synthetic unit series (labelled as such).
