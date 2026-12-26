# Undersea feature names (V20 patch + data)

- **Panorae page / toolbar:** every V20 page with 3D Earth > left toolbar > place names (`earth-labels`). Shown with the existing natural-feature names; no new toolbar control, no layout change.
- **Data:** `earth-runtime/assets/data/earth/natural-features.json`. V20's file is byte-identical to this branch's before this commit, so take the branch file as is. The 726 existing labels and the river courses are unchanged. 727 labels of class `undersea` are appended: official names with their generic term ("Mariana Trench"). Source: IHO-IOC GEBCO Gazetteer of Undersea Feature Names, www.gebco.net, NOAA NCEI service, snapshot 2026-12-26. Only features at least 150 km in extent are included (5,358 in the gazetteer). Size: 376 → 414 KB (gzip 138 → 150 KB).
- **Code:** `earth-natural.js`, `undersea-names-v20.patch`.
  - Adds an `undersea` style.
  - Undersea names are not all created at once. At most 120, the nearest within their display distance, are created when the camera stops moving.
  - They float 100 m above the ellipsoid, not clamped to terrain.
  - Without this, the 727 extra label entities cut software-WebGL frame rate from 8.4 to 4.8 fps.
- **Credits:** add the gazetteer citation (required by GEBCO), as in this branch's credits.html.
- **Positions checked** against NOAA ETOPO1 (independent of GEBCO):
  - 2 of 727 labels fall on land, both genuine: the Fernando de Noronha Ridge midpoint on its island, and Gunnerus Bank at the Antarctic coast, where ETOPO1 is the ice surface.
  - Trench labels: median depth 5,910 m.
  - Hellenic and Ecuador trenches are about 3.5 km deep, as charted.
- **Performance** (simulated, live V20 with files routed in, place names on, views over the West Pacific and the Atlantic):

  | | V20 | With undersea names |
  |---|---|---|
  | RTX 5090 | 60 fps | 60 fps |
  | SwiftShader | 8.2–9.8 fps | 8.4–9.6 fps |
  | JS heap | 125 MB | 125–133 MB |
  | Page errors | 0 | 0 |
- **Known:** where features crowd, two labels can overlap (e.g. near the Saint Paul Fracture Zone). Names are not translated, since the gazetteer publishes one official form.
