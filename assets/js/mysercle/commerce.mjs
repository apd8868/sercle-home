// My Sercle ↔ Sercle Commerce boundary (SERCLE-MY-ACCOUNT-001 §5, -002 §4).
// Commerce (future service) owns memberships, entitlements, credits, purchases, payments, library and sales. Account owns identity only;
// commercial data is never put into Account. My Sercle only displays what Commerce returns for the signed-in person.
//
// Production: window.SERCLE_COMMERCE is null → every area answers { status: 'NOT_AVAILABLE' } and the page shows "Not available yet".
// Nothing here can grant a right, charge, refund, pay out or invent a value: the client reads from Commerce. It can ask for a change of the
// person's own membership plan (MASTER-026), and it sends what a buyer or seller decides about a delivery (FULFILLMENT-001, 002).
// Commerce decides, prices and checks every one of these again; payment happens on the payment provider's own page.
//
// When Commerce exists, set window.SERCLE_COMMERCE = { baseUrl: 'https://commerce.sercle.com' } and allow that origin in connect-src of BOTH account.html and vercel.json; the site check requires all of it together.
// Each read is GET {baseUrl}/v1/me/<area>[?cursor=…] with credentials, answering the envelope documented in
// docs/my-sercle/commerce-interface.md: { status: 'OK', data, nextCursor? } | { status: 'NOT_AVAILABLE' } | { status: 'ERROR', code }.
export const AREAS = Object.freeze(['membership', 'entitlements', 'usage', 'credits', 'purchases', 'billing', 'library', 'seller', 'plans']);   // credits: AI Credits history (ORDER 060)

