// My Sercle ↔ Sercle Commerce boundary (SERCLE-MY-ACCOUNT-001 §5, -002 §4).
// Commerce (future service) owns memberships, entitlements, credits, purchases, payments, library and sales. Account owns identity only;
// commercial data is never put into Account. My Sercle only displays what Commerce returns for the signed-in person.
//
// Production: window.SERCLE_COMMERCE is null → every area answers { status: 'NOT_AVAILABLE' } and the page shows "Not available yet".
// Nothing here can grant a right, charge, refund, pay out or invent a value: the client reads, and the one thing it can ask for is a change
// of the person's own membership plan (MASTER-026). Commerce decides and prices it; payment happens on the payment provider's own page.
//
// When Commerce exists, set window.SERCLE_COMMERCE = { baseUrl: 'https://commerce.sercle.com' } and allow that origin in connect-src of BOTH account.html and vercel.json; the site check requires all of it together.
// Each read is GET {baseUrl}/v1/me/<area>[?cursor=…] with credentials, answering the envelope documented in
// docs/my-sercle/commerce-interface.md: { status: 'OK', data, nextCursor? } | { status: 'NOT_AVAILABLE' } | { status: 'ERROR', code }.
export const AREAS = Object.freeze(['membership', 'entitlements', 'usage', 'purchases', 'billing', 'library', 'seller', 'plans']);

// Item kinds the Library and Purchases views understand (the reading platform's kinds included; new kinds fall back to "Item").
export const ITEM_KINDS = Object.freeze({
  ebook: 'E-book', audiobook: 'Audiobook', 'reading-membership': 'Reading membership', 'author-work': 'Author work',
  'publishing-license': 'Publishing licence', membership: 'Membership', credits: 'Credits', 'digital-asset': 'Digital asset',
  model: 'Model', video: 'Video', music: 'Music', 'world-access': 'World access', other: 'Item'
});
// Where a right comes from, and what it allows (SERCLE-MY-ACCOUNT-001 §6).
export const RIGHT_SOURCES = Object.freeze({ membership: 'Membership', purchase: 'Purchase', grant: 'Granted by Sercle', promotion: 'Promotion', included: 'Included with your account' });
export const RIGHT_SCOPES = Object.freeze({ access: 'Use', ownership: 'Ownership', license: 'Licence to use', commercial: 'Commercial use' });

const NOT_AVAILABLE = Object.freeze({ status: 'NOT_AVAILABLE' });

