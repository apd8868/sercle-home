# P2.6 Earth history (headless simulation)

## P2.6a Plate reconstructions and the geological time scale (2027-01-01 ~06:00 PT)
- Earth History is now a globe page (bridge `pages`), default layer Ancient continents.
- `earth-runtime/assets/js/pages/earth-history.js`:
  - GPlates Web Service (gws.gplates.org, CORS *; CSP: exact host added), plate model MERDITH2021 (Merdith et al.
    2021, 0–1000 Ma, CC BY 4.0): `paleocoast` reconstructed coastlines, `paleoplates` reconstructed boundaries by type.
  - Geological time panel: 0–1000 Ma slider (5 Myr), names eon › era › period › epoch at that time.
  - Eons and eras (`ics:<name>`): interval card (boundaries, duration, subdivisions); moves the time into the interval
    when it lies within 1000 Ma (Mesozoic → 160 Ma); Hadean/Archean say they are older than the reconstruction limit.
  - Click row: where the clicked present-day point was at that time (reconstruct_points): Sydney at 160 Ma → 73.1S 124.6E.
- Time scale: `assets/data/earth/ics.json` from Macrostrat timescale 11 (CC BY 4.0, ICS chart ages), build_ics.py.
- Fixes found by the test:
  - Cesium polygon geometry on reconstructed polygons stopped the globe rendering (globe vanished, no error) →
    coastlines are painted on a 4096×2048 canvas and shown as one image layer.
  - Page defaults were matched against relabelled names (Ancient continents never ticked) → matched on catalog label.
  - Data panel listed earthquakes / EONET / wind / clouds / rain on every page even when off (also on Space weather) →
    core-engine status lines only listed while one of their layers is on this page.
  - A panel update after the page closed threw "reading 'querySelector'" → guarded.
- hist.json 9/9, 0 page errors. Pages: Earth history, Global events (data panel check).

## P2.6b Fossils and extinction events (2027-01-01 ~06:20 PT)
- Layer `fossils` (Earth history): PBDB collection clusters (colls/summary level 2, animals and plants, age mostly
  within ±5 Myr), live; present-day coordinates reconstructed with GPlates MERDITH2021 (POST, 999.99 = not on a plate),
  so fossils sit on the drawn continents. CSP: exact host https://paleobiodb.org.
- Diversity panel: PBDB marine animal genera sampled per stage (snapshot `pbdb-diversity.json`, 98 stages; raw
  response kept here), step curve, big five extinctions at the ICS boundary after each, marker at the current time.
- 65 Ma: 542 clusters (10,400 collections, 78,423 occurrences), 18 not on a plate; panel: Danian 1,373 genera, End-Cretaceous.
- Fixes: first version listed 300 occurrences in taxonomic order (all molluscs, one region) → clusters; diversity drew
  unsorted stages (zigzag) → sorted; point query now returns null instead of 999.99 off-plate.
- hist.json 11/11, 0 page errors.
