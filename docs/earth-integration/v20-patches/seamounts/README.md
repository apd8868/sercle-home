# NGU seamount summits (2026-12-29)

Panorae page: /earth-runtime/ location query panel, new row "Undersea mountain summit depth" (7 languages; "Seamount summit depth" before review earth-079) within 1.5 km of a peak,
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

## Fixes from model review earth-079 (2026-12-29)
The independent review ($1.48, 46 checks) found 6 issues; all were reproduced and fixed with `apply_review079.py`
(branch, V20 copy, V23 site-a/site-b) and the builder:
- an unknown quality code made `t(undefined)` throw and broke the whole panel; the class text is now left out instead;
- label "Seamount summit depth" -> "Undersea mountain summit depth" in en/es/fr/ja/ko (NGU's "undersjøiske fjell" include
  mounds, knolls, banks and rises: 937 of 974 peaks rise less than 1,000 m); zh 海底山 already meant undersea mountain;
- "(mostly interpolated)" removed from the indirect class in all 7 languages: NGU defines ii only as < 50 % direct data,
  and indirect data as interpolated and/or satellite-based;
- Korean direct class "90 % 이상" (90 % or more) -> "90 % 초과" (over 90 %), matching NGU's > 90 %;
- builder: EWKB with an embedded SRID now skips the 4 SRID bytes (tested with a synthetic polygon with a hole), and a NULL
  SCUFN is no longer read as the name "None". Both were latent: rebuilt seamounts-ngu.json is byte-identical.
VM regression earth-080-review079-fixes-0001 (129 checks; the earth-078 files fail 5).
Headless after the fixes (local simulation, production page, routed V20 copy, 22:5x PT): en "Undersea mountain summit depth",
ko 해저산 정상 수심 with "90 % 초과", indirect class without the interpolation claim, 1.6 km away no row, pick error 0, 0 page
errors (qaudit079-en/zh/ko.txt).
