# V20 patch group: river-shapes (rivers by course)

Panorae page: `/earth-runtime/`, location query panel ("Nearby named feature" row). Left toolbar unchanged.
Applies after the land-shapes group (`apply_ld2.py`, `apply_tier.py`): `python apply_rv.py <folder with earth-natural.js, earth-locale.js>`,
and serve `assets/data/earth/river-shapes.json` beside the other shape files.

## What changes

The 38 labelled rivers had no matching rule, so a click on the Nile, the Yangtze or the Amazon never named the river.
`river-shapes.json` (113 KB) holds their Natural Earth 1:50m centrelines (public domain): the same lines that are drawn
(featurecla River, scalerank ≤ 5, grouped by name with `tools/river-names.json`), 7,749 vertices.
A click within 5 km of a course names the river (score km/5, tier 0 as for lakes and peaks), so a river near the click
wins over the mountain range or land region around it. New key `qFeatRiver` in 7 languages.

The 5 km radius follows the earlier course check against JRC Global Surface Water (geography-crosscheck, 2026-12-24):
89% of 5,473 course vertices lie within 2 km of mapped water and 3% beyond 6 km (1:50m generalisation).

## Checks (headless software rendering on V20 + patches: simulated, not a real device)

| Point | Result |
|---|---|
| Aswan, Khartoum, Wuhan, Three Gorges, St Louis, New Orleans, Manaus, Budapest, Cologne, Paris, Varanasi, Phnom Penh, Volgograd, Kinshasa (riverside cities) | river named, 0.4–3.9 km from the course |
| Yakutsk centre | no river: the Lena's main channel is 7.1 km east (a click there names it) |
| Nile Delta 25 km from the Nile, Paris 10 km north | land region (Nile Delta, North European Plain) |
| Everest, Tibetan Plateau | unchanged (peak, plateau) |

Headless V20 en/zh: Nile, Yangtze (长江), Amazon (亚马孙河), Danube (多瑙河) shown with "river"/"河流"; 0 page errors.
Grid of 1,080 points: 6.6 ms per query.

## Review earth-048 fixes (2026-12-28)

An independent model review (AE-V1 task earth-048, 7 findings, reproduced locally) led to these data corrections:

| Finding | Fix |
|---|---|
| Natural Earth stores the Paraguay River (14.32 S 55.08 W to the Corrientes confluence) as part of "Paraná": Asunción and the Pantanal were named Paraná | That part is left out; the Paraná label (which sat on it, 20.19 S 58.14 W) moves to 30.31 S 59.66 W on the Paraná |
| "Lancang" runs on to 17.82 N: Luang Prabang was named Lancang / 澜沧江 | Vertices south of 21.14 N (China–Laos–Myanmar tripoint) are the Mekong |
| Upper Yenisey (Krasnoyarsk) missing | Natural Earth "Verkhniy Yenisey" added |
| Gap of 177 km at the Great Bend (Medog) | Natural Earth "Dihang" reach added: north of 29.0 N as Yarlung Tsangpo, south as Brahmaputra (an approximate split along the river, not a boundary statement) |
| Nile stopped at Cairo | Rosetta and Damietta branches added |
| 12 vertices differed from the drawn course (rounding) | Courses are now the drawn vertices exactly |
| St. Lawrence below Cornwall; Amazon, Yangtze, Columbia estuaries; Danube delta | Not in Natural Earth 1:50m or 1:10m: left as is (no course invented); clicks there show the delta or sea region, or no feature |

The reviewer's own test, run on the corrected data: 57 checks, the 8 remaining failures are the source gaps of the last row.
