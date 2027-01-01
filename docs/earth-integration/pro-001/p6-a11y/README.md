# P6.3 accessibility (EARTH-PRO-001), 2027-01-01 ~14:30 PT — automated checks, headless Chromium (simulation)
Not a screen-reader test and not a WCAG audit by a person; these are the checks a script can make reliably.
Pages: Global Events, Weather, Oceans, Research Lab, Future Earth, Space Weather (shell and globe frame).

| Check | Result |
|---|---|
| visible controls without an accessible name | 0 on all 6 pages (the engine logo link was the last one; fixed b16ca44) |
| `<html lang>` in shell and globe frame | zh-CN in both; switching to English sets `en` in both |
| keyboard: Tab (80 presses) reaches main nav, layer toolbar and globe-frame controls; no trap | yes on all 6 (37–59 distinct stops) |
| every keyboard stop shows a visible focus indicator | **before: 2–4 stops per page without one** (all in the globe frame: logo link, "探索街道", projection year, SSP select); **after: 0** |
| text below WCAG contrast (4.5:1 normal, 3:1 large), computed from colours | 0 of 83–169 text elements per page |
| images without alt | 0 |

Fix: the globe frame now has the same `:focus-visible` gold ring as the shell (embedded.css). Mouse clicks show no ring.
