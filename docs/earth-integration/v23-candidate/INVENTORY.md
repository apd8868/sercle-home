# Earth R&D inventory against Panorae V23 (2026-12-28 13:20 PT, PANORAE-V23-FULL-INTEGRATION-001)

Sources: repository apd8868/sercle-home (git, read 13:10), V23 deployed files (read-only snapshot 12:44), Earth ledger.

## Branches

| Branch | State vs the R&D branch | V23 action |
|---|---|---|
| earth/globe-street-viewport-20261221 (PR #67, 158 commits ahead of main) | the R&D line | all of it to 6ce980f is in V23; e49b451, 2e329de, 5e7b95d are the V23 candidate (README.md) |
| earth/native-cesium-20261221 (PR #65) | 0 commits not in the R&D branch | none (contained) |
| earth/geography-language-20261221 | 9 early explorer files (2026-12-21), superseded by the R&D branch versions | none |
| feat/sercle-home-live-earth-20261220, website/living-earth-20261221 | Sercle homepage hero and an early Living Earth prototype | none: sercle.com website, not Panorae (other platform mainline) |

## Panorae V23 modules and Earth runtime layers

V23 earth-bridge.js connects catalog entries to the Earth runtime layers (buildings, clouds, currents, daynight,
depthsource, earthquakes, labels, lightning, metar, ocean, rain, roads, seafloor, snow, storms, terrain, tides,
volcanoes, waves, weathermap, wind) and adds an "Earth tools" section per module.

| V23 module | Earth layers connected in V23 | Status |
|---|---|---|
| Global Events | earthquakes, volcanoes, storms, lightning, labels, wind, buildings, roads | observed (USGS, Smithsonian/EONET, GOES GLM / MTG LI) |
| Living Earth | all 21 layers | observed / analysis / forecast as labelled per row |
| Weather | wind (10 m + 6 levels), clouds, rain, snow, temperature, pressure, humidity, visibility, labels | GFS forecast, IMERG observed, satellite observed, METAR observed |
| Oceans | currents, depth sources, labels, plus catalog entries bound to SST, waves, tides, seafloor | AOML analysis, MUR analysis, WW3 forecast, CO-OPS/UHSLC observed, GEBCO/GMRT measured |
| Geology | earthquakes, volcanoes, landslides, depth sources, labels | observed; plate boundaries: no Earth runtime layer |
| Climate & Cryosphere | sea ice, labels | MUR analysis |
| Land & Water | contours 250 m, rivers/lakes (labels), floods, seafloor, depth sources, 3D buildings, roads | DEM grid, Natural Earth, EONET |
| Research Lab | all 21 layers | as above |
| Biosphere, Earth History, Future Earth, Space Weather | none | scientific preview pages; no Earth runtime data behind them |

Query panel (every module that opens the Earth runtime): elevation/depth with source, surveyed summit heights, GMRT
depth, nearby named feature (undersea, peaks, lakes, rivers, ranges, land regions, canyons, coasts; islands and
undersea-on-land in the candidate), weather/ocean rows with observed/analysis/forecast labels.

## Not available (no change proposed)

- Plate boundaries, biosphere, space weather, history/future simulation as Earth layers: no Earth runtime layer or
  approved data source exists; a new source would need checking under the free-data/no-key rules first.
- China / UK high-resolution imagery: Tianditu needs a key (not allowed); UK aerial coverage is project by project
  (V20-FEATURE-AUDIT.md). The global 10 m layer stays.

## Pending (browser, host CPU 68-99 % at 12:46-13:05 PT)

Page-by-page control test on V23 and the candidate (`ui-crawl.mjs`): every module, sub tab, science tab, control,
nested dialog and return path; building rendering, street-map icons, fullscreen and failure recovery, wind sync,
seafloor transparency, research data. Not run yet; results will be reported separately as local headless (simulated).
