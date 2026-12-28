# V20 patch group: undersea-land (no undersea feature for a click on land)

Panorae page: `/earth-runtime/`, location query panel ("Nearby named feature" row). Left toolbar unchanged.
Applies after the coast-shapes group (`apply_cs.py`, `apply_rv52.py`): `python apply_us.py <folder with earth-natural.js,
earth-query.js>`. No new data file.

## What changes

An undersea feature within 50 km of a click scores below 1 and so outranked the coast, valley or region a click on land
is in (found by reviews earth-045 and earth-052): Accra named the Côte d'Ivoire Escarpment 48.7 km offshore, Abidjan a
submarine canyon 18 km away, Mirny Station the Lena Canyon.

`nearest()` now also returns, with an undersea result, the best feature that is not undersea (`result.land`, or null).
The query panel shows that one when its elevation sample says the click is on land (`kind` `land` or `below-sea-land`:
the ocean mask says land). At sea, over a coast pixel (`kind` `coast`) or without an elevation sample, the undersea
result stays as before.

A first attempt, counting undersea features only inside a Natural Earth sea or ocean polygon, was dropped: those
polygons miss real sea (Alborán Sea off Málaga, Antarctic coastal waters such as Man Trough and Drygalski Basin).

## Checks (headless software rendering on V20 + patches, all shape files served: simulated, not a real device)

| Point | Elevation sample | Feature row |
|---|---|---|
| Accra | land, 21 m | Gold Coast (黄金海岸), was Côte d'Ivoire Escarpment |
| Abidjan | land, 14 m | none (no coast or region; was a submarine canyon) |
| Mariana Trench, Mid-Atlantic Ridge | ocean | Mariana Trench, Atlantis Fracture Zone (unchanged) |
| Everest | land | Mount Everest (unchanged) |

en and zh, 0 page errors. Note for audits: the V20 page does not serve the candidate shape files, so audits must serve
all of them (undersea, lake, marine, range, land, river, canyon, coast); without `undersea-shapes.json` undersea
features fall back to their label-point radius.