export function createCommerce(cfg) {
  const base = cfg && typeof cfg.baseUrl === 'string' && /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(cfg.baseUrl) ? cfg.baseUrl : null;
  const local = cfg && cfg.localSynthetic === true && isLocalHost();   // layout checks on a developer machine only, never on sercle.com
  const root = base || (local ? cfg.localBaseUrl : null);
  let person = null; // the Account ID this page was made for: Commerce refuses when this browser's Commerce session is someone else's
  let account = null, again = null; // the sign-in this page was made with, and one new try that parallel reads share
  let csrf = null; // this page's Commerce session CSRF token (memory only); needed to end the session
  return {
    connected: !!root,
    synthetic: !base && !!local,
    async read(area, { cursor } = {}) {
      if (!AREAS.includes(area)) throw new Error('unknown Commerce area: ' + area);
      if (!root) return NOT_AVAILABLE;
      const url = new URL('/v1/me/' + area, root);
      if (cursor) url.searchParams.set('cursor', String(cursor).slice(0, 200));
      try {
        const get = () => fetch(url, { credentials: 'include', redirect: 'error', headers: { accept: 'application/json', ...(person ? { 'x-sercle-person': person } : {}) } });
        let r = await get();
        if (r.status === 401 && account && person) {   // the Commerce session is over, the person is still signed in: start a new one, once
          again ??= this.connect(account, person).finally(() => { again = null; });
          if (await again) r = await get();
          if (r.status === 401) account = null;   // this browser now belongs to someone else: leave their session alone until this page is loaded again
        }
        if (r.status === 404 || r.status === 501) return NOT_AVAILABLE;
        const body = await r.json();
        if (body && (body.status === 'OK' || body.status === 'NOT_AVAILABLE')) return body;
        return { status: 'ERROR', code: (body && body.code) || 'COMMERCE_UNAVAILABLE' };
      } catch { return { status: 'ERROR', code: 'COMMERCE_UNAVAILABLE' }; }
    },
    // Asks Commerce to change the plan (exactly the figures the person confirmed), or to withdraw the open change (no argument).
    async changePlan(wanted) {
      if (!root) return NOT_AVAILABLE;
      const body = JSON.stringify(wanted ? { planId: wanted.planId, effective: wanted.effective, dueMinor: wanted.due.amountMinor, priceMinor: wanted.price.amountMinor } : {});
      const send = () => fetch(new URL(wanted ? '/v1/me/plan-change' : '/v1/me/plan-change/withdraw', root), { method: 'POST', credentials: 'include', redirect: 'error',
        headers: { 'content-type': 'application/json', ...(csrf ? { 'x-sercle-csrf': csrf } : {}), ...(person ? { 'x-sercle-person': person } : {}) }, body });
      try {
        let r = await send();
        if (r.status === 403 && person && await this.renewToken()) r = await send();   // another tab has started this person's session anew
        const out = await r.json();
        return out && (out.status === 'OK' || out.status === 'NOT_AVAILABLE') ? out : { status: 'ERROR', code: (out && out.code) || 'COMMERCE_UNAVAILABLE' };
      } catch { return { status: 'ERROR', code: 'COMMERCE_UNAVAILABLE' }; }
    },
    async renewToken() {
      const g = await fetch(new URL('/v1/session', root), { credentials: 'include', redirect: 'error', headers: { accept: 'application/json', 'x-sercle-person': person } });
      if (g.ok) csrf = (await g.json())?.data?.csrf ?? null;
      return g.ok;
    },
    // Starts the person's Commerce session from their Sercle Account sign-in with Account's one-time platform ticket
    // (Account docs/access-package/web.md): Commerce creates and keeps the binding, Account issues a ticket bound to it,
    // Commerce redeems it on its server. The page never sees an Account session or any Commerce secret.
    // A page of the same person first goes on with the session this browser already has, so not every page load needs a ticket.
    async connect(signIn, accountId) {
      if (!root) return false;
      account = signIn; person = accountId || null;
      try {
        if (person) { const g = await fetch(new URL('/v1/session', root), { credentials: 'include', redirect: 'error', headers: { accept: 'application/json', 'x-sercle-person': person } });
          if (g.ok) { csrf = (await g.json())?.data?.csrf ?? null; return true; } if (g.status === 503) return false; }
        const b = await fetch(new URL('/v1/session/begin', root), { method: 'POST', credentials: 'include', redirect: 'error' });
        if (!b.ok) return false;
        const binding = (await b.json())?.data?.binding;
        const ticket = await platformTicket(signIn, binding, local ? cfg.localTicketUrl : null);
        if (!ticket) return false;
        const s = await fetch(new URL('/v1/session', root), { method: 'POST', credentials: 'include', redirect: 'error',
          headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ticket }) });
        if (!s.ok) return false;
        csrf = (await s.json())?.data?.csrf ?? null;
        return true;
      } catch { return false; }
    },
    async disconnect() {
      if (!root) return;
      account = null;   // nothing on this page may sign in again
      await again;
      const end = () => fetch(new URL('/v1/session', root), { method: 'DELETE', credentials: 'include', redirect: 'error', headers: csrf ? { 'x-sercle-csrf': csrf } : {} });
      try {
        if ((await end()).status === 403 && person && await this.renewToken()) await end();   // another tab has started this person's session anew
      } catch { /* best effort */ }
      csrf = null;
    }
  };
}

// POST {account}/v1/{clientId}/platform-ticket {binding} with the CSRF header Account requires; answers { ticket }.
export async function platformTicket(account, binding, localTicketUrl) {
  if (typeof binding !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(binding)) return null;
  if (localTicketUrl) { // local layout checks only (isLocalHost), never on sercle.com
    const r = await fetch(localTicketUrl, { method: 'POST', body: JSON.stringify({ binding }) });
    return r.ok ? (await r.json()).ticket ?? null : null;
  }
  const base = account && typeof account.baseUrl === 'string' && /^https:\/\/[a-z0-9.-]+$/i.test(account.baseUrl) ? account.baseUrl : null;
  const client = account && /^[a-z0-9-]+$/.test(account.clientId || '') ? account.clientId : null;
  if (!base || !client) return null;
  const c = await fetch(`${base}/v1/${client}/csrf`, { credentials: 'include', redirect: 'error' });
  if (!c.ok) return null;
  const { csrf } = await c.json();
  const r = await fetch(`${base}/v1/${client}/platform-ticket`, { method: 'POST', credentials: 'include', redirect: 'error',
    headers: { 'content-type': 'application/json', 'x-sercle-csrf': csrf }, body: JSON.stringify({ binding }) });
  return r.ok ? (await r.json()).ticket ?? null : null;
}

function isLocalHost() {
  const h = typeof location === 'undefined' ? '' : location.hostname;
  return h === 'localhost' || h === '127.0.0.1' || h === '[::1]';
}

/** Money is always minor units + ISO currency from Commerce; the page only formats it. */
export function formatMoney(m) {
  if (!m || !Number.isInteger(m.amountMinor) || !/^[A-Z]{3}$/.test(m.currency || '')) return '—';
  try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: m.currency }).format(m.amountMinor / 10 ** (m.exponent ?? 2)); }
  catch { return '—'; }
}
