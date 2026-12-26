# 1° upper-air wind grid (PANORAE-EARTH-009)

Two parts:

1. **Relay** `api/earth-upper-wind.js` + `api/_lib/upper-wind.js` (in this commit, deployable as is). New optional parameter `grid`: absent or `2` gives the original 2° grid (unchanged bytes, unchanged cache entry); exactly `1` gives the native GFS 1° grid. Any other value, or a repeated `grid`, is refused with 400 before any upstream request. Same fixed upstream (NOAA GFS 1° dataset on UCAR THREDDS); only `horizStride` changes. No new host, key or cost.
2. **Page** `earth-runtime/assets/js/pages/earth-wind.js` (V20): `wind-1deg-v20.patch`. Asks for `grid=1` (20 s timeout); on any failure (network, timeout, HTTP error, unparseable or incomplete grid, wrong level) asks for the original 2° grid (30 s). A relay that does not know `grid` yet answers with 2°, which is used as is, so page and relay can be deployed in either order.

- **Panorae page / toolbar:** every V20 page with 3D Earth > left toolbar > Earth tools > Wind > level selector (850, 700, 500, 300, 250, 200 hPa). Explore, Learn and Research modes, the toolbar layout, the level list and the status text are unchanged.
- **Sizes (250 hPa):** upstream netCDF 527 KB (2°: 135 KB); JSON 626 KB (2°: 158 KB); gzip 183 KB (2°: 50 KB); Brotli 150 KB (2°: 42 KB). The relay's 2 MB upstream cap is unchanged.
- **Verification:** see the Earth task folder `wind-raob/GRID-1DEG-RESULT.md`. VM regression `earth-010-wind-1deg-0001` (33 checks).
