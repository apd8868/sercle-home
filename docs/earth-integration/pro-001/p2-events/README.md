# P2.4a Global events: severe weather, official alerts, tsunamis (headless simulation, 2027-01-01 ~03:10 PT)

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

## P2.4b Wind gusts and weather fronts → BLOCKED (2027-01-01 ~03:20 PT)
- Wind gusts: the GFS gust field exists on UCAR THREDDS (`Wind_speed_gust_surface`, checked: 69 KB NetCDF3 at 2°), but
  THREDDS sends no CORS header and the PacIOOS ERDDAP GFS dataset has no gust variable. The approved upper-wind relay
  is scoped to fixed u/v isobaric queries by level and grid, so adding a gust query needs Owner approval.
- Weather fronts: the WPC coded surface bulletin (three URLs checked) sends no CORS header. A computed thermal front
  parameter from GFS 2 m temperature (approved ERDDAP host, land mask from Natural Earth 110m, ridge thinning) was
  built and tested, then withdrawn on quality: over the ocean it misses the analysed Atlantic cold front and leaves
  mostly polar noise. Nothing of it is in the candidate; the record (code, screenshots) is kept in
  earth-ae-tasks/pro-001/events/fronts-attempt. Owner options: a fixed WPC bulletin relay, or 850 hPa T/RH in the GFS relay.

## P2.4c Event filters: confirmed, archived, risk outlook (2027-01-01 ~03:35 PT, headless simulation)
- `earth-runtime/assets/js/pages/earth-eventfilters.js`. CSP: exact host `https://mapservices.weather.noaa.gov` added
  (ArcGIS REST, CORS for the site origin). USGS and EONET hosts were already allowed.
- The three buttons used to open the shared events panel ("Forecasts" showed "No event feed connected" with a link to
  the weather maps). They are now separate globe layers:
  - Confirmed reports: USGS M4.5+ (7 days) with status "reviewed" (79 of 79 at test time) + EONET events closed in 30 days (559).
  - Archived events: USGS FDSN query with a From / To / Min M panel (default past 365 days, M6+: 139 events) + EONET
    closed events in the range (up to 500). Check: March 2011, M7+ → 4 events (M7.3 foreshock, M9.1 Tohoku, M7.9, M7.7).
  - Forecasts / risk outlooks: NOAA SPC convective outlook, day 1/2/3 selector, polygons in SPC colours; US only.
    New kind tag "Official forecast / 官方预报" (SPC outlooks are forecaster products, not model output).
- Fixed in testing: a date change while the first archive load was running was dropped (now queued); EONET range
  query capped at 500 with a 20 s timeout and reported as unavailable if it fails.
- Global-events test 6/6, 0 page errors (cand.json, confirmed/archive/outlook screenshots).