// Item kinds the Library and Purchases views understand (the reading platform's kinds included; new kinds fall back to "Item").
export const ITEM_KINDS = Object.freeze({
  ebook: 'E-book', audiobook: 'Audiobook', 'reading-membership': 'Reading membership', 'author-work': 'Author work',
  'publishing-license': 'Publishing licence', membership: 'Membership', credits: 'Credits', 'digital-asset': 'Digital asset',
  model: 'Model', video: 'Video', music: 'Music', 'world-access': 'World access', other: 'Item',
  'voice-license': 'Voice licence', 'digital-person': 'Digital person', material: 'Creative material', 'software-template': 'Software template',
  'physical-good': 'Goods', handmade: 'Handmade', 'custom-made': 'Made for you', 'creative-service': 'Creative service'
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
  // Every request names the person this page was made for. Commerce refuses (and does nothing) when its session is over or someone else's, so the same request may be sent once more.
  async function send(method, url, body, type, accept = 'application/json') {
    const go = () => fetch(url, { method, credentials: 'include', redirect: 'error', body,
      headers: { ...(accept ? { accept } : {}), ...(method === 'GET' ? {} : { 'content-type': type, 'x-sercle-csrf': csrf || '' }), ...(person ? { 'x-sercle-person': person } : {}) } });
    let r = await go();
    if (r.status === 401 && account && person) {   // the Commerce session is over, the person is still signed in: start a new one, once
      again ??= client.connect(account, person).finally(() => { again = null; });
      if (await again) r = await go();
      if (r.status === 401) account = null;   // this browser now belongs to someone else: leave their session alone until this page is loaded again
    } else if (r.status === 403 && method !== 'GET' && person) {
      const old = csrf; if (await client.renewToken() && csrf !== old) r = await go();   // another tab has started this person's session anew
    }
    return r;
  }
  async function call(method, path, body, type) {
    if (!root) return NOT_AVAILABLE;
    try {
      const r = await send(method, new URL('/v1/me' + path, root), body, type);
      const j = await r.json(); return j && j.status ? j : { status: 'ERROR', code: 'COMMERCE_UNAVAILABLE' };
    } catch { return { status: 'ERROR', code: 'COMMERCE_UNAVAILABLE' }; }
  }
  const client = {
    connected: !!root,
    synthetic: !base && !!local,
    async read(area, { cursor } = {}) {
      if (!AREAS.includes(area)) throw new Error('unknown Commerce area: ' + area);
      if (!root) return NOT_AVAILABLE;
      const url = new URL('/v1/me/' + area, root);
      if (cursor) url.searchParams.set('cursor', String(cursor).slice(0, 200));
      try {
        const r = await send('GET', url);
        if (r.status === 404 || r.status === 501) return NOT_AVAILABLE;
        const body = await r.json();
        if (body && (body.status === 'OK' || body.status === 'NOT_AVAILABLE')) return body;
        return { status: 'ERROR', code: (body && body.code) || 'COMMERCE_UNAVAILABLE' };
      } catch { return { status: 'ERROR', code: 'COMMERCE_UNAVAILABLE' }; }
    },
    // FULFILLMENT-001: delivery, Fulfillment Studio and notifications (docs: Commerce docs/v1/FULFILLMENT-API.md). path starts below /v1/me.
    async get(path) { return call('GET', path); },
    async post(path, body) { return call('POST', path, JSON.stringify(body || {}), 'application/json'); },
    async upload(file, name) { return call('POST', '/fulfillment/media?name=' + encodeURIComponent(String(name || 'file').slice(0, 80)), file, 'application/octet-stream'); },
    // DIGITAL-LICENSING-001: a file or cover of a work, what is on sale (no sign-in needed), and a bought file.
    async put(path, file, name) { return call('POST', path + '?name=' + encodeURIComponent(String(name || 'file').slice(0, 100)), file, 'application/octet-stream'); },
    // What is on sale. ORDER 060: while Commerce runs sandbox payments, prices are shown only to allow-listed test accounts, so a page with a
    // Commerce session sends it (cookie + x-sercle-person); without one nothing personal is sent.
    async pub(path) {
      if (!root) return NOT_AVAILABLE;
      try { const r = person ? await send('GET', new URL('/v1' + path, root)) : await fetch(new URL('/v1' + path, root), { credentials: 'omit', redirect: 'error', headers: { accept: 'application/json' } }), j = await r.json(); return j && j.status ? j : { status: 'ERROR', code: 'COMMERCE_UNAVAILABLE' }; } catch { return { status: 'ERROR', code: 'COMMERCE_UNAVAILABLE' }; }
    },
    // ORDER 060: covers of works on sale are behind the same test-account gate, so a page with a Commerce session sends it.
    // Without a session nothing personal is sent; Commerce then answers JSON (NOT_AVAILABLE), never shown as a picture.
    async cover(id) { if (!root || !/^lst_[\w-]{10,20}$/.test(id)) return null; try { const u = new URL('/v1/works/' + id + '/cover', root), r = person ? await send('GET', u, undefined, undefined, null) : await fetch(u, { credentials: 'omit', redirect: 'error' });
      return r.ok && /^image\//.test(r.headers.get('content-type') || '') ? URL.createObjectURL(await r.blob()) : null; } catch { return null; } },
    // The pass goes in a header, never in an address. A connection that breaks goes on where it stopped, as often as Commerce allows.
    async download(id, pass, tries, progress) {
      if (!root || !/^dwn_[\w-]{10,24}$/.test(id)) return NOT_AVAILABLE; const parts = []; let have = 0, all = null;
      for (let n = 0; n < tries; n++) {
        if (n) await new Promise((ok) => setTimeout(ok, 800 * n));
        try {
          const r = await fetch(new URL('/v1/me/downloads/' + id, root), { credentials: 'include', redirect: 'error', cache: 'no-store', headers: { 'x-sercle-pass': pass, ...(person ? { 'x-sercle-person': person } : {}), ...(have ? { range: 'bytes=' + have + '-' } : {}) } });
          if (r.status >= 400 && r.status < 500) return { status: 'ERROR', code: (await r.json().catch(() => null))?.code || 'COMMERCE_UNAVAILABLE' };
          if (!r.ok) continue; if (have && r.status !== 206) { parts.length = 0; have = 0; } all ??= Number(r.headers.get('content-length')) || null;
          for (const reader = r.body.getReader(); ;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); have += value.length; progress?.(have); }
          if (all === null || have >= all) return { status: 'OK', bytes: await new Blob(parts).arrayBuffer() };
        } catch { /* broken off: once more */ }
      }
      return { status: 'ERROR', code: 'DOWNLOAD_BROKEN' };
    },
    // FULFILLMENT-002: a label or packing slip. It holds an address: read with the person's session, kept in memory, never a public link.
    async file(path, body) {
      if (!root) return NOT_AVAILABLE;
      try {
        const r = await send(body ? 'POST' : 'GET', new URL('/v1/me' + path, root), body ? JSON.stringify(body) : undefined, 'application/json', null);
        if (!r.ok) { const j = await r.json(); return { status: 'ERROR', code: j.code || 'COMMERCE_UNAVAILABLE' }; }
        const type = (r.headers.get('content-type') || '').split(';')[0], end = { 'application/pdf': 'pdf', 'image/svg+xml': 'svg' }[type] || 'zpl';
        return { status: 'OK', url: URL.createObjectURL(await r.blob()), name: (body && body.paper === 'slips' ? 'packing-slips.' : 'labels.') + end };
      } catch { return { status: 'ERROR', code: 'COMMERCE_UNAVAILABLE' }; }
    },
    // A private picture or sound: read with the person's session and shown from memory, never by a public link. With its SHA-256 it is compared first.
    // tell(why): 'refused' (Commerce does not give it out now), 'changed' (it did not arrive whole) or 'broken' (no connection).
    async media(id, sha256, tell = () => {}) {
      if (!root || !/^med_[\w-]{10,20}$/.test(id)) return null;
      try { const r = await send('GET', new URL('/v1/me/fulfillment/media/' + id, root), undefined, undefined, null); if (!r.ok) { tell(r.status < 500 ? 'refused' : 'broken'); return null; } const b = await r.blob();
        if (sha256) { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer())); if ([...h].map((x) => x.toString(16).padStart(2, '0')).join('') !== sha256) { tell('changed'); return null; } }
        return URL.createObjectURL(b); } catch { tell('broken'); return null; }
    },
    // Asks Commerce to change the plan (exactly the figures the person confirmed), or to withdraw the open change (no argument).
    async changePlan(wanted) {
      if (!root) return NOT_AVAILABLE;
      const body = JSON.stringify(wanted ? { planId: wanted.planId, effective: wanted.effective, dueMinor: wanted.due.amountMinor, priceMinor: wanted.price.amountMinor } : {});
      try {
        const r = await send('POST', new URL(wanted ? '/v1/me/plan-change' : '/v1/me/plan-change/withdraw', root), body, 'application/json');
        const out = await r.json();
        return out && (out.status === 'OK' || out.status === 'NOT_AVAILABLE') ? out : { status: 'ERROR', code: (out && out.code) || 'COMMERCE_UNAVAILABLE' };
      } catch { return { status: 'ERROR', code: 'COMMERCE_UNAVAILABLE' }; }
    },
    async renewToken() {
      const g = await fetch(new URL('/v1/session', root), { credentials: 'include', redirect: 'error', headers: { accept: 'application/json', 'x-sercle-person': person } });
      if (g.ok) csrf = (await g.json())?.data?.csrf ?? null; else drain(g);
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
          if (g.ok) { csrf = (await g.json())?.data?.csrf ?? null; return true; } drain(g); if (g.status === 503) return false; }
        const b = await fetch(new URL('/v1/session/begin', root), { method: 'POST', credentials: 'include', redirect: 'error' });
        if (!b.ok) { drain(b); return false; }
        const binding = (await b.json())?.data?.binding;
        const ticket = await platformTicket(signIn, binding, local ? cfg.localTicketUrl : null);
        if (!ticket) return false;
        const s = await fetch(new URL('/v1/session', root), { method: 'POST', credentials: 'include', redirect: 'error',
          headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ticket }) });
        if (!s.ok) { drain(s); return false; }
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
        const r = await end(); drain(r);
        if (r.status === 403 && person && await this.renewToken()) drain(await end());   // another tab has started this person's session anew
      } catch { /* best effort */ }
      csrf = null;
    }
  };
  return client;
}

