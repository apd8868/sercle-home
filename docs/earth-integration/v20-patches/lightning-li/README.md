# Lightning over Europe and Africa: EUMETSAT MTG Lightning Imager (V20 patch)

- **Panorae page / toolbar:** Global Events (and every page with the Earth Lightning switch) > left toolbar "Lightning". No toolbar or layout change.
- **What:** V20 shows only NOAA GOES GLM (Americas, Atlantic, Pacific). This adds the EUMETSAT MTG-I1 Lightning Imager Level 2 Accumulated Flash Area from EUMETView (`mtg_fd:li_afa`, view.eumetsat.int, already used for Meteosat clouds).
  - It draws the two newest 5-minute images, the same 10 minutes as GLM. Colours run from pale yellow (1 flash per 5 min) to dark red (20+).
  - A dashed circle around 0°E marks LI coverage, and the status line names the source and its times.
  - Time only moves forward; a failed lookup keeps the current images. Switching off removes everything.
- **Terms:** EUMETSAT Data Store collection EO:EUM:DAT:0687, rights `NoConditions`. Attribution: "contains modified EUMETSAT MTG Lightning Imager data".
- **Timing:** EUMETView stamp T = accumulation T to T+5 min (10 half-minute products). It is about 12 minutes behind real time.
- **Cross-check (independent, NOAA GOES-19 GLM, same 5 min, 70–20°W):**
  - 23:30 UTC: 94% of LI pixels have a GLM flash within ~0.5°; 74% of 6214 GLM flashes have LI within 0.1°.
  - 23:35 UTC: 92% of LI pixels; 74% of 6028 GLM flashes.
- **Verified (simulated, live V20, patched file routed in, RTX headless):** 57/57 LI tiles OK, fps 60 vs 60, 0 page errors, no CSP blocks, LI layers removed when switched off.
- **Point query (second commit):**
  - Inside the LI circle and outside GOES, the query row "Lightning within 25 km (10 min)" reads a 32×32 px image of the same layer around the point. It shows "Lightning detected (flash area)" or "None detected", never a count, with source "observed · EUMETSAT MTG Lightning Imager · HH:MM–HH:MM UTC" (the window of the images actually read).
  - If no LI image can be read, it shows "Unavailable", never "outside coverage".
  - EUMETView answers with `access-control-allow-origin: *`.
  - Locale: `lightningNote` (all 7 languages) now names both systems and areas, `qLightningOutside` names GOES GLM and MTG LI, and a new key `qLightningSeen` is appended in all 7 languages.
  - Verified (simulated, V20, en + zh-CN): flash point −1.05, 22.15 detected; clear points 23N 13E and 5N 40E none; GOES point unchanged; panel note updated; 0 page errors.
- **Integration requirement:** apply `lightning-li-v20.patch` (three files: `earth-lightning.js`, `earth-query.js`, `earth-locale.js`, all against V20) and change the English default of `lightningNote` in `earth.html` to match the new text.
