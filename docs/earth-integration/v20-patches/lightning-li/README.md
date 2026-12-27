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
- **Not in this patch:** the point query still reports GLM only (outside GOES it says "Outside GOES lightning coverage"); LI query support needs earth-query.js and the 7 languages and comes next.
- **Integration requirement:** apply `lightning-li-v20.patch` to V20 `earth-lightning.js` (V20 differs from the branch only by EarthHorizon points; the patch is against V20).
