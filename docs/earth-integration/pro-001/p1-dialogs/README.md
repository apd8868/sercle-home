# P1.6 / P1.9 / P1.10 / P1.11 evidence (headless simulation, software GL, 2027-01-01 ~00:40 PT)

| Item | Test | Production (V24) | Candidate |
|---|---|---|---|
| P1.6 dialog close + focus return (Enter / Escape, 4 pages × 3 modes) | p1-dialogs/dialogs.mjs | 4/5; study-region dialog drops focus to BODY | 5/5 |
| P1.6 nested dialog (Escape returns to the one underneath, then to the opener) | same | fails: first Escape closes everything, focus on BODY | passes |
| P1.10 SST and sea ice independent (5 on/off states) | p1-split/split.mjs | 3/5: either box turns both layers on or off | 5/5 |
| P1.9 data-kind tag on layer rows | p1-split (row text) | none | "日分析" on SST and sea-ice rows; all connected rows tagged, unconnected = 未接入 · 设计参考 |
| P1.11 source failure text (host blocked) | p1-fault/fault.mjs | no failure line shown in the 3 cases (GIBS case only partly comparable: no sst key) | 3/3: source — reason (checked HH:MM UTC) · fallback |

Page: Panorae all globe pages; toolbar: left layer panel, right data-status panel, dialogs.
