# P4.2 Named seafloor features (EARTH-PRO-001 phase 4, 2027-01-01 ~09:35 PT)
Oceans page, left toolbar "Ocean structure": new layer Undersea feature names (GEBCO), own key `seafeatures`, data
kind "Reference data (static)". Recorded as a phase-4 addition outside the 210-item baseline.
- Source: IHO-IOC GEBCO Gazetteer of Undersea Feature Names, served by NOAA NCEI for the IHO DCDB (ArcGIS
  FeatureServer Undersea_Features: point, line and polygon layers). GEBCO asks only for the citation
  "IHO-IOC GEBCO Gazetteer of Undersea Feature Names, www.gebco.net"; no commercial restriction found. Bundled
  snapshot (build_seafeat.py, 646 KB): 5,477 features, 83 generic types (1,555 seamounts, 419 ridges, 277 basins,
  39 trenches, 157 fracture zones …) with GEBCO feature ids. No CSP change.
- Display: outlines/lines coloured by class (trench/fracture, ridge/rise, basin/plain, seamount/hill,
  canyon/channel); each feature and its label appear below a camera height that grows with its real extent; labels
  are hidden when their anchor is behind the limb and placed without overlap, trenches/basins/ridges first. Names
  and positions exactly as published.
- Click query: containing polygon(s) (smallest first) and the nearest named line/point within 60 km, with GEBCO id.
  Challenger Deep area -> Mariana Trench (id 1870), 6 km.
- Tuning during testing (display only): Mariana Trench was crowded out by larger neighbours (placement priority by
  class added); regional views showed only 2 labels (thresholds 1.2/1.8 -> 3/3.5 Mm); all outlines were drawn at
  every zoom (now follow the same size rule as labels).
- sf.json 6/6 with an independent audit of shown labels (pairwise overlaps 0, behind the limb 0), 0 page errors
  (headless simulation).
