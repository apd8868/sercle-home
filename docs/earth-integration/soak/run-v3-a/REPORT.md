# Production 24 h stability run: run-v3-a

- **Test type:** simulated test, headless Chromium on the development computer, real GPU. It is not a real-device test.
- **Site:** https://panorae.sercle.com/ (Panorae V20 as deployed).
- **Renderer:** ANGLE (NVIDIA, NVIDIA GeForce RTX 5090 (0x00002B85) Direct3D11 vs_5_0 ps_5_0, D3D11).
- **Launched by:** Task Scheduler: Sercle-Earth-Soak-v3.
- **Samples:** 1440 minutes, from 2026-12-25T09:39:53.365Z to 2026-12-26T09:38:53.225Z.

## 1. 3D engine health, checked every minute

| Check | Minutes |
|---|---|
| Earth frame missing | 1 |
| Readout failed | 1 |
| WebGL context lost (event count > 0) | 0 |
| Basic-globe fallback (engine not native, or status engineFallback/engineContextLost) | 0 |
| Fatal or action errors | 1 |
| Earth iframe reloads (mode switches and event centre replace the iframe by design) | 4 |

- **Frame rate, uncontended minutes in the 3D view:** median 60. Minutes below 30 fps: 4.
- **Contended minutes** (host CPU ≥ 90 %, other platforms): 69. Kept apart from the figures above.

## 2. Memory: browser, page and GPU kept separate

Each row is the globe view at the same point of every 80-minute cycle (minute 14 + 80k). Mode changes load a fresh Earth page, so each segment starts its own warm-up.

| Minute | Mode | Browser main MB | Renderer (page) MB | JS heap MB | WebGL buffers MB | WebGL textures MB | GPU process MB | Dedicated VRAM MB | Host CPU % |
|---|---|---|---|---|---|---|---|---|---|
| 14 | Explore | 38 | 581 | 158 | 54 | 95 | 767 | 405 | 47 |
| 94 | Explore | 56 | 1574 | 344 | 290 | 86 | 1274 | 641 | 24 |
| 174 | Explore | 75 | 1455 | 362 | 280 | 96 | 1202 | 569 | 23 |
| 254 | Explore | 94 | 1539 | 392 | 344 | 121 | 1437 | 700 | 30 |
| 334 | Explore | 113 | 1470 | 360 | 279 | 107 | 1425 | 715 | 42 |
| 414 | Explore | 133 | 1502 | 398 | 365 | 122 | 1580 | 798 | 23 |
| 494 | Learn | 157 | 1038 | 220 | 154 | 86 | 902 | 416 | 23 |
| 574 | Learn | 174 | 1504 | 352 | 279 | 83 | 1195 | 531 | 20 |
| 654 | Learn | 192 | 1489 | 365 | 285 | 90 | 1410 | 699 | 22 |
| 734 | Learn | 212 | 1588 | 370 | 344 | 119 | 1502 | 720 | 48 |
| 814 | Learn | 232 | 1562 | 376 | 344 | 109 | 1489 | 705 | 25 |
| 894 | Learn | 251 | 1659 | 375 | 344 | 120 | 1616 | 773 | 16 |
| 974 | Research | 274 | 1144 | 241 | 196 | 89 | 1250 | 619 | 65 |
| 1054 | Research | 319 | 1584 | 384 | 357 | 94 | 1416 | 581 | 60 |
| 1134 | Research | 421 | 1688 | 404 | 350 | 95 | 1658 | 742 | 23 |
| 1214 | Research | 467 | 1689 | 411 | 328 | 114 | 1410 | 564 | 77 |
| 1294 | Research | 517 | 1693 | 425 | 366 | 133 | 1623 | 710 | 100 (contended) |
| 1374 | Research | 593 | 1737 | 426 | 351 | 119 | 1737 | 779 | 36 |

Change per hour, from the second cycle of each segment to its last (warm-up left out):

| Segment | Browser main | Renderer (page) | JS heap | WebGL buffers | GPU process | Dedicated VRAM |
|---|---|---|---|---|---|---|
| Explore | 14.4 | -13.5 | 10.1 | 14.1 | 57.4 | 29.4 |
| Learn | 14.4 | 29.1 | 4.3 | 12.2 | 78.9 | 45.4 |
| Research | 51.4 | 28.7 | 7.9 | -1.1 | 60.2 | 37.1 |
| Whole run | 24.5 | | | | | |

## 3. External requests (scripted outage minutes left out)

