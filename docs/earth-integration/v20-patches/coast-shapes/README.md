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
