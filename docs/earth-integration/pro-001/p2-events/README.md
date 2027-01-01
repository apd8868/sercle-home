# P2.4a Global events: severe weather, official alerts, tsunamis (headless simulation, 2027-01-01 ~03:15 PT)

- `earth-runtime/assets/js/pages/earth-alerts.js`. CSP: exact hosts `https://api.weather.gov` and `https://www.gdacs.org`
  added to runtime connect-src (both send CORS *, no key).
- Severe weather → US NWS active alerts: 537 active at test time; 71 issued with polygons are drawn by CAP severity,
  466 zone-based alerts are counted in the status line but not drawn. Labelled "United States only".
- Official alerts → GDACS current events (100: 0 red, 4 orange, 96 green), points by alert level.
- Tsunamis → the NOAA NCEI engine from P2.3 (same data as Geology).
- Shared buttons split: "Severe weather" and "Official alerts" used to both open the same events panel ('alerts');
  they are now separate globe layers. New kind tag "Official alert (live) / 官方预警（实时）".
- Click rows: NWS alerts covering the point; nearest GDACS event within 300 km. 3/3 pass, 0 page errors.
- Test fix: the GDACS row pattern also matched the new kind tag on the severe-weather row; anchored.
Page: Global events; toolbar: left layer panel, right data-status panel, globe click query.
