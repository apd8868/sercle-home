# P1.8 SSP scenario vs description (EARTH-PRO-001 phase 1)
Page: Panorae 未来地球 (future-earth), research mode, left "研究参数 → 气候情景" and right "情景参考".

Defect (production V24, headless check 2026-12-31 PT): whatever scenario is selected (default SSP1-1.9), the
reference always said "SSP2-4.5 … 2.1–3.5 °C".

Fix: the reference follows the selected scenario and ensemble statistic, with the IPCC AR6 WGI SPM Table SPM.1
values (°C vs 1850–1900; best estimate and very likely range) for 2021–2040, 2041–2060, 2081–2100. Rows are shown
for the selected scenario plus any SSP layer ticked in the layer list. States that these are assessed scenario
projections, not live or single-year forecasts. Median maps to the assessed best estimate, 5th/95th to the very
likely bounds (noted in the text).

| selected | production text | candidate text |
|---|---|---|
| SSP1-1.9 | SSP2-4.5, 2.1–3.5 °C | 1.4 °C (1.0–1.8) |
| SSP2-4.5 | SSP2-4.5, 2.1–3.5 °C | 2.7 °C (2.1–3.5) |
| SSP5-8.5 | SSP2-4.5, 2.1–3.5 °C | 4.4 °C (3.3–5.7) |

Headless simulation; 0 page errors. Re-run: `CAND=<panorae-candidate> node ssp-check.mjs`.
New strings are en/zh; es/fr/ja/ko fall back to English (tracked for P1.12).
