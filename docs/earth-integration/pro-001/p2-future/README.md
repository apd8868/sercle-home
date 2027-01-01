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

## P2.7b Scenario warming maps on the globe (2027-01-01 ~07:00 PT)
- AR6 WGI SPM.5 panels a2, b1–b3 (CEDA, CC BY 4.0; NetCDF3 read with scipy): CMIP6 multi-model mean annual warming at
  1, 1.5, 2 and 4 °C global warming, 1° → PNG + .i16 in `assets/data/earth/ar6/` (build_spm5.py). Check: area-weighted
  means 1.02 / 1.50 / 2.00 / 4.01 °C, matching each level.
- With Temperature anomaly on, the map scenario (newly ticked scenario, or chosen in the panel) and year give a
  temperature; the nearest published level's map is shown, not rescaled, and the panel says when the gap is > 0.25 °C.
  Click query: local warming at that level.
- Fixes: map kept the old scenario after a new one was ticked (now follows the newly ticked one); overlapping redraws
  duplicated panel content (now built off-screen, newest redraw wins).
- fut.json 15/15, 0 page errors (headless simulation).

## P2.7c Plate motion and ocean basins (2027-01-01 ~07:12 PT)
- Plate motion: present-day velocities from the MULLER2019 model (Müller et al. 2019, CC BY 4.0) via the GPlates Web
  Service (already an allowed host), 1° grid snapshot → `geo-future/plates-vel.i32`. MERDITH2021 was checked first and
  rejected for this: at 0 Ma every plate drifts ~35–50 mm/yr north (Eurasia 53 mm/yr N), unlike GPS. MULLER2019:
  Australia 66.5 mm/yr N27°E, Pacific 73 mm/yr WNW, Eurasia 24 mm/yr NE. Arrows = 5 Myr displacement at today's rate.
  Plate names: MULLER2019 feature names plus the EarthByte ID convention for the 8 major plates; else the ID.
- Ocean basins: Seton et al. 2020 ocean floor age + full spreading rate (Zenodo 6782543, CC BY 4.0); only the two
  6′ grids and README read from the 915 MB archive by HTTP range. Mean age 64 Ma, oldest 338.7 Ma.
- Click query: plate speed/direction/name; crust age and spreading rate. fut.json 18/18, 0 page errors.

## P2.7d Solar evolution and habitability (2027-01-01 ~07:18 PT)
- `geo-future/planetary.json`: cited constants only (Gough 1981; Kopparapu et al. 2013 + erratum; Wolf & Toon 2015;
  Caldeira & Kasting 1992; Ozaki & Reinhard 2021; Sackmann et al. 1993; Schröder & Smith 2008). Curves computed in the
  browser from these; each output line names its source.
- Checks: Sun at formation 0.71× today (faint young Sun); +1.2 Gyr 1.117×; 1D moist / runaway greenhouse reached at
  +0.16 / +0.42 Gyr vs 3D moist greenhouse +1.53 Gyr — both shown, with the authors' caveat that 1D limits are conservative.
- One shared 0–2 Gyr slider; each layer has its own chart and status. fut.json 21/21, 0 page errors.

## P2.7e Future continents (2027-01-01 ~07:30 PT)
- MULLER2019 present coastlines (GPlates Web Service, 1584 polygons after 0.15° thinning) assigned to the plate under
  most of their vertices; one Euler vector per plate fitted to the present 1° velocities (94 plates, RMS misfit
  0.04 mm/yr: the model's present plates are rigid). Each polygon is rotated rigidly at today's rate; slider 0–100 Myr.
- +50 Myr: Sydney 2,870 km (its own node speed 57.7 mm/yr; my first test wrongly used Australia's 66.5 mm/yr from
  another point), Honolulu 3,486 km, London 1,174 km. Los Angeles was replaced as a probe: on the 1° grid it falls on
  the North American plate, whereas the city lies west of the San Andreas fault on the Pacific plate.
- Labelled as a kinematic extrapolation (no new rifts or subduction); published supercontinent scenarios are not bundled.
- With this every Future Earth item is connected; P2.7 complete. fut.json 23/23, 0 page errors.
