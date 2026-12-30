# Summit authority notes in the user's language

Panorae page: /earth-runtime/ location query panel ("Surveyed summit height" row); left toolbar unchanged.

The authority note under a surveyed summit height (Kartverket, swisstopo, GSI) was English in all 7 languages.
`apply_note_i18n.py` adds `smNote()` to earth-query.js: the three regular note templates are rebuilt from 16 new locale
keys (earth-locale.js, 7 languages, 337 keys), with the point number, stated accuracy, list date and row copied from
the stored note (never recomputed). The 4 one-off notes (China-Nepal, USGS/NGS, Ordnance Survey) are shown as stored.

Evidence:
- all 10,489 summits: English output identical to the stored note; zh-CN, zh-TW, es, fr, ja, ko: 10,485 rebuilt,
  4 unchanged, every number kept, no placeholder or key name left;
- VM regression earth-085-note-i18n-0001 146/146 (the previous files fail 4);
- headless zh/ja (local simulation, production page, routed branch files; `q-zh.txt`, `q-ja.txt`): Surtningssui
  (Kartverket), Grenzgipfel (swisstopo), Minami-dake (GSI): translated notes, pick error 0, 0 page errors.
Not tested: real device.