// POST {account}/v1/{clientId}/platform-ticket {binding} with the CSRF header Account requires; answers { ticket }.
export async function platformTicket(account, binding, localTicketUrl) {
  if (typeof binding !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(binding)) return null;
  if (localTicketUrl) { // local layout checks only (isLocalHost), never on sercle.com
    const r = await fetch(localTicketUrl, { method: 'POST', body: JSON.stringify({ binding }) });
    if (!r.ok) { drain(r); return null; } return (await r.json()).ticket ?? null;
  }
  const base = account && typeof account.baseUrl === 'string' && /^https:\/\/[a-z0-9.-]+$/i.test(account.baseUrl) ? account.baseUrl : null;
  const client = account && /^[a-z0-9-]+$/.test(account.clientId || '') ? account.clientId : null;
  if (!base || !client) return null;
  const c = await fetch(`${base}/v1/${client}/csrf`, { credentials: 'include', redirect: 'error' });
  if (!c.ok) { drain(c); return null; }
  const { csrf } = await c.json();
  const r = await fetch(`${base}/v1/${client}/platform-ticket`, { method: 'POST', credentials: 'include', redirect: 'error',
    headers: { 'content-type': 'application/json', 'x-sercle-csrf': csrf }, body: JSON.stringify({ binding }) });
  if (!r.ok) { drain(r); return null; } return (await r.json()).ticket ?? null;
}

// ORDER 060 (G2 fix): an answer whose body is never read keeps its request open in Chromium, so the page never goes network-idle
// (the sign-in release gate G2 timed out on the signed-out page's DELETE /v1/session). Every answer the page does not read is cancelled.
function drain(r) { try { r && r.body && r.body.cancel().catch(() => {}); } catch { /* nothing to close */ } }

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
