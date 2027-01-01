# P4.5 Upper-air soundings (EARTH-PRO-001 phase 4, 2027-01-01 ~09:25 PT)
Weather page, left toolbar "Atmosphere": new layer Upper-air soundings (radiosonde), own key `raob`.
Why: the Owner's meteorology row asks for temperature and humidity at multiple heights. The approved GFS relay
carries surface temperature/RH/MSLP and upper winds only; widening it needs Owner approval. Radiosondes give
observed (not modelled) profiles without any relay.
- Source: NOAA NCEI Integrated Global Radiosonde Archive v2.2, "data-y2d" year-to-date station files (zip),
  US Government work / public domain, CORS open. CSP: one exact host added, https://www.ncei.noaa.gov (connect-src
  in earth-runtime/index.html). Station list bundled (812 stations with a current-year file, 42 KB).
- Click near a station (300 km): the browser downloads that station's file, unzips it (DecompressionStream),
  takes the latest launch and shows temperature and dewpoint against log pressure plus a standard-level table
  (height, T, Td, RH, wind). Dewpoint = T − reported dewpoint depression. The 0 °C level is the only computed value
  (linear between the two bracketing levels) and is labelled. Farther than 300 km: "no station", nearest named.
- Honest timing: archive files lag launches by about 1–4 days; the layer's data-kind label says
  "Observed (archive, about 1–4 days behind)" rather than live, and the panel gives launch time and age.
- Live result 2027-01-01: Pittsburgh (USM00072520) launch 2026-12-28 12 UTC, 155 levels, 850 hPa −2.7 °C,
  0 °C level 554 m; tropopause visible near 250 hPa.
- raob.json 6/6 (parser unit check on hand-written IGRA2 lines incl. 0 °C interpolation = 1,072 m; live load; no
  station far offshore; off; 0 page errors). Headless simulation. First click on a large station file took ~8 s
  (3.4 MB, one full year); files restart small each January.
