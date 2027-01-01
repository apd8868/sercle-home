# P3.3 One time axis across history, present and future (EARTH-PRO-001 phase 3, 2027-01-01 ~08:38 PT)
The shell's bottom timeline used to say "Illustration is fixed; no time-dependent data loaded". New shell script
earth-time4d.js links it to the globe runtime in both directions:
- Deep time (Earth History page) -> MERDITH2021 plate reconstruction via GPlates, 0–1000 Ma; earlier times (to
  4.54 Ga) are stated as outside the model (early-Earth events only). Milestones drive it too.
- Future · climate (Future Earth) -> IPCC AR6 scenario year 2015–2100 (charts, SPM.5 map, regional panel values).
- Future · geology -> future continents 0–100 Myr; beyond +100 Myr is stated, not drawn.
- Future · solar -> solar evolution 0–2 Gyr; beyond is stated.
- Historical (any page with that mode) -> observed global temperature of the timeline's year (NOAA GlobalTemp,
  1850–1900 baseline). The year comes from the shell's own label (professional.js overrides the formula).
- Runtime -> timeline: the AR6 year slider, the geological-time slider, the future-continents and solar sliders
  move the timeline. On page load the timeline follows the module (defaults unchanged); it pushes a time only
  after the user touches the timeline, and never carries one page's time into another.
- Fixed during testing: (1) a page change pushed the previous page's time into Earth History (flag reset on page
  change); (2) the AR6 slider was read before the module updated it (deferred); (3) the historical year differed
  from the label (2016 vs 2012) because another script overrides the label formula (now read from the label).
- t4d.json 11/11; Earth History 17/17 and Future Earth 24/24 re-run unchanged; 0 page errors (headless simulation).
