# P2.2 Space weather from NOAA SWPC (headless simulation, 2027-01-01 ~02:15 PT)

`earth-runtime/assets/js/pages/earth-space.js`. The space-weather page now has the globe. CSP: one exact host added to the
runtime connect-src, `https://services.swpc.noaa.gov` (open JSON, CORS *, no key, US public domain). Nothing else changed.

10/10 items pass (value with time in the data-status panel; map layer where there is one), see cand.json:
| Item | Source | Shown as |
|---|---|---|
| Solar X-rays | GOES 0.1–0.8 nm, 1 min | flux, class, 24 h peak |
| Solar flares | GOES flare list, 7 days | counts by class, latest M/X |
| Sunspots | SILSO monthly + F10.7 | values with month / time |
| Solar wind | L1 RTSW summary | speed, Bt, Bz |
| Geomagnetic activity (Kp) | NOAA planetary K | Kp, G-scale, 24 h max |
| Radiation belts | GOES >2 MeV electrons | GEO only, labelled (no belt map) |
| Auroral oval | OVATION nowcast | map layer |
| Visibility outlook | computed OVATION ≥ 10 % edge | dashed line, clouds/moonlight not included (labelled) |
| Ionosphere | GloTEC TEC, 10 min | map layer (model nowcast) |
| Magnetosphere | Shue et al. 1998 from live wind | curve toward the Sun + stand-off distance (computed) |
Not connected: Coronal mass ejections (SWPC has no open CME feed; NASA DONKI needs an API key, not requested).
Fixed during testing: view line drew a chord across the pole (now contiguous segments); flare line now states its period.
Page: Space weather; toolbar: left layer panel, right data-status panel.
