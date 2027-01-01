# P6.1 finding: empty point-query panel in the candidate (fixed) — EARTH-PRO-001, 2027-01-01 ~11:20 PT
Found by the phase-6 all-control sweep (page error "layer is not defined").
- Cause: earth-query.js render() used layer(key) for its panel rows, but layer was declared only inside query().
  The first such row came with my commit 6af6453 (P2.4a, 2027-01-01 03:12 PT); later P2–P4 rows added more.
  From then on every point query threw in render(), so a click on the globe opened an EMPTY panel on every page.
- Scope: the EARTH-PRO-001 candidate only. The production baseline 0f08c0a used layer() only inside query() and
  is not affected. Nothing was deployed.
- Why earlier suites missed it: they checked each layer through its data accessor (e.g. EarthRaob.at,
  EarthSeaFeatures.at) and the status line, never the panel after a real click. This gap is now closed: query.mjs
  clicks the globe on Weather, Oceans and Geology and requires the panel rows, and it joins the regression runner.
- Fix: layer() declared once at module scope (used by render() and query()).
- Evidence (headless simulation): query-before-fix.json 0/3, all three panels empty with "layer is not defined";
  query-after-fix.json 3/3 with the Radiosonde, Undersea feature and Plate boundary rows.
