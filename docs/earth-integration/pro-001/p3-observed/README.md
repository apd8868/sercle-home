# P3.2 Observed present joined to projections (EARTH-PRO-001 phase 3, 2027-01-01 ~08:24 PT)
Future Earth page, "Temperature anomaly" layer (left toolbar, Scenario outputs): the AR6 scenario chart now also
draws the observed global temperature record (white dashed, legend in the chart), on the same 1850–1900 baseline as
the AR6 SPM.8 projections, and the status row reports the latest year and the 2011–2020 mean.
- Source: NOAA GlobalTemp via NCEI Climate at a Glance (global land and ocean, annual, 1850–2025; US Government,
  public domain), retrieved 2027-01-01 (nga.csv). Published vs 1901–2000; build_obs.py subtracts its own 1850–1900
  mean (−0.172 °C) — a rebasing of the whole series, no value is adjusted individually.
- Result: 2025 +1.29 °C, 2024 +1.43 °C, 2011–2020 mean +1.01 °C vs 1850–1900; AR6 assessed 2011–2020 +1.09 °C
  (0.95–1.20) from several datasets, so NOAA alone is inside the range and the status says so. 1995–2014: NOAA +0.74
  vs AR6 +0.85 (single dataset vs assessment; shown as is).
- Bundled snapshot (annual series, updated yearly); no CSP change.
- fut.json 24/24 (new check: values, dashed line, status text), 0 page errors (headless simulation).
