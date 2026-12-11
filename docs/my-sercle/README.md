# My Sercle — integration standard for Sercle platforms

My Sercle (`https://sercle.com/account`) is the one place where a person manages their Sercle Account, and later their memberships, purchases, library and sales, for every Sercle platform. Platforms do not build their own account centre. They link to My Sercle and show the standard user menu.

Format `sercle.my-sercle.integration.v1` · SERCLE-MY-ACCOUNT-001/002 · release candidate branch `web/my-sercle-001`.

## 1. Who owns what

| Layer | Owns | Does not own |
|---|---|---|
| **Sercle Account** (`accounts.sercle.com`) | Identity, sign-in, sessions, profile, age status, deactivation and deletion, data export | Prices, orders, payments, rights, balances: these never go into Account |
| **My Sercle** (`sercle.com/account`) | The user interface for all of the above, and for Commerce data | No data of its own. It stores nothing except a short "which section" note while you sign in |
| **Sercle Commerce** (not built) | Memberships, rights, usage and credits, orders, payments, library, seller accounts and payouts | Identity: it relies on Account for who the person is |
| **Each platform** | Its own product settings (for example Loop's feed settings) | Identity, security and commerce screens: it links to My Sercle for these |

## 2. Stable links

All links are in [`links.json`](links.json). It is generated from `assets/js/mysercle/sections.mjs`, and CI checks that it is current. Never build these URLs by hand.

| Section | Link | Backed by | Today |
|---|---|---|---|
| Overview | `https://sercle.com/account` | Account | Live |
| Personal Information | `…/account/personal-information` | Account | Live |
| Membership | `…/account/membership` | Commerce | Not available yet |
| Products & Access | `…/account/products-access` | Commerce | Not available yet (public platform status is shown) |
| Usage & Credits | `…/account/usage-credits` | Commerce | Not available yet |
| Purchases | `…/account/purchases` | Commerce | Not available yet |
| Billing & Payments | `…/account/billing` | Commerce | Not available yet |
| My Library | `…/account/library` | Commerce | Not available yet |
| Seller Center | `…/account/seller` | Commerce | Not available yet |
| Security | `…/account/security` | Account | Live |
| Privacy & Data | `…/account/privacy` | Account | Live |
| Preferences | `…/account/preferences` | reserved | Not available yet |
| Notifications | `…/account/notifications` | reserved | Not available yet |
| Help & Support | `…/account/help` | sercle.com | Live |

Reserved for later: `family`, `organization`, `developer`, `verification`, `activity`. Each shows "Not available yet".

### Return to the platform

Add `?return_to=<encodeURIComponent(full page URL)>` to any link. My Sercle then shows "Back to <Platform>".

A return link is accepted only when all of the following hold:
- it is an absolute `https:` URL;
- its origin is exactly one of `links.json → returnOrigins`;
- it has no user name, password or port;
- it is at most 2048 characters, with no control characters or backslashes.

Anything else is ignored silently. My Sercle never redirects automatically: the person chooses the "Back" link.

A new platform origin, for example a reading platform, must be added to `RETURN_ORIGINS` in `assets/js/mysercle/routes.mjs` through a reviewed change.

### Signed out

A My Sercle link opened while signed out shows "Sign in to Sercle". After the Sercle sign-in page, the person comes back to the section they asked for, with the same return link. The note lives in `sessionStorage` for 15 minutes and is used once.

## 3. The standard user menu

`assets/js/mysercle/user-menu.mjs` defines `<sercle-user-menu>`. It needs `sections.mjs` and `routes.mjs` next to it. Copy all three files unchanged: the integration check compares hashes.

```html
<sercle-user-menu platform="Loop"></sercle-user-menu>
<script type="module">
  import './my-sercle/user-menu.mjs';
  import { createBrowserClient } from './vendor/sercle-account-client-1.5.0.mjs';
  const menu = document.querySelector('sercle-user-menu');
  menu.client = createBrowserClient({ baseUrl: 'https://accounts.sercle.com', clientId: 'loop-web' });   // the platform's own client
  menu.addEventListener('sercle-signout', (e) => { e.preventDefault(); loopSignOut(); });               // the platform's own sign-out
</script>
```

**What it shows**
- **Signed out:** "Sign in". Cancel the `sercle-signin` event to use the platform's own sign-in.
- **Signed in:**
  - identity: display name and @handle;
  - "Membership: not available yet";
  - links: My Sercle, Membership, Purchases, Usage & Credits, Account settings, Security, Help & Support (each with `return_to`);
  - "Sign out of <Platform>": fires `sercle-signout`;
  - "Sign out of Sercle on all devices": asks for a second click, then calls Account and fires `sercle-signed-out-everywhere`.
- **Account not reachable:** "Account unavailable". It is never shown as signed in or signed out.

**Accessibility**
- The trigger button has `aria-expanded`.
- Escape closes the menu, and so does a click outside it.
- Touch targets are at least 40 px.
- On phones the menu is full width.

**Styling.** Use only these CSS custom properties on the element: `--sercle-menu-bg`, `-text`, `-muted`, `-line`, `-accent`, `-danger`, `-radius`, `-font`. Wording and links stay standard.

**CSP.** The menu uses a constructed stylesheet and no inline styles, so it works under `style-src 'self'`. `connect-src` must allow `https://accounts.sercle.com`.

## 4. Integration check

1. Copy [`my-sercle.config.template.json`](my-sercle.config.template.json) to your web root as `my-sercle.config.json` and fill it in.
2. Run:

   ```powershell
   node scripts/check-mysercle-integration.mjs <platform web root>
   ```

The check fails if:
- the menu files are missing or changed;
- the menu is not used;
- no Account client is given to the menu;
- the platform's sign-out is not handled;
- the platform uses `sercle-web` instead of its own client;
- its origin is not allowed;
- a My Sercle link is not standard;
- a `return_to` is not encoded;
- client code sets membership or rights;
- synthetic commerce data is shipped;
- `commerce` is not `null`.

## 5. Rules for every platform

- No platform stores Account values, embeds Account in an iframe, or proxies Account.
- No platform shows commerce information it made up. Before Sercle Commerce exists, the answer is "Not available yet".
- No platform shows MFA, identity linking or admin features as available until Sercle Account offers them.
- Product settings stay on the platform. My Sercle may link to them (`platformSettingsUrl`) in a later release.
