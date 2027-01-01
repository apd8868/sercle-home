# P3.1 Regional CMIP6 projections (EARTH-PRO-001 phase 3, 2027-01-01 ~08:35 PT)
Future Earth page, left toolbar "Scenario outputs": two new layers with their own keys, maps, charts and status rows:
Regional temperature change (CMIP6) and Regional precipitation change (CMIP6). Added to the catalog; recorded in the
ledger as phase-3 additions outside the 210-item baseline.
- Data: IPCC WGI AR6 Atlas repository, regionally aggregated CMIP6 monthly means (58 AR6 reference regions + world,
  land+sea), one run per model: temperature 35 historical / 32·34·30·34 SSP models; precipitation 34 / 31·32·28·33.
  W5E5 v1.0 observations 1979–2016. CC BY 4.0 under the CMIP6 terms of use (ATLAS-LICENSE.md). No network access at
  run time; no CSP change.
- build_regional.py: per-model anomaly vs 1995–2014 (°C; % for precipitation), then ensemble percentiles: annual
  10/50/90 (1850–2014 historical, 2015–2100 per SSP) and 20-year period 5/17/50/83/95 with model agreement on sign;
  1995–2014 model-median climate vs W5E5 gives the model bias.
- Model, baseline, range and uncertainty are all shown: model counts, the 1995–2014 baseline, likely (17–83 %) and
  very likely (5–95 %) ranges, agreement, and bias. Labelled as raw CMIP6 spread, not the AR6 assessed range: world
  SSP2-4.5 2081–2100 median +2.11 °C vs assessed +1.8 °C (SPM.8, shown in the scenario chart).
- Checks: Mediterranean SSP2-4.5 2081–2100 +2.22 °C (likely +1.89 to +2.98), SSP5-8.5 precipitation −19.0 %, model
  bias −0.12 °C; point in polygon across the dateline and both poles.
- Fixed during testing: (1) the binary file was concatenated percentile-first across blocks, so the annual chart was
  wrong while the period table (computed separately) was right; now block-major, with a consistency test (annual
  medians vs period median, 2014→2015 continuity, baseline mean ≈ 0). (2) The panel overlapped the AR6 scenario
  panel; moved to the right and made opaque.
- reg.json 8/8, 0 page errors (headless simulation).
