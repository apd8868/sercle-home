# Lake name check and corrections (2026-12-29)

Panorae page: /earth-runtime/ location query panel ("Nearby" row); left toolbar unchanged.

`lake-check.mjs` matches each of the 199 lake labels (natural-features.json, outlines in lake-shapes.json, Natural
Earth 1:50m) to its Natural Earth feature (outline containing the label point) for the `wikidataid`, then reads the
Wikidata labels, aliases, Wikipedia titles and area (P2046 with unit), read 2026-12-29 (`lake-check.json`).
- 198 of 199 matched to a QID; 1,386 names: 1,111 match, 198 without a Wikidata label, 77 differ.
- Area: 183 with P2046; 16 outside 0.5-2x, all explained by seasonal lakes (Poyang, Bangweulu, Mar Chiquita),
  reservoir levels or 1:50m generalisation of narrow lakes (Päijänne, Teslin); outlines not changed.

`fix_lake_names.py` corrects only these patterns, each from the Wikidata label (`lake-name-fixes.json`, before/after):
- 38 English names where the build prefixed "Lake" to a name already holding a lake word: "Lake Hongze Hu" -> "Hongze
  Lake", "Lake Uvs Nuur" -> "Uvs Lake", "Lake Réservoir Gouin" -> "Gouin Reservoir", "Lake Kaliningradskiy Zaliv" ->
  "Vistula Lagoon", "Lake Represa de Sobradinho" -> "Sobradinho Reservoir".
- Spanish/French bare or truncated names completed to the Wikidata label holding the lake word and all their words ("Gran Esclavo" ->
  "Gran Lago del Esclavo", "Grand Esclaves" -> "Grand Lac des Esclaves", "Kariba" -> "Lago Kariba" / "Lac Kariba").
- Korean transliterated generics (라고 데 차팔라 -> 차팔라호, 사우스 아랄 씨 -> 남아랄해, 우브스 누르 -> 우브스호).
- Japanese Latin-script name (Reindeer Lake -> レインディア湖).
364 fields; the English name is also the lake-shapes.json key (renamed together, 0 labels without an outline).
Not changed: transliteration variants, Chinese differences after script conversion (Falcon Lake 猎鹰湖, Manicouagan).
Grid 4,240 points and all 199 lake label points in en/es/ko: no change except names.
V23: production natural-features.json (fetched 2026-12-29) equals the pre-fix branch file, so the candidate takes the
corrected file directly.
- Follow-up (same day): the first rule needed our whole name inside the Wikidata label, so truncated forms ("Gran
  Esclavo") were not fixed although listed above; the rule now needs all our words in the label (364 fields).
  Laguna Madre has no wikidataid in Natural Earth and keeps "Lake Laguna Madre" (unverified).