| Host | Requests | Network failures | HTTP 5xx | HTTP 4xx | Failure % | Minutes with failures | Reasons |
|---|---|---|---|---|---|---|---|
| tiles.maps.eox.at | 6693 | 714 | 0 | 0 | 10.67 | 48 | ERR_CONNECTION_RESET 714 |
| wms.gebco.net | 406 | 71 | 0 | 0 | 17.49 | 4 | ERR_NAME_NOT_RESOLVED 52, ERR_CONNECTION_REFUSED 18, ERR_EMPTY_RESPONSE 1 |
| eonet.gsfc.nasa.gov | 297 | 12 | 0 | 0 | 4.04 | 6 | ERR_INTERNET_DISCONNECTED 12 |
| cyberjapandata.gsi.go.jp | 1410 | 12 | 0 | 0 | 0.85 | 2 | ERR_CONNECTION_RESET 12 |
| earthquake.usgs.gov | 1372 | 9 | 0 | 0 | 0.66 | 9 | ERR_CONNECTION_RESET 3, ERR_INTERNET_DISCONNECTED 6 |
| pae-paha.pacioos.hawaii.edu | 356 | 5 | 0 | 0 | 1.40 | 3 | ERR_INTERNET_DISCONNECTED 5 |
| gibs.earthdata.nasa.gov | 17163 | 1 | 0 | 1 | 0.01 | 1 | ERR_FAILED 1 |
| panorae.sercle.com | 5440 | 0 | 0 | 0 | 0.00 | 0 |  |
| s3.amazonaws.com | 16295 | 0 | 0 | 0 | 0.00 | 0 |  |
| view.eumetsat.int | 268 | 0 | 0 | 0 | 0.00 | 0 |  |
| tiles.openfreemap.org | 384 | 0 | 0 | 0 | 0.00 | 0 |  |
| assets.cms.plateau.reearth.io | 3664 | 0 | 0 | 0 | 0.00 | 0 |  |
| mapapi.hkmapservice.gov.hk | 1092 | 0 | 0 | 0 | 0.00 | 0 |  |

Recovery after unscripted failures, measured as seconds to the next success from that host:

- tiles.maps.eox.at: 35 episodes, median 2 s, longest 1811 s. The longest gap can be a period with no demand rather than an outage.
- earthquake.usgs.gov: 3 episodes, median 60 s, longest 60 s. The longest gap can be a period with no demand rather than an outage.
- cyberjapandata.gsi.go.jp: 2 episodes, median 1 s, longest 1 s. The longest gap can be a period with no demand rather than an outage.
- gibs.earthdata.nasa.gov: 1 episodes, median 0 s, longest 0 s. The longest gap can be a period with no demand rather than an outage.
- wms.gebco.net: 3 episodes, median 60 s, longest 3600 s. The longest gap can be a period with no demand rather than an outage.
- pae-paha.pacioos.hawaii.edu: 1 episodes, median 27 s, longest 27 s. The longest gap can be a period with no demand rather than an outage.

After each scripted 10-minute offline window, minutes until the first success per host (only hosts the view asks again):

- Window ending at minute 130: s3.amazonaws.com 0, gibs.earthdata.nasa.gov 0, tiles.maps.eox.at 0, pae-paha.pacioos.hawaii.edu 0, view.eumetsat.int 1, eonet.gsfc.nasa.gov 1, earthquake.usgs.gov 2, panorae.sercle.com 10, tiles.openfreemap.org 10, assets.cms.plateau.reearth.io 10, cyberjapandata.gsi.go.jp 11
- Window ending at minute 370: s3.amazonaws.com 0, gibs.earthdata.nasa.gov 0, tiles.maps.eox.at 0, tiles.openfreemap.org 0, pae-paha.pacioos.hawaii.edu 1, view.eumetsat.int 1, earthquake.usgs.gov 1, eonet.gsfc.nasa.gov 1, assets.cms.plateau.reearth.io 10, panorae.sercle.com 11, cyberjapandata.gsi.go.jp 11
- Window ending at minute 610: s3.amazonaws.com 0, gibs.earthdata.nasa.gov 0, tiles.maps.eox.at 0, pae-paha.pacioos.hawaii.edu 1, earthquake.usgs.gov 1, view.eumetsat.int 1, eonet.gsfc.nasa.gov 1, panorae.sercle.com 10, assets.cms.plateau.reearth.io 10, cyberjapandata.gsi.go.jp 11
- Window ending at minute 850: s3.amazonaws.com 0, gibs.earthdata.nasa.gov 0, tiles.maps.eox.at 0, tiles.openfreemap.org 0, pae-paha.pacioos.hawaii.edu 1, view.eumetsat.int 1, eonet.gsfc.nasa.gov 1, earthquake.usgs.gov 1, panorae.sercle.com 10, assets.cms.plateau.reearth.io 10, cyberjapandata.gsi.go.jp 11
- Window ending at minute 1090: s3.amazonaws.com 0, gibs.earthdata.nasa.gov 0, tiles.maps.eox.at 0, pae-paha.pacioos.hawaii.edu 1, view.eumetsat.int 1, earthquake.usgs.gov 1, eonet.gsfc.nasa.gov 1, panorae.sercle.com 10, assets.cms.plateau.reearth.io 10, cyberjapandata.gsi.go.jp 11
- Window ending at minute 1330: s3.amazonaws.com 0, panorae.sercle.com 0, gibs.earthdata.nasa.gov 0, tiles.maps.eox.at 0, pae-paha.pacioos.hawaii.edu 1, eonet.gsfc.nasa.gov 1, view.eumetsat.int 1, earthquake.usgs.gov 2, assets.cms.plateau.reearth.io 10, cyberjapandata.gsi.go.jp 11

## 4. Scenario actions

- View changes: 143.
- Street map ↔ 3D: 12 switches to street map, 12 back to 3D.
- Toolbar stress rounds: 24 (layers toggled per round: 5 / 22).
- Mode and event steps: 3.

Known gap: recovery timers leave out scripted outages by design.
