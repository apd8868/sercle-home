# P2.1 NASA GIBS science layer engine (headless simulation, software GL, 2027-01-01 ~02:30 PT)

`earth-runtime/assets/js/pages/earth-gibs.js`: one registry entry per control (GIBS id, tile level, colour map, data kind,
honest scope). Newest date from GIBS DescribeDomains at switch-on; click query reads the same tile through the GIBS colour
map (colour band, not the float). Filters: one IGBP class (wetlands), concentration ≥ 15 % drawn as one extent colour
(sea-ice extent), class change 2001 → newest (land cover change). Host gibs.earthdata.nasa.gov was already in CSP; no CSP change.

19 catalog items connected, 19/19 pass (draw, date, status line, point query): see cand.json and one screenshot per item.
Connected rows per page, production vs candidate (linked-*.txt): weather 13→14, oceans 12→15, land-water 9→13,
climate-cryosphere 5→12, biosphere 0→8 (biosphere now has the globe).

Honest limits, shown in each label / status line:
- Air quality = dust PM2.5 only (MERRA-2 reanalysis), no ozone, not total PM2.5.
- Salinity = Aquarius 2011–2015 (no current salinity layer in GIBS). Sea level change = MEaSUREs 1992–2019.
- Marine heatwaves / Temperature anomaly = MUR SST anomaly, not heatwave classes, sea surface only.
- Ice sheet mass / Groundwater = GRACE total water storage anomaly, GIBS copy ends 2022-07.
- Drought = 1980–2000 hazard frequency (historical). Methane = 400 hPa, not surface.
Not connected (no suitable GIBS product): precipitation anomaly (needs a climatology), surface runoff, water resource trend.

Bugs found and fixed during this item:
- Filtered tiles were mirrored: Cesium passes ImageBitmaps pre-flipped, a canvas is flipped again → now returned as the input type.
- Land-cover change drew nothing: the Cesium request object was reused for the base-year tile → fetched without it.
- Colour-map entries like "[100]" parsed as NaN; HTML entities in labels (&#8805;) → decoded.
- Adding biosphere to the globe pages crashed the bridge (no Earth-tools entry) → entry added, default [].
- P1.10 regression: relabelling Rain/Snow dropped their layer binding on the weather page (key() looks up by label) →
  engine pinned before relabel. Connected-row counts per page checked against production: none lower.
Page: Weather, Oceans, Biosphere, Climate & cryosphere, Land & water; toolbar: left layer panel, click query panel.
