# Buyer refund, appeal and status pages: real-browser acceptance runbook (GAP-045)

Status: runbook only. Nothing in this document has been run. Written 2026-12-16 from the repositories and the executor's own records.

## Conclusion

The isolated route IS confirmed in the records, and a working precedent exists:

- The executor SERCLE-AE-V1 (Hyper-V VM) is running. `sercle.py status --json` (read-only) showed `vm: running`, `vm_heartbeat: OK`, `gate_running: true`, `stopped: false`, `guest.desktop_session: true`, and a slot plan of three `bg` slots plus one `gui` slot (`gui-1`).
- Job `account-payment-0009` (2026-12-16, result `E:\Sercle\AE\results\result-account-payment-0009-executed-0`) did exactly this kind of job: it carried the static site (`web/`) and a Commerce checkout (`commerce/`) in `input\`, ran a Node script (`verify.mjs`) inside the VM, started the servers on VM loopback, drove headless Microsoft Edge over DevTools, and delivered screenshots, frames, a video and `report.json` in `outbox\result\out\`. It ended `EXECUTED`, hidden check `passed`.

What is NOT yet confirmed (must be resolved by the job itself, not assumed):

1. No refund-capable harness exists yet. No `tools/dev-*.mjs` in Commerce `main` (123cc80) seeds a paid digital order and drives `/v1/me/orders/ORDER/refund-request`. The job must add one (see "Bundle").
2. Whether this job needs the `gui` lane (`needs_desktop: true`, headed browser, one at a time) or may run headless in a `bg` slot as 0009 did. The 0009 record shows `program: node-script` with no desktop flag. Headless Edge is enough for screenshots; use the `gui` lane only if a headed window is wanted.
3. The `account-payment-0009` task.json itself was not found on disk (only its receipt and manifest). Use the template and the 0009 receipt (`program: node-script`, `params: {script: verify.mjs, args: []}`, limits `max_seconds 900, memory_mb 4096, max_processes 64, max_log_mb 256`, shared bundle `ffmpeg` id `9c0d3b4d079c66759dfad0959515ce51cf3cd57977c7586579812650f1ab0021`).

## STOP rule

If at any point the isolated route cannot be confirmed (`status --json` shows `stopped: true`, `vm` not `running`, heartbeat not `OK`, `desktop_session` false for a headed job, or the task is `REJECTED`, `FAILED` with "GUI isolation not proven", or never leaves `QUEUED` for over an hour), the browser acceptance step is BLOCKED. Report it, with the status output. Never open a browser, a window or any GUI on the Owner's desktop as a fallback, never run `Start-Process`, `start`, a `.cmd` launcher or the in-app browser on this PC for this acceptance. Node unit tests (`node --test scripts/mysercle-refunds.test.mjs`) do not count as browser acceptance and may run locally because they open no window.

Other limits: do not raise `max_cost_usd`; use the deterministic mode (no model); one GUI/port-8831 task at a time; do not install anything in the VM; do not read or cancel another platform's task; keep the `cancel_token` private.

## How to submit

Everything runs as the Windows user apd88 on the host. Docs: `C:\Sercle-Test-VMs\Sercle-AE-V1\PLATFORM-INTEGRATION.md` (sections 1, 1b, 2 to 5, "GUI deterministic tasks").

```
PY=C:\Users\apd88\AppData\Local\Programs\Python\Python312\python.exe
V1=C:\Sercle-Test-VMs\Sercle-AE-V1
%PY% %V1%\sercle.py status --json                 # check the route first (read-only)
%PY% %V1%\sercle.py submit <task-folder>          # prints: queued task-<id>.zip cancel_token=<token>
%PY% %V1%\sercle.py status --json                 # poll every 1-5 min; find the id in tasks[]
%PY% %V1%\sercle.py result <id>                   # {"ready": true, "result_dir": ...}
%PY% %V1%\sercle.py cancel <id> <cancel_token> [reason]
```

`Submit-Task.cmd <folder>` is the drag-and-drop wrapper for `submit` (it pauses for a keypress, so use the Python command in scripts). Do not run it with a GUI.

Task folder (build it outside any repo, on D: or E:, check `python C:\Sercle-Test-VMs\Sercle-AE-V1\host\disk_gate.py --path <dir> --need-gb <N>` first):

```
<folder>\task.json
<folder>\input\...            files copied to the VM workspace
<folder>\acceptance\check.py  hidden check, exit 0 = accepted
```

task.json (deterministic, no model, id must start with the platform name, 3 to 61 chars of a-z 0-9 and `-`, never reused):

```json
{"id": "account-refund-ui-0001",
 "kind": "deterministic",
 "program": "node-script",
 "params": {"script": "verify.mjs", "args": []},
 "cwd": ".",
 "check": ["{python}", "{acceptance}/check.py", "{workspace}"],
 "limits": {"max_seconds": 900, "memory_mb": 4096, "max_processes": 64, "max_log_mb": 256},
 "shared_inputs": {"ffmpeg": "9c0d3b4d079c66759dfad0959515ce51cf3cd57977c7586579812650f1ab0021"}}
