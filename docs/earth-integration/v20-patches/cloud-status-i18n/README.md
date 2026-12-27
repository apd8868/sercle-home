# Cloud status translation (V21 candidate)

**Problem (production V20):** the live cloud status line (`.cloud-status`, e.g. "Clouds: GOES · Himawari infrared · 04:50 UTC ·
Europe, Africa: EUMETSAT Meteosat … · polar: NASA MODIS daily pass …") was never translated: `.cloud-status` was missing from
the status elements earth-locale.js watches, and no matcher existed. It stayed English in zh-CN, zh-TW, es, fr, ja, ko.

**Change (earth-locale.js only):**
- `.cloud-status` added to the watched status elements.
- One matcher for the cloud status: GOES/Himawari (time, optional "deep cloud only", or unavailable), Meteosat 0°
  (time or unavailable), optional Meteosat IODC part (time or unavailable; present only with the IODC candidate), polar MODIS
  (date or no coverage); plus "Live clouds unavailable".
- 11 keys appended in 7 languages: stClouds stCloudGeo stCloudDeep stCloudGeoOff stCloudMsg stCloudMsgOff stCloudIodc
  stCloudIodcOff stCloudModis stCloudModisOff stCloudsOff. Times, dates and the EUMETSAT/CC BY 4.0 attribution are kept.

**Patch:** `cloud-status-i18n-v20.patch` applies to V20 earth-locale.js **after** the lightning-li patch
(`../lightning-li/lightning-li-v20.patch`).

**Verified (simulated, headless Chromium on RTX 5090, production V20 with files routed in, 2026-12-27 ~05:00 UTC):**
V20 clouds zh-CN, IODC clouds zh-CN and ja translated in full; en unchanged; 0 page errors.

**Panorae:** Living Earth / Weather pages, "Satellite clouds" switch, Earth status panel. No toolbar change.
