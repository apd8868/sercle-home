# P1.5 Research-mode switching (EARTH-PRO-001 phase 1) — not reproduced

Page: Panorae top mode buttons 探索 / 学习 / 科研, the 科研 tab (#research-lab), right-panel 进入科研模式, science tabs,
事件中心, six topic pages (global events, oceans, future Earth, space weather, research lab, living Earth).

Stress test (headless simulation, software GL): 60 random rounds per language in zh, en and ja.
- Actions: hash navigation, a mode click, rapid triple clicks, the research tab, the last science tab, the event centre.
- Checks after each step: body mode, the active button, the science-tab count allowed for the mode, non-empty left and
  right panels, and, on pages with a globe, that the globe frame is present and ready.

| build | checks | failures | page errors |
|---|---:|---:|---:|
| production V24 | 180 | 0 | 0 |
| candidate | 180 | 0 | 0 |

The 进入科研模式 button switches to research mode; this was checked separately on 未来地球.
No intermittent failure was reproduced. The test stays as a regression check for phase 6. If the Owner has a concrete
sequence (page, language, device), it will be replayed here.
