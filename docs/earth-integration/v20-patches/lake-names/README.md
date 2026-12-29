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

## Rivers, ranges and land regions (2026-12-29 08:00-08:40)
- `river-check.mjs`: the 38 river labels, Wikidata item via the English Wikipedia title (batched): 36 found, all 252
  names match Wikidata labels, aliases or titles. No change. Lancang and Yenisey not found by title.
- `label-check.mjs`: the 301 range/land/canyon labels, QID from Natural Earth 1:10m geography regions (WIKIDATAID,
  nearest feature of the same English name): 275 with QID, 1,925 names: 1,608 match, 238 without a Wikidata label,
  79 differ (`range-check.json`). Most differences are other valid renderings (Chinese transliterations, Manchurian
  vs Northeast China Plain) and are kept.
- `fix_region_names.py` changes only 15 clear errors (`region-name-fixes.json`): Korean transliterated generic words
  (체인 아나미틱 -> 안남산맥, 중가 베이신 -> 준가얼 분지, 페닌슐라 웅가바 -> 웅가바반도), Japanese katakana generics
  (スコット・マウンテンズ -> スコット山脈), French/Spanish names left in English (Amazon Delta -> Delta de l'Amazone,
  Superior Upland -> Altiplanicie laurentina) and es "Tierras Altas de Guinea" for the Guiana Highlands.
  A first, wider rule also replaced correct French/Spanish proper names (Sahara, Tian Shan); it was narrowed before use.

## Peaks and seas (2026-12-29 09:22)
- `label-check.mjs` (now also point features): 76 peaks, QID from NE 1:10m elevation points within 1 deg: 66; 462 names:
  344 match, 97 without a Wikidata label, 21 differ. 112 sea/ocean labels, QID from NE 1:10m marine polygons: 108;
  756 names: 742 match, 9 differ (`peak-check.json`, `sea-check.json`).
- `fix_peak_sea_names.py` changes 6 clear errors (`peak-sea-name-fixes.json`): ko 웅가바 베이 -> 웅가바만, 공가 샨 -> 공가산,
  제벨 투브칼 -> 투브칼산, 다닐리산 -> 디날리산; ja タカへ山 (hiragana) -> タカヘ山; fr Mount Takahe -> Mont Takahé.
  Other differences are valid variants (爱奥尼亚海, 西北水道, Ceram Sea) and are kept. Peak heights are not changed here.
