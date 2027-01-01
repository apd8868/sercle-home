# P6.1 all-control sweep (EARTH-PRO-001), 2027-01-01 12:27–13:45 PT — headless Chromium, software rendering (simulation)
Every control on the 12 Panorae pages (main nav, left toolbar, right panel, layer toggles, selects, sliders, inputs,
dialog buttons) in both documents (shell and globe frame) is enumerated, activated and put back; a control that
appears only after another one is switched on (tool buttons, export, save version, replay, onboarding choices) is
activated too. The effect is recorded from the DOM, URL, dialogs and downloads; page errors and failed requests are
counted per control. Table: buttons-sweep.csv (page, parent, control, type, normal/disabled/hidden state, effect).

| Result | Count |
|---|---|
| control records (12 pages, incl. hidden ones) | 2,814 |
| activated with an effect recorded | 778 (176 of them dynamic children) |
| disabled, with a reason in the tooltip | 60 |
| external links (recorded, not followed: sercle.com, cesium.com) | 24 |
| page errors | **0** |
| exceptions while activating | **0** |
| controls without an accessible name | 0 after b16ca44 (was 1 per globe page: the engine logo link) |

"No visible change" (13): the fullscreen button (changes only window state; it reports "Full screen unavailable" if
the browser refuses; checked for real in P6.2) and the tab of the page already open. One "not present" record is a
saved project version that exists only after a save in the same run (expected).

Failed requests (2,233): 2,089 are tile loads cancelled when a control navigates away (the "交互地球" link opens the
globe alone) and the rest follow camera changes (fullscreen resize, zoom, fly to a place). A direct probe found a real
network issue behind some of them: from this host, tiles.maps.eox.at, earthquake.usgs.gov and services.swpc.noaa.gov
fail about a third of TLS handshakes (curl error 35) while github.com, ncei.noaa.gov, GIBS and google.com never do.
- Base imagery (EOX) already retries with backoff (EarthSurface.reliable); event feeds retry after 60 s.
- Space Weather values had no retry: one dropped request left a value "unavailable" until the next 5-min poll.
  Fixed: SWPC requests retry twice (2 s, 6 s) on a dropped connection or 5xx; 4xx and timeouts are not retried.
  swpcretry.mjs: 2 dropped requests -> observed Kp shown; 3 -> "unavailable" (honest); old code with 1 drop ->
  "unavailable". Space Weather suite 10/10.

Fixed during the sweep: empty point-query panel (1a37a25), Research Lab buttons that did nothing (47007d0), engine
logo link without a name (b16ca44), SWPC retry (this commit). The sweep harness itself was corrected five times
(stable keys, language switch last, panel restore, view-switch reload with the saved workbench cleared in the test
profile, valid dates); those were test faults, not product faults.
