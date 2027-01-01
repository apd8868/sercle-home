# P2.0 split shared controls (headless simulation, 2027-01-01 ~01:30 PT)

| Pair | Production (V24) | Candidate |
|---|---|---|
| Rivers / Lakes and reservoirs (Land & water) | both items only toggled place names ("· 名称"); 3/5 states wrong | two layers drawn from Natural Earth 10m: river network on the ground (width by scale rank), lakes blue, reservoirs teal, alkaline lakes ochre, island holes kept; 5/5 |
| Tides / Sea level anomaly (Oceans) | one layer: anomaly box turned gauges on/off; 3/5 wrong | tide gauges and sea-level anomaly (NOAA/NESDIS altimetry, click query, no map) independent; 5/5 |
| SST / Sea ice | split in P1.10 | — |

Data: Natural Earth 10m rivers_lake_centerlines (1,454 features) and lakes (1,355), public domain, thinned to points ≥ 0.01° apart
(about 1 km), build_hydro.py. Files load only when the layer is on (rivers.json 3.5 MB, lakes.json 1.9 MB). Reference data,
not surveyed shorelines. Screenshot: great-lakes-rivers-lakes.jpg.
Page: Land & water, Oceans; toolbar: left layer panel.
