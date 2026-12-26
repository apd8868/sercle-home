# Upper-air wind: analysis or forecast label (V20 patch)

- **Panorae page / toolbar:** every V20 page with 3D Earth > left toolbar > Earth tools > Wind > 850–200 hPa; the wind panel's source line. Text only; no layout or control change.
- **Why:** the relay serves UCAR's newest GFS run, so the present hour is usually a 0–9 hour forecast. At 21:22 UTC on 26 Dec 2026 it was the 12Z run's +9 h forecast. NOAA NOMADS confirmed that the 18Z run's 1° files were not out yet. V20 labels every upper-air field "GFS Forecast" with no lead time, including analyses.
- **Parts:**
  1. Relay `api/_lib/upper-wind.js` (this branch): adds `run`, the model reference time, read from the file's own `reftime` variable. A run after the valid time is refused. Older clients ignore the field.
  2. `earth-wind-core.js` (V20 and this branch are identical; take the branch file): `parseRelay` keeps `run` when it is an ISO time not after the valid time.
  3. `earth-wind-display.js` (V20): `wind-run-label-v20.patch`. Shows "GFS Analysis" only when run = valid time exactly, or "GFS Forecast +N h" (N with one decimal when not a whole hour). The 10 m wind (no run) stays "GFS Forecast". Adds one word, "Analysis", in the 7 panel languages: 分析场, 分析場, Análisis, Analyse, 解析値, 분석.
- **Verified (simulated, live V20 with files routed in, relay answer built by the new relay code from live GFS):**
  - en: "GFS Forecast +9 h · 2026-12-26 21:00 UTC".
  - zh-CN: "GFS 预报 +9 h".
  - 12Z analysis, en: "GFS Analysis"; ja: "GFS 解析値".
  - Page errors: 0.
