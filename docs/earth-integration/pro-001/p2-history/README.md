# P2.6 Earth history (headless simulation)

## P2.6a Plate reconstructions and the geological time scale (2027-01-01 ~06:20 PT)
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
