# NGU seamount summits (2026-12-29)

Panorae page: /earth-runtime/ location query panel, new row "Seamount summit depth" (7 languages) within 1.5 km of a peak,
beside the grid depth rows, never instead of them; left toolbar unchanged.

Source: NGU (Geological Survey of Norway) "Undersjøiske fjell" (undersea mountains), Dolan, M., Bjarnadóttir, L.R.,
Lepland, A. 2025, NGU/MAREANO; Norwegian licence for open government data (NLOD 2.0); Geonorge uuid
88ad7639-885f-4415-aded-c261f59c0071; FGDB from the Atom feed https://nedlasting.ngu.no/api/atom/88ad7639-885f-4415-aded-c261f59c0071,
read 2026-12-29. Coverage: western Barents Sea, Norwegian Sea, northern North Sea. Definitions from NGU's data description
(https://static.ngu.no/Mareano/Databeskrivelser_Undersjoiske_fjell.pdf):
- summit depth (ToppDybde) = shallowest depth inside the peak's closed contour polygon on a compiled depth grid (automated
  analysis, not a spot sounding);
- relative height (ToppRelH) = height above a directional median of the surrounding depths;
- data quality (DataKvKl) = share of directly measured data within 20 km in the GEBCO TID grid: dd > 90 %, di 50-90 %,
  ii < 50 % (mostly interpolated). The row shows this class in every language.

- `build_ngu_seamounts.py` (pyogrio + pyproj): 974 peaks -> assets/data/earth/seamounts-ngu.json (id, lat, lon, summit depth,
  relative height, quality, official GEBCO name of the outline polygon if any: 17 peaks in 12 named seamounts/banks, e.g.
  Schulz Bank 579 m).
- `apply_seamounts.py`: fetch + nearSeamount (1.5 km, same rule as summits and deeps) + qSeamount row after the deep row;
  6 locale keys x 7 languages.
- Independent check `gmrt-check.mjs/json`, GMRT PointServer at 30 random peaks (GMRT - NGU): median -28 m, range -478..+43 m;
  direct class -65..+20 m, partly direct -112..+43 m, indirect -478..-10 m (GMRT mostly deeper at the peak point).
- VM regression earth-078-seamounts-0001: 126/126 (data equals the NGU source rows, boundary, placement, locale alignment).
- Headless (local simulation, production page, routed files, V20-patched copy, 19:2x PT): Schulz Bank p417 en "579 m" with
  "over 90 % of data within 20 km measured directly", zh 海底山顶水深 579 m; indirect peak p3 1,762 m "mostly interpolated" /
  以插值为主; 1.6 km north of p417 no row; pick error 0 km; 0 page errors (qaudit-en.txt, qaudit-zh.txt).
