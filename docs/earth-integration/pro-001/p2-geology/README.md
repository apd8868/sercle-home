# P2.3a Geology: plate boundaries, relative plate velocity, earthquake depth (headless simulation, 2027-01-01 ~02:35 PT)

- `earth-runtime/assets/js/pages/earth-tectonics.js` + `assets/data/earth/plates.json` (365 KB, built by build_plates.py from
  Bird 2003 PB2002 steps, GeoJSON by H. Ahlenius / fraxen/tectonicplates, ODC-By 1.0, attribution shown in the status line).
- Plate boundaries: 5824 steps coloured by type (ridge/rift red, transform green, subduction blue, convergent orange).
- Relative plate velocity: the same steps coloured 0→150 mm/yr from the PB2002 Euler poles; labelled model, not GNSS.
  Click on the globe adds a "Plate boundary" row (nearest step within 150 km: boundary, type, mm/yr, azimuth).
  Check: off NE Japan (35.5N 142.5E) → PA\OK subduction, 92.8 mm/yr, azimuth 294° (the Pacific plate moving west-north-west).
- Earthquake depth: the existing USGS M4.5+ 24 h feed already carries depth; markers coloured <70 red, 70–300 yellow, >300 km blue.
- No new network hosts. 3/3 pass, 0 page errors (cand.json).
Page: Geology; toolbar: left layer panel, right data-status panel, globe click query.
Still to do in P2.3: fault lines (GEM), crustal deformation (GSRM), interior section (PREM), gravity (EGM2008), tsunami reports.

## P2.3b Active faults (2027-01-01 ~02:30 PT, headless simulation)
- `assets/data/earth/faults.json` (1.4 MB) from the GEM Global Active Faults Database (Styron & Pagani 2020, CC BY-SA 4.0;
  the derived file keeps that licence), built by build_faults.py: 13,297 traces, 0.01° rounding, every other vertex.
- Coloured by mechanism: blue reverse/thrust, red normal, green strike-slip, grey other. Click adds an "Active fault" row
  (nearest trace within 25 km: name, type, net slip rate, source catalogue). Check: Mojave (35.67N 117.45W) → Tank Canyon, normal, 0.94 mm/yr (UCERF3).
- Fixed in testing: a shared material per mechanism was destroyed once per line when the layer was switched off
  (Cesium DeveloperError "This object was destroyed"); each line now has its own material.
- Full geology test 4/4, 0 page errors (cand.json, faults.jpg).

## P2.3c Tsunami reports (2027-01-01 ~02:40 PT, headless simulation)
- `earth-runtime/assets/js/pages/earth-tsunami.js`: NOAA NCEI Global Historical Tsunami Database, live from the hazel
  hazard-service API (6 pages, events since 1900 with validity probable/definite). CSP: exact host `https://www.ngdc.noaa.gov`
  added to runtime connect-src (the API sends CORS *). 1,179 events listed; 1,103 with a source location are drawn (76 without coordinates are not).
- Points sized by maximum water height, coloured by cause. Click adds a "Tsunami report" row (nearest event within 150 km).
  Check: 38.3N 142.4E → 2011-03-11 Honshu, earthquake M9.1, max water height 39 m.
- Labelled historical record, not a warning product. Full geology test 5/5, 0 page errors (cand.json, tsunami.jpg).

## P2.3d Interior cross-section (2027-01-01 ~02:55 PT, headless simulation)
- `earth-runtime/assets/js/pages/earth-prem.js` + `assets/data/earth/prem.json` (PREM, Dziewonski & Anderson 1981; isotropic,
  ocean replaced by crust; 88 rows from ObsPy TauP prem.nd, built by build_prem.py). No network access.
- Panel over the globe: to-scale cut-away of crust, mantle, outer and inner core, plus Vp, Vs and density against depth with
  the core-mantle (2891 km) and inner-core (5149.5 km) boundaries. Hover reads model values; Vs = 0 is marked liquid.
  Check: 3000 km → Vp 8.25 km/s, Vs 0, density 10.07 g/cm³ (outer core).
- New kind tag "Reference model / 参考模型" (was showing "not connected"). Full geology test 6/6, 0 page errors (cand.json, prem.jpg).
