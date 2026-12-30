# V23 per-page crawl (2026-12-29)

Owner approval 2026-12-29 12:59 PT ("允许"): V23 per-page browser tests, production and candidate, zh and en, run automatically
when host CPU < 60 %. Local headless Chromium (simulation, not a real device, not the VM), fresh browser context per run,
downloads and file choosers cancelled, never leaves panorae.sercle.com, no account, no saved data.

- `crawl.mjs`: for each top tab (#tabs), each mode (#modes: Explore, Learn, Research) and each science view (#science-tabs),
  clicks up to 12 visible controls per area (#left, #visual, #right, .timeline, #science-workspace, #workbench-bar); after
  each click closes dialogs and restores fullscreen and collapsed panels. Candidate runs route the V23 candidate site-b
  earth-*.js and assets/data/earth/*.json in place of production files.
- `run-v23-pages.sh`: CPU-gated runner (5 min checks, 15 min per run).
- `results-20261229.json`: summary of the 4 runs.

| run | clicks | page errors | dialogs left open | notes |
|---|---|---|---|---|
| production zh | 389 | 0 | 0 | 61 CSP inline-style reports, 18 connection resets |
| production en | 394 | 0 | 0 | 78 CSP inline-style reports |
| candidate zh | 389 | 0 | 0 | 42 CSP inline-style reports, 37 connection resets |
| candidate en | 392 | 0 | 0 | 79 CSP inline-style reports |

All runs: Through Time and Space Weather have no Earth frame (by design: earth-bridge.js page list). Timeline play / minus /
plus time out once per run, only on Through Time / Explore right after "Learn about this topic" switches to Learn mode
(final-ux.js:64); the crawler's element list is stale after the re-render, and the same buttons click fine elsewhere
(69 timeline clicks per run). Connection resets are host network (EOX tiles), not page errors.
An earlier run (12:59, production zh) was tool-broken (7 clicks: #tabs rebuilt on navigation, fullscreen not restored)
and is not counted.

Timeline probe (2026-12-29 20:5x PT, local headless, production, zh; timeline-probe.mjs / timeline-probe-zh.json): Through Time /
Explore -> "Learn about this topic" switches to Learn; afterwards play, minus and plus are visible, enabled and not covered
(elementFromPoint), and fresh clicks all succeed, 0 page errors. The crawl timeouts were the crawler clicking during the
re-render, not a page defect.