```

Optional: `input_sha256` to pin hashes. For a headed window add `"needs_desktop": true` (gui lane, 1 at a time, isolation proof is checked, program fails if not proven). Omit `shared_inputs` if no video is needed.

Results land in `E:\Sercle\AE\results\result-<id>-<stage>-0\` with `outbox\receipt.json`, `outbox\result\...` (your program's workspace output), `evidence\`, `delivery-manifest.json`, `SHA256SUMS.txt`, `HOST-VERIFY.json`. `EXECUTED` means program exit 0 and hidden check passed; it is not a formal acceptance, the Owner's acceptance comes from the screenshots and report.

## What the job must bundle (in `input\`)

| Folder | Source | Notes |
|---|---|---|
| `web/` | export of this branch `web/gap-closure-045` (head after the brand commits), at least `account.html`, `assets/`, `public/`, `docs/my-sercle/` as used | static site, same shape as 0009's `web/` (the dev harness refuses a dir without `account.html`) |
| `commerce/` | Commerce `main` (123cc80 or newer): `src/`, `config/`, `admin-console/`, `tools/`, `package.json` | real Commerce API with `/v1/me/orders/ORDER/refund-request[/answer\|withdraw\|appeal]` and the Admin actions `refund.deny`, `refund.request_info`, `order.refund` |
| `verify.mjs` | new, written for this job | starts the servers, drives Edge, writes `out\` |

Export with `git archive` or a file copy of tracked files only. No `.git`, no `node_modules` (the VM has Node v24.19.0 `node.exe` only, no npm; Commerce and the site use only built-ins), no keys, no real data. Keep relative paths under about 150 characters.

Servers (all on VM loopback, started by `verify.mjs`, the same ports as 0009): site `127.0.0.1:8791`, Commerce `127.0.0.1:8792`, simulated processor `127.0.0.1:8793`, Commerce Admin `127.0.0.1:8790`. Start from `commerce/tools/dev-mysercle.mjs <site-dir> 8791 8792` or `dev-earnings.mjs` as the base: it serves the site with `window.SERCLE_COMMERCE = { baseUrl }`, widens only `connect-src` to the local Commerce origin, and signs in one synthetic person through the platform-ticket stand-in. The new harness seeds, through Commerce's own operations only: one paid digital order, one paid made/shipped order (kind `physical-good` or `handmade`), and drives the Admin side with two synthetic admins. No real money, card, bank, account or person; no network egress is needed or allowed (no `egress` key).

Browser: Microsoft Edge in the VM (`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`), headless (`--headless=new --remote-debugging-port=0 --user-data-dir=<tmp>`), driven over DevTools, as in 0009's `verify.mjs`. Use `Emulation.setDeviceMetricsOverride` for widths, `Page.captureScreenshot` for stills, real `Input.dispatchMouseEvent` and touch events for clicks. Do not use `owner_input` (no DevTools switch allowed there; not needed).

## Scenario list

For each scenario capture a screenshot at desktop (1280x900) and phone (390x844, deviceScaleFactor 2, mobile) width, and assert the listed facts from the page text and DOM. Pages: My Sercle Purchases, the order, panel "Request a refund" (web `assets/js/mysercle/refunds.mjs`).

1. Panel hidden for non-digital: the made/shipped order shows no refund panel and keeps its own "Help, refund or dispute" path. The digital order shows "Request a refund".
2. Submit: no reason selected shows "Please choose a reason from the list."; choose a reason, add a note (check the 300-character counter), "Send request" shows "Your request was sent." and the status "Your request is with Sercle" with "Withdraw". A second submit shows "You already had a request open for this order."
3. Information requested and answer: Admin runs `refund.request_info`; the page shows "Sercle needs more from you", the question, the round, an answer box. Answer once, the page returns to open; a second answer to the same question is refused in plain words; after 3 rounds no more are asked.
4. Approved: Admin approves (`order.refund`, two admins); page shows "Your refund request was approved", "The refund is recorded under this order.", no buttons.
5. Denied with reason and appeal: Admin runs `refund.deny` with a code from the list (and a note for `other`); page shows "Your refund request was not approved", the reason label and note, the fixed text "Use the appeal button in this order, or write to support@sercle.com." and one "Appeal" button. The admin who denied cannot decide the appeal (record in the report, check via Admin).
6. Appealed: press Appeal (optional text); status "Your appeal ..."; the Appeal button is gone; a second appeal is refused. A denial that cannot be appealed shows no Appeal button.
7. Withdrawn: from open, press Withdraw, the confirm dialog appears first, then "withdrawn" status and no further buttons.
8. Errors: unknown order (404) shows "This order was not found."; a refused kind shows "This order has its own help and refund path in Purchases."; Commerce stopped (503/unreachable) shows "This is not available right now. Nothing was changed. Please try again later."; offline (`Network.emulateNetworkConditions` offline) shows "You seem to be offline. Nothing was sent."; purchases that cannot be read fail closed (no panel, no form).
9. Whole run, all states: no raw error code (for example `NOT_REFUNDABLE`) is ever visible; no response time is promised anywhere (no "within", "hours", "days", "business day" about replies); contact is only `support@sercle.com` and the order appeal button; no card or bank number appears in any request; zero console errors and zero uncaught exceptions (ignore `/favicon.ico` only).

Also per page: keyboard focus moves to the new status heading after each answer (h3 gets focus); layout check at 390 px: no horizontal scroll (`document.documentElement.scrollWidth <= innerWidth`), buttons at least 44 px high.

## Evidence to deliver (in `out\`)

- `out\shots\NN-<scenario>-desktop.jpg` and `NN-<scenario>-phone.jpg`, one pair per scenario above (about 18 images).
- `out\report.json`: `{checks, failed, problems, results[]}` as in 0009; `out\server.log`.
- Optional `out\<name>.mp4` made from `out\frames\` with the shared ffmpeg bundle (`SERCLE_TOOL_FFMPEG`); keep under 30 MiB if it goes to the Owner's phone.
- Host side after delivery: `result <id>` shows `ready: true`, `HOST-VERIFY.json` passes, `sha256sum -c SHA256SUMS.txt` is clean.

## Pass criteria

- Task stage `EXECUTED`, `program_succeeded`, `hidden_check: passed` (the hidden check reads `report.json`: `failed == 0`, `problems == []`, all nine scenario groups present, every expected screenshot present and non-empty).
- Every scenario above passes at both widths; no raw codes, no promised response time, no money moved by the page.
- Receipt shows no `egress` and no refused hosts; no real data in the bundle.
- Report to the Owner lists the result folder path, the receipt `result_hash`, the screenshots, and any scenario that was not run.

## Not done here

This document does not submit anything. The harness `verify.mjs`, the refund-seeding Commerce tool and `check.py` are still to be written; they are the only missing pieces besides confirming the lane choice at submit time.
