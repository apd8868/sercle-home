# Sercle Commerce — interface My Sercle needs (requirements, not an implementation)

Status: **connected by Owner order SERCLE-ACCOUNT-COMMERCE-INTEGRATION-060 (item 1)** once released: `window.SERCLE_COMMERCE = { baseUrl: 'https://commerce.sercle.com' }`, and `https://commerce.sercle.com` is in `connect-src` of `account.html` and `vercel.json` only (no public page's own CSP). CI accepts only `null` or exactly that value. Commerce runs PayPal **sandbox** only: buying paths and prices on sale answer `NOT_AVAILABLE` to everyone not on Commerce's server-side test-account list, so the page shows no prices, test products or buy buttons to the public.

This document states what My Sercle will read. The client side of the boundary already exists: `assets/js/mysercle/commerce.mjs`, covered by local synthetic layout checks.

## 1. Principles

1. **Commerce is the authority.** Rights, memberships, balances and orders come only from Commerce, computed on the server. My Sercle and platforms never grant or infer rights from client configuration.
2. **Read-only for My Sercle (v1).** Only `GET`, with one exception: plan changes (§6a). Buying, cancelling, refunding, changing payment methods and payouts are separate, later flows. Each will need Owner approval, a payment provider and fresh-authentication rules.
3. **The person's own data only.** Every endpoint is `/v1/me/...`. There is never an account id in the URL or body: the person is the signed-in session.
4. **No card data.** Commerce returns card `brand`, `last4`, `expMonth` and `expYear` at most. Full numbers and CVC never reach Sercle servers: the payment provider tokenizes them.
5. **Not in Account.** Commerce keeps its own store, linked to Account by `principal_id`. Account's schema does not change.

## 2. Authentication

My Sercle calls Commerce from the browser with `credentials: 'include'` and `redirect: 'error'`. Options for Commerce to identify the person, to be decided:

- **A (recommended).** Commerce trusts the Sercle Account session through Account's platform ticket (`platform-ticket`, which needs `authority.platform`). Commerce runs as a registered platform and exchanges the ticket for its own short session cookie on its own origin. There is no token in browser storage.
- **B.** Commerce is served under `accounts.sercle.com` and shares the session. This is simpler, but it puts commerce in the Account deployment, against the boundary rule.

Either way:
- CORS allows only `https://sercle.com` and the platform origins in `links.json`;
- `Access-Control-Allow-Credentials: true`;
- CSRF protection on every future write;
- `connect-src` in `account.html` and `vercel.json` gains the Commerce origin. This is a reviewed change, and CI checks it.

## 3. Envelope

Every response:

```json
{ "status": "OK" | "NOT_AVAILABLE" | "ERROR", "data": { … }, "nextCursor": "opaque or null", "code": "ERROR_CODE (on ERROR)" }
```

- `NOT_AVAILABLE` (or HTTP 404/501): the area is not offered yet. My Sercle shows "Not available yet".
- `ERROR`, or Commerce unreachable: My Sercle shows the same calm "Not available yet" (ORDER 060: no error boxes). It never shows partial or guessed values.
- `401` / `SESSION_INVALID`: My Sercle asks the person to sign in again.
- Lists are paged with `?cursor=` (opaque, at most 200 characters). Default page size is 20.
- Times are ISO 8601 UTC. Money is `{ "amountMinor": 1299, "currency": "USD", "exponent": 2 }`: integer minor units, ISO 4217 currency, and `exponent` when the currency is not 2-decimal. My Sercle only formats it.

## 4. Endpoints and fields

| Area | Endpoint | `data` |
|---|---|---|
| Membership | `GET /v1/me/membership` | `memberships[]`: `id, name, platform\|null (null = all Sercle), status (active\|trial\|canceled\|expired), startedAt, renewsAt\|null, endsAt\|null, price (money)\|null` |
| Products & Access | `GET /v1/me/entitlements` | `rights[]` (see §5) |
| Usage & Credits | `GET /v1/me/usage` | `meters[]`: `id, name, unit, used, included, period {start, end}`; `credits {balance, expiresAt\|null}\|null` |
| AI Credits history (060) | `GET /v1/me/credits` | `balance, held, entries[]`: `id, at, kind (added\|used\|removed\|expired), credits (signed), description, platform\|null, status (in-progress\|done\|returned, used only), orderId\|null`; newest first, paged on `entries` |
| Purchases | `GET /v1/me/purchases` | `orders[]`: `id, at, title, kind (§6), platform, total (money), status (paid\|refunded\|pending\|failed), state (awaiting-payment\|processing\|paid\|partially-refunded\|refunded\|expired\|canceled\|review; older Commerce: absent), receiptUrl\|null, payUrl\|null, payBefore\|null`; the page shows `state` when it is there, otherwise `status`, and never works one out; `payUrl` only while the order can be paid |
| Billing & Payments | `GET /v1/me/billing` | `payments[]`: `id, at, description, amount (money), status, invoiceUrl\|null`; `methods[]`: `brand, last4, expMonth, expYear` |
| My Library | `GET /v1/me/library` | `items[]`: `id, title, kind (§6), creator\|null, platform, scope (§5), acquiredAt, expiresAt\|null, openUrl\|null` |
| Seller Center | `GET /v1/me/seller` | `status (none\|pending\|active\|suspended), listings, balances {pending (money), available (money)}, payoutsEnabled: false` |

`receiptUrl`, `invoiceUrl` and `openUrl` must be `https` URLs on a Sercle origin. This release does not show them yet; when it does, it will link only allowed Sercle origins.

## 5. Rights (SERCLE-MY-ACCOUNT-001 §6)

Each right:

```json
{ "id": "…", "product": "The Long Orbit", "platform": "Reading", "scope": "access|ownership|license|commercial",
  "source": "membership|purchase|grant|promotion|included", "sourceRef": "order or membership id",
  "startsAt": "…", "endsAt": "…|null",
  "restrictions": [ { "type": "age|region|product|devices|seats", "value": "…", "note": "human-readable" } ] }
```

- Age restrictions use Account's age class (`ADULT` / `MINOR`), read by Commerce on the server.
- Regions use ISO 3166-1 codes.
- My Sercle shows source, scope, dates and restrictions exactly as given.

## 6. Item kinds, including the future reading platform

`ebook`, `audiobook`, `reading-membership`, `author-work`, `publishing-license`, `membership`, `credits`, `digital-asset`, `model`, `video`, `music`, `world-access`, `other`.

My Library filters by kind. A publishing licence uses `scope: "license"` and `expiresAt`. An author's own works use `kind: "author-work"`, `scope: "ownership"`.

## 6a. Plan changes (MASTER-026; built for the test environment, not authorized for production)

| Request | Body | Answer |
|---|---|---|
| `GET /v1/me/plans` | – | `current {planId, name, interval, price, monthlyCredits, periodEndsAt, ending}\|null`, `open {…change, status (scheduled\|awaiting-payment), payUrl\|null, payBefore\|null}\|null`, `plans[]` (changes the person can choose now), `reason\|null`, `firstPurchase {open {plan, payUrl}\|null, plans[]}\|null` (MASTER-031: what a person without a membership may buy; `plan` = `planId, name, interval, price` before tax, `monthlyCredits, autoRenew`; null for a member; bought with `POST /v1/me/checkout {planId}`) |
| `POST /v1/me/plan-change` | `{planId, effective, dueMinor, priceMinor}`: exactly what the person confirmed | as above, or `409 QUOTE_CHANGED`, `CHANGE_ALREADY_OPEN`, `TOO_MANY_CHANGES` (ten new changes a day), … |
| `POST /v1/me/plan-change/withdraw` | `{}` | as above, or `409 NO_OPEN_CHANGE` |

A change: `planId, name, interval, price, monthlyCredits, kind (upgrade\|downgrade\|interval), effective (now\|period-end), effectiveAt, credit, due, creditsReplaced`.

- Every `POST` needs an allowed `Origin`, the Commerce session and `x-sercle-csrf`. `x-sercle-person` can only refuse.
- Without a payment provider the answer is `NOT_AVAILABLE`. New changes also need the `checkout` switch of platform `sercle` in Commerce Admin, which is off by default.
- Asking changes nothing. The plan changes only when the provider confirms the exact payment. `payUrl` is the provider's own https page.

## 7. Not in v1 (each needs its own Owner approval)

- Checkout and charging.
- Cancelling a subscription. Plan changes (§6a) are built, but production use still needs its own approval.
- Refunds.
- Adding or removing payment methods (through the provider's hosted page).
- Seller onboarding and KYC.
- Payouts (the button stays disabled).
- Invoices as files.
- Family and organization billing.

## 8. Acceptance for connecting Commerce (later)

- Contract tests for each endpoint against §3–§6.
- CORS and credential tests from `sercle.com` and from one platform.
- Proof that `/v1/me/*` returns only the session's own data (a second test person sees nothing of the first).
- No card number or CVC in any response or log.
- My Sercle browser acceptance re-run with Commerce in a test environment.
- The `commerce-config.js` and CSP change goes through a PR, then Owner approval, then deployment.

## Refund requests of digital orders (GAP-045)

`/account/purchases/ord_…` (linked as "Details and refund" in Purchase history, digital items only) shows the order and a Refund panel (`assets/js/mysercle/refunds.mjs`). It first reads the order with one direct `GET /v1/me/orders/ORDER` (same row as a purchases entry, `data.order`; `404 UNKNOWN_ORDER` for an unknown or not-yours order, shown as "This order was not found."; offline or other errors show the usual "not available" wording). Only an older Commerce without that route (route-level `NOT_FOUND` or `NOT_AVAILABLE`) makes the page fall back to following `GET /v1/me/purchases` pages, at most 25. It uses `GET|POST /v1/me/orders/ORDER/refund-request` and `POST …/answer`, `…/withdraw`, `…/appeal` (Commerce `docs/v1/PAYMENTS.md`). Reasons: `not_as_described`, `cannot_open_or_use`, `duplicate_purchase`, `not_received`, `other`; text at most 300 characters. The page shows the state in plain words, the denial reason Commerce names, the information request with one answer per round, Withdraw while the request is open, and one Appeal after a denial. Appeal wording is fixed: "Use the appeal button in this order, or write to support@sercle.com." No response time is named. Made or shipped goods (`physical-good`, `handmade`, `custom-made`, `creative-service`) keep their own help path in the order tracking. Test: `node --test scripts/mysercle-refunds.test.mjs`.

## ORDER 060 — what each My Sercle area reads

| Area | Reads |
|---|---|
| Membership | `/v1/me/membership`; active rights = `source: "membership"` rows of `/v1/me/entitlements` in their dates; plan picker `/v1/me/plans` (test accounts only, otherwise hidden) |
| AI Credits | `/v1/me/usage` (balance, this month) and `/v1/me/credits` (history, "Show more" by `nextCursor`) |
| Orders | `/v1/me/purchases` (paged, "Show more"); one order `/v1/me/orders/ORDER` |
| Purchase rights | `source: "purchase"` rows of `/v1/me/entitlements` (Products & Access) |
| Refunds | `GET\|POST /v1/me/orders/ORDER/refund-request` on the order page; the list shows the order status (`refunded`) |

The Commerce session: `POST /v1/session/begin` → binding; Account `POST https://accounts.sercle.com/v1/sercle-web/platform-ticket` (with Account's CSRF) → one-time ticket; `POST /v1/session {ticket}` → `csrf` + HttpOnly cookie on commerce.sercle.com; later pages `GET /v1/session` with `x-sercle-person`. No Account token is sent to Commerce or stored by the page. Test: `node --test scripts/mysercle-commerce-060.test.mjs`.
