# P2.7 Future Earth (EARTH-PRO-001)

## P2.7a AR6 scenarios and outputs (2027-01-01 ~06:48 PT)
- Data: IPCC AR6 WGI Figure SPM.8 (CEDA catalogue 98af2184e13e4b91893ab72f301790db, CC BY 4.0), 21 CSVs →
  `assets/data/earth/future-ar6.json` (build_ar6.py). Temperature vs 1850–1900, sea level vs 1900, September Arctic
  sea-ice area, ocean surface pH; 5–95 % / 17–83 % / low-confidence values as published.
- Future Earth now opens the globe runtime (bridge page defaults: SSP2-4.5 + Temperature anomaly).
- Five scenario layers (own status each) and four output layers (own chart each: temperature, sea level, ice,
  uncertainty bands). Projection-year slider 2015–2100; values outside a series show "unavailable" (sea ice at 2100).
- Checks: SSP2-4.5 2099 GSAT mean 2.748 °C equals the file; GMSL 2100 SSP5-8.5 +0.93 m, SSP2-4.5 +0.72 m; 2300 SSP5-8.5
  1.85–6.96 m (low confidence up to 16.36 m).
- Not yet: maps on the globe (next: regional warming maps), plate motion / future continents / ocean basins / solar
  evolution / habitability.
- fut.json 11/11, 0 page errors (headless simulation).

## P2.7b Scenario warming maps on the globe (2027-01-01 ~07:20 PT)
- AR6 WGI SPM.5 panels a2, b1–b3 (CEDA, CC BY 4.0; NetCDF3 read with scipy): CMIP6 multi-model mean annual warming at
  1, 1.5, 2 and 4 °C global warming, 1° → PNG + .i16 in `assets/data/earth/ar6/` (build_spm5.py). Check: area-weighted
  means 1.02 / 1.50 / 2.00 / 4.01 °C, matching each level.
- With Temperature anomaly on, the map scenario (newly ticked scenario, or chosen in the panel) and year give a
  temperature; the nearest published level's map is shown, not rescaled, and the panel says when the gap is > 0.25 °C.
  Click query: local warming at that level.
- Fixes: map kept the old scenario after a new one was ticked (now follows the newly ticked one); overlapping redraws
  duplicated panel content (now built off-screen, newest redraw wins).
- fut.json 15/15, 0 page errors (headless simulation).
