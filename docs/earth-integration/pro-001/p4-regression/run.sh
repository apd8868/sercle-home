#!/bin/bash
# Phase-4 regression: all earlier suites plus P4 (wind, seafloor names, radiosonde), sequential, headless simulation, candidate build.
export CAND=/c/GitHub/worktrees/sercle-home-earth-pro-001/panorae-candidate
R=/c/GitHub/worktrees/earth-ae-tasks/pro-001/regress4; : > $R/summary.txt
for t in p2split/p2split gibs/gibs space/sw geo/geo events/ev p25/p25 history/hist future/fut research/rl cme/cme p3/reg t4d/t4d nav/nav dialogs/dialogs split/split fault/fault density/density backside/probe wind4/w seafeat/sf raob/raob; do
  d=${t%/*}; f=${t#*/}; cd /c/GitHub/worktrees/earth-ae-tasks/pro-001/$d
  s=$(date +%s); A=reg4; [ "$f" = probe ] && A="reg4 $CAND/earth-runtime/assets/js/pages"; timeout 900 node $f.mjs $A > $R/$d.log 2>&1; rc=$?
  echo "$t rc=$rc $(( $(date +%s)-s ))s | $(grep -i -E "^pass|pass [0-9]+ ?/|[0-9]+/[0-9]+ pass|summary" $R/$d.log | tail -1 | cut -c1-160) | FAIL lines: $(grep -c '^FAIL' $R/$d.log)" >> $R/summary.txt
done
echo DONE >> $R/summary.txt
