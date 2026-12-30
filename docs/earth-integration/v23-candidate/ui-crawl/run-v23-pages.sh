#!/bin/bash
# Owner-approved 2026-12-29 12:59 PT: V23 per-page headless crawl, production and candidate, zh and en, only when host CPU < 60%.
# Each run bounded (TMAX 900 s). Waits up to 6 h in total for low CPU, then stops.
cd /c/GitHub/worktrees/earth-ae-tasks/integration-v23/ui-crawl
C=$(cygpath -m ../islands/site-b/earth-runtime/assets/js/pages); D=$(cygpath -m ../islands/site-b/earth-runtime/assets/data/earth)
STAMP=$(date +%Y%m%d-%H%M); DEAD=$(( $(date +%s) + 21600 ))
cpu(){ powershell -NoProfile -Command "(1..5|%{(Get-CimInstance Win32_Processor|Measure-Object LoadPercentage -Average).Average;Start-Sleep 3}|Measure-Object -Average).Average"; }
for job in prod-zh prod-en cand-zh cand-en; do
  while :; do l=$(cpu); l=${l%%.*}; echo "$(date +%H:%M:%S) $job cpu=$l"; [ "$l" -lt 60 ] && break; [ $(date +%s) -gt $DEAD ] && { echo "deadline: stop before $job"; exit 3; }; sleep 300; done
  lang=${job#*-}; out=runs/$STAMP-$job.json
  if [ ${job%-*} = cand ]; then QLANG=$lang QDATA=$D TMAX=900 timeout 1200 node crawl.mjs $out $C; else QLANG=$lang TMAX=900 timeout 1200 node crawl.mjs $out; fi
  echo "$(date +%H:%M:%S) $job rc=$?"
done
echo done
