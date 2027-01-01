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

## P2.6b Fossils and extinction events (2027-01-01 ~06:05 PT)
- Layer `fossils` (Earth history): PBDB collection clusters (colls/summary level 2, animals and plants, age mostly
  within ±5 Myr), live; present-day coordinates reconstructed with GPlates MERDITH2021 (POST, 999.99 = not on a plate),
  so fossils sit on the drawn continents. CSP: exact host https://paleobiodb.org.
- Diversity panel: PBDB marine animal genera sampled per stage (snapshot `pbdb-diversity.json`, 98 stages; raw
  response kept here), step curve, big five extinctions at the ICS boundary after each, marker at the current time.
- 65 Ma: 542 clusters (10,400 collections, 78,423 occurrences), 18 not on a plate; panel: Danian 1,373 genera, End-Cretaceous.
- Fixes: first version listed 300 occurrences in taxonomic order (all molluscs, one region) → clusters; diversity drew
  unsorted stages (zigzag) → sorted; point query now returns null instead of 999.99 off-plate.
- hist.json 11/11, 0 page errors.

## P2.6c Paleoclimate (2027-01-01 ~06:15 PT)
- Scotese et al. 2021 paleotemperature maps (Zenodo 8238875, CC BY 4.0; 100 stage-level 1° maps, 0–540 Ma). Global mean
  (cos-latitude weighted) and 10° zonal means computed by build_paleoclimate.py → `assets/data/earth/paleoclimate.json`.
  The maps use PALEOMAP geography, so they are not drawn on the MERDITH2021 continents; a curve and zonal bars are shown.
- Checks: 0 Ma 14.31 °C; 55 Ma 24.06 °C (PETM); 250 Ma 32.86 °C (end-Permian hothouse, equator 38.7 °C, poles ~11 °C).
- The dataset's 65 Ma map gives 8.09 °C, far below 60 Ma (22.16) and 70 Ma (20.76); the accompanying PDF has no table
  to compare. Shown as published, with a note in the panel — not smoothed or removed.
- Panel placed bottom right (first placement overlapped the diversity panel). hist.json 12/12, 0 page errors.

## P2.6d Paleo sea level (2027-01-01 ~06:22 PT)
- Franziskakis et al. 2025 PANALESIS/TopoChronia sea-level summaries (Zenodo 15396265, CC BY 4.0). Only the 3.8 KB
  summary zip was read from the 1.3 GB archive, with HTTP range requests (remzip.py); dSL column → paleosealevel.json.
- v0 0–545 Ma and v1 330–550 Ma drawn as two curves; values interpolated between published ages, "unavailable" outside
  each range. Model output, not a proxy record; the model's −12 m at 0 Ma is stated in the panel.
- 250 Ma: +68 m (v1 unavailable); 400 Ma: +91 m (v1 +94 m). First test wrongly expected v1 at 250 Ma; the app was right.
- hist.json 14/14, 0 page errors.

## P2.6e Earth & Moon formation, origin of life (2027-01-01 ~06:50 PT)
- Two layers, each with its own markers, panel and status: `earthmoon` (6 dated events) and `origin` (10 events).
  Ages and ranges from cited peer-reviewed papers (one citation per event); disputed or debated evidence is labelled.
- Locality coordinates only from Wikidata P625 (CC0, one bulk request saved as wikidata-localities.json). Six
  formations have no Wikidata coordinate (Dresser, Strelley Pool, Gunflint, Francevillian not used), so they are
  listed with "no open coordinate, not on the map" — no coordinate was typed by hand.
- Markers are moved to the slider time with MERDITH2021 (the rocks predate the 1000 Ma model limit; the status says so).
- Layout: panels shortened and shifted so they clear the time panel and the globe. hist.json 17/17, 0 page errors,
  including turning Earth & Moon off (markers, panel and status removed).
- With this, every Earth history ledger item is connected; P2.6 complete.
