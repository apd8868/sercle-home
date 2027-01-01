# P1.4 Globe / street map switching and navigation (EARTH-PRO-001 phase 1)

Page: Panorae 全球自然事件 and 地球全景: top 街道地图 / 三维地球, earth frame 选择地点 and 探索街道, 重置视图, 全屏, 事件中心, tabs, browser Back / Forward.

Headless simulation (not a real device), 2026-12-31 23:3x PT. 18 scripted steps, each checked against its expected state.

| step | production | candidate |
|---|---|---|
| start #global-events | pass | pass |
| street map on | pass | pass |
| back to globe | pass | pass |
| place selected: 东京 | pass | pass |
| explore street from place (3D street level) | pass | pass |
| street map at Tokyo | pass | pass |
| globe follows the panned street map (east of Tokyo) | pass | pass |
| reset view | pass | pass |
| fullscreen on | pass | pass |
| fullscreen off | pass | pass |
| event centre | pass | pass |
| Back -> globe | pass | pass |
| Forward -> event centre | pass | pass |
| Back again | pass | pass |
| tab Earth systems | pass | pass |
| street on Earth systems | pass | pass |
| Back from street page -> global events globe | pass | pass |
| Forward -> Earth systems (globe or street restored) | pass | pass |

Result: 18/18 pass on both, 0 page errors. No defect reproduced; the candidate changes (P1.1, P1.2, P1.8) do not regress navigation.
The street map and globe stay in step both ways: panning the street map east moves the globe camera east on return.
Not covered here: GPS locate (no geolocation in headless; camera=(), geolocation=() policy), touch and mobile layouts (phase 6).
