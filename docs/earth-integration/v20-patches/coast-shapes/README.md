# V20 patch group: coast-shapes (named coasts, query only)

Panorae page: `/earth-runtime/`, location query panel ("Nearby named feature" row). Left toolbar unchanged; no globe
label is added (the globe looks the same). Applies after the canyon-shapes group: `python apply_cs.py <folder with
earth-natural.js, earth-locale.js>`, and serve `assets/data/earth/coast-shapes.json` beside the other shape files.

## What changes

Natural Earth names 37 coasts and coastal regions (Skeleton Coast, Malabar and Coromandel Coasts, Côte d'Azur,
Dalmatia, Mosquito Coast, Gold/Ivory/Slave/Grain Coasts, 22 Antarctic coasts, Fiordland, ...) that had no label and
no match. `coast-shapes.json` (45 KB) holds the Natural Earth 1:10m geography regions of class Coast (public domain) at
full detail with their names in the 7 languages (Natural Earth NAME_* fields; Chinese script normalised with zhconv,
because NAME_ZH and NAME_ZHT mix simplified and traditional forms).

The outlines are coarse: coastal towns lie a few km outside them (Kochi 5 km, Nice 3 km, Split 1.5 km). So a coast
counts within 10 km of its outline, score 1 + km/1000 (1 to 1.01): above the sea (1.02) and land regions (1.01), below
mountain ranges (1, equal scores to the smaller area) and any peak, lake, river or undersea feature near the click.
New key `qFeatCoast` (7 languages).

Known: at Accra an undersea feature 48.7 km offshore (Côte d'Ivoire Escarpment, score 0.97) still ranks above the Gold
Coast, as any undersea feature within 50 km does; Fiordland's outline is a coastal strip, so inland Fiordland shows the
Southern Alps.

## Checks

Wikidata coordinates (`wdcheck-coast.mjs`, `evidence-wikidata-coast.json`): 32 of 37 items have one; 26 inside, 1
within 10 km, 5 at 12–88 km (Skeleton Coast 38 km; Princess Ragnhild, Prince Harald, Prince Olav and Gould Coasts in
Antarctica, long coasts whose Wikidata point lies off the Natural Earth strip); none far.

Headless software rendering on V20 + patches (simulated, not a real device), en and zh, 0 page errors: Skeleton Coast
(骷髅海岸), Kochi → Malabar Coast (马拉巴尔海岸), Nice → French Riviera (蔚蓝海岸), Split → Dalmatia (达尔马提亚); Grand
Canyon and Everest unchanged.

## Review earth-052 changes (2026-12-28) — supersedes the numbers above

An independent model review (AE-V1 task earth-052, 17 findings, reproduced locally) showed that many Natural Earth
Coast outlines do not fit the named coast. Changes (`apply_rv52.py` runs after `apply_cs.py`):

| Finding | Change |
|---|---|
| French Riviera outline runs to 9.5 E (Genoa, Savona named French Riviera); Wild Coast covers Durban and Port Alfred | Left out |
| Antarctic coasts (and King Frederick VI Coast) are ice-sheet wedges: Princess Elisabeth Station 200 km inland named a coast; Prince Harald / Prince Olav shifted; Gould, Ingrid Christensen miss their places | All 23 left out |
| Ivory Coast named with the country name (科特迪瓦, Côte d'Ivoire); Dalmatia, Levant, Fiordland, Marlborough Sounds, Sea Islands are not coasts | Left out |
| French names left in English or Spanish; zh-TW 莫斯基託斯 | fr Côte-de-l'Or, Côte des Graines, Côte des Mosquitos; zh-TW 莫斯基托斯海岸 |
| Coast tied with ranges (tier 1), contradicting "below ranges"; 10 km buffer carried the Skeleton Coast to Walvis Bay (8.2 km) | Score 1.004 + km/1400 within 7 km: below ranges, above land regions and seas; Walvis Bay → Namib, Kochi (6.3 km in the headless pick) → Malabar Coast |
| Gorge outlines far too large (Three Gorges reaches Wanzhou; Yarlung Tsangpo reaches Along in India, 170 km south) | Every canyon outline at tier 0.99 (a river or summit near the click wins: Wanzhou → Yangtze); Yarlung Tsangpo Grand Canyon outline left out (label-point radius 40 km) |
| Chilean Central Valley ko "발레 세로" | "칠레 중앙 계곡" (natural-features.json) |

Kept: 8 coasts (Skeleton, Grain, Slave, Gold Coasts, Eighty Mile Beach, Malabar, Coromandel, Mosquito Coasts), 8 KB.

Not changed (documented): an undersea feature within 50 km (score km/50 < 1) still ranks above the coast the click is
on (Accra, Abidjan): that is the existing undersea rule for all classes. The Chilean Central Valley outline starts at
34.8 S, so Santiago and Rancagua show the Andes (Natural Earth outline).
