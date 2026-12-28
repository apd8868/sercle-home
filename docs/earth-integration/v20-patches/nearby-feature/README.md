# nearby-feature: query panel row "Nearby named feature" (附近地名)

Apply after query-i18n (the base is V20 with the query-i18n patch, as integrated in V21 b3fe1eb). Files: earth-natural.js, earth-query.js, earth-locale.js.

- earth-natural.js: `EarthNatural.nearest(lat, lon, lang)` reads natural-features.json (the same file the Geographic labels layer uses, loaded once). It returns the nearest undersea feature within 250 km, summit within 10 km, canyon or valley within 40 km, or lake within 25 km of the label point.
- earth-query.js: one row after the elevation rows. It shows the name in the page language, the type, "N km from its label point" and the source (IHO-IOC GEBCO for undersea, otherwise Natural Earth). No row when nothing is in range.
- earth-locale.js: 6 keys in 7 languages (qFeature, qFeatUndersea, qFeatPeak, qFeatCanyon, qFeatLake, qFeatAway).
- Undersea names come from the GEBCO gazetteer and are shown as officially named (English). They appear only with the V21 natural-features.json; V20's file has no undersea class.
- Limit: the distance is to the label point, so a click far along a long feature gets no row (Challenger Deep is about 850 km from the Mariana Trench label point).

Headless check (simulated: V20 production with these files and the branch natural-features.json, zh, RTX 5090), 0 page errors:

| Point | Row |
|---|---|
| Everest | 珠穆朗玛峰 · 山峰 · 距标注点 1.8 公里 · Natural Earth |
| Grand Canyon | 科罗拉多大峡谷 · 峡谷或河谷 · 距标注点 11 公里 · Natural Earth |
| Mariana Trench (mid) | Mariana Trench · 海底地名 · 距标注点 32 公里 · IHO-IOC GEBCO |
| Lake Baikal (V20 data) | 贝加尔湖 · 湖泊 · 距标注点 21 公里 |
| Challenger Deep, Beijing | no row |

Panorae: /earth-runtime/ location query panel (click on the globe). Does not change the left toolbar.
