# Panorae V23 candidate: Earth groups not yet in V23 (PANORAE-V23-FULL-INTEGRATION-001, 2026-12-28)

Not deployed, not pushed to any release branch. Candidate files only.

## Base

- Production https://panorae.sercle.com, reported by the Owner as V23, site commit eb9e5e6124b8932ea78c5a130128be5b9f7064f8.
  That commit is not in apd8868/sercle-home or apd8868/earth-timeline-globe (GitHub API 422 for both), so the site
  source was read as deployed: read-only GET snapshot 2026-12-28 12:44 PT (`snapshot-v23.mjs`, 66 files,
  `v23-site-manifest-20261228-1244.json` with sha256). Gap: the V23 source repository itself (history, build) was not
  available to this window.
- V23 vs the V20 snapshot (2026-12-25): 42 files identical, 22 modified, 2 added (MapLibre ES modules), none removed.
- Earth patch groups found in V23 (share of each V20 patch's added lines present in the V23 files; below 100 % where
  a later group rewrote the same lines): nearby-feature, lake-datum, inland-water, range-shapes, land-shapes,
  river-shapes, canyon-shapes, coast-shapes (with the earth-052 fixes: coast tier 1.004, 6 canyon and 8 coast
  outlines), undersea-names, lightning-li, msaa-adaptive, seafloor-retry, wind-1deg, wind-run-label,
  wind-forecast-label, wind-status-i18n, cloud-status-i18n, query-i18n, status-i18n-2/3. V23 also carries Panorae's own
  changes (for example the contour label in earth-locale.js); they are kept.
- Missing from V23: the three Earth commits after 6ce980f: e49b451 (undersea-land), 2e329de (island-shapes),
  5e7b95d (longitude prefilter). `assets/data/earth/island-shapes.json` returns 404 on production.

## Candidate

`v23-islands.patch` = V23 files + `v20-patches/undersea-land/apply_us.py` + `island-shapes/apply_is.py` +
`island-shapes/apply_bbox.py` + `island-shapes/apply_grp.py` (1812b5d, island groups on land) + `island-shapes/apply_rv56.py` (22730f6, review earth-056) + `island-shapes/apply_rv58.py` (2a19443, review earth-058) + `island-shapes/apply_nest.py` (nested groups) + `island-shapes/apply_lakeisl.py` (e1c753e, lake islands) + `island-shapes/apply_attr.py` (Wikidata name credit) + `island-shapes/apply_lakescore.py` (earth-063 fix) + `island-shapes/apply_approx.py` (approximate island outlines) + `island-shapes/apply_lakename.py` and `fix_islands.py` data (earth-067 fixes; lake-shapes.json also changed) + lake names 1388fe7, range/land and peak/sea names (latest natural-features.json) + GSI summits 8a22fc3 and swisstopo summits (summits.json) + measured deeps a55823f and review fixes 30ac49b + NGU seamounts aed900e + review-079 fixes e50a834 + Norway trig summits 4d20577 + v2 4f3123f (summits.json 10,489 entries, seamounts-ngu.json, apply_seamounts.py, apply_review079.py, deeps.json, summits.json, apply_review076.py, apply_deeps.py on site-a and site-b earth-query.js / earth-locale.js; production holds the same 12 summits as the pre-change branch file, formatting only differs) (natural-features.json, lake-shapes.json; production natural-features.json equalled the pre-fix file) (all apply to the V23 files without change). Files: earth-runtime/assets/js/pages/ + `source-down/apply_sourcedown.py` (acd3656, query panel names unavailable sources). + `note-i18n/apply_note_i18n.py` (2221af3, summit authority notes in 7 languages). + `source-down/apply_currents_down.py` (5450bd5, currents relay down; earth-currents.js now listed in candidate-files.json). + `source-down/apply_review087_v23.py` (ac40541, fixes from review earth-087; GMRT part not applicable in V23, site-a without the undersea land-feature rule; earth-surface.js now listed in candidate-files.json). + `source-down/apply_surface_kind_v23.py` (d1b2332, land or sea when Terrain Tiles fail, unknown without evidence) + `source-down/apply_tid_retry.py` (3a5158b, GEBCO depth-source retry and point cache; earth-depthsource.js now listed in candidate-files.json); candidate regression `v23_candidate.test.cjs` (earth-089). + `source-down/apply_ds_null.py` (GEBCO point null counted as failure; found by headless scenario C). + `review090/apply_review090.py` (fixes from review earth-090; regression earth-091). + `tile-seam/apply_tile_seam.py` (347549e, Terrain Tiles seam label; regression earth-092).
earth-natural.js, earth-query.js, earth-locale.js, plus new earth-runtime/assets/data/earth/island-shapes.json and group-shapes.json.
Sizes and hashes before/after: `candidate-files.json`.

Panorae page and controls: Earth runtime (/earth-runtime/) location query panel, row "Nearby named feature" /
附近地名; new class "island" / 岛屿; no new toolbar control, no globe label (globe rendering unchanged).

## Checks so far

- Node, no browser: the candidate matcher (V23 earth-natural.js + patches) gives identical results to the Earth branch
  matcher (5e7b95d) on the 4,240-point global grid and the island test points (Taipei 台湾, Palermo, Sapporo, Hobart,
  Colombo, Crete 克里特, Tenerife 特內里費島; North Sea and Taiwan Strait stay seas).
- Earth branch regressions: earth-053 56/56 (VM), earth-054 58/60 (VM, only the 40 ms timing checks: 51 ms on a busy
  VM; host 8 ms), earth-055 67/67 local and on the VM (islands + prefilter + earth-054 checks; VM timing checks passed).
- Headless V23 browser checks: started 12:46 PT, stopped by me at about 12:58 because the host CPU was at 99 % (other
  work; standing rule: no high-load tests on a saturated host). To run when the host is free: `ui-crawl.mjs` (every
  tab, sub tab and control, dialogs and return paths) on V23 and on the candidate, and the query audit.

## Rollback

The candidate only adds lines to three runtime files and adds one data file. Rollback = serve the V23 files with the
hashes `site-a/*` in `candidate-files.json` and remove island-shapes.json and group-shapes.json. Partial rollback: an undersea result's
`land` field and the island loop are separate blocks; without island-shapes.json the island loop finds no outlines
(loadShapes failure is caught) and the panel behaves as V23 plus undersea-land.
