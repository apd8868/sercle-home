// My Sercle ↔ Sercle Commerce boundary (SERCLE-MY-ACCOUNT-001 §5, -002 §4).
// Commerce (future service) owns memberships, entitlements, credits, purchases, payments, library and sales. Account owns identity only;
// commercial data is never put into Account. My Sercle only displays what Commerce returns for the signed-in person.
//
// Production: window.SERCLE_COMMERCE is null → every area answers { status: 'NOT_AVAILABLE' } and the page shows "Not available yet".
// Nothing here can grant a right, charge, refund, pay out or invent a value: the client reads from Commerce, and (FULFILLMENT-001) sends
// what a buyer or seller decides about a delivery. Commerce checks every one of these again.
//
// When Commerce exists, set window.SERCLE_COMMERCE = { baseUrl: 'https://commerce.sercle.com' } and allow that origin in connect-src of BOTH account.html and vercel.json; the site check requires all of it together.
// Each read is GET {baseUrl}/v1/me/<area>[?cursor=…] with credentials, answering the envelope documented in
// docs/my-sercle/commerce-interface.md: { status: 'OK', data, nextCursor? } | { status: 'NOT_AVAILABLE' } | { status: 'ERROR', code }.
export const AREAS = Object.freeze(['membership', 'entitlements', 'usage', 'purchases', 'billing', 'library', 'seller']);

// Item kinds the Library and Purchases views understand (the reading platform's kinds included; new kinds fall back to "Item").
export const ITEM_KINDS = Object.freeze({
  ebook: 'E-book', audiobook: 'Audiobook', 'reading-membership': 'Reading membership', 'author-work': 'Author work',
  'publishing-license': 'Publishing licence', membership: 'Membership', credits: 'Credits', 'digital-asset': 'Digital asset',
  model: 'Model', video: 'Video', music: 'Music', 'world-access': 'World access', other: 'Item',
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
  let csrf = null; // this page's Commerce session CSRF token (memory only); needed to end the session
  async function call(method, path, body, type) {
    if (!root) return NOT_AVAILABLE;
    try {
      const r = await fetch(new URL('/v1/me' + path, root), { method, credentials: 'include', redirect: 'error', headers: { accept: 'application/json', ...(method === 'GET' ? {} : { 'content-type': type, 'x-sercle-csrf': csrf || '' }) }, body });
      const j = await r.json(); return j && j.status ? j : { status: 'ERROR', code: 'COMMERCE_UNAVAILABLE' };
    } catch { return { status: 'ERROR', code: 'COMMERCE_UNAVAILABLE' }; }
  }
  return {
    connected: !!root,
    synthetic: !base && !!local,
    async read(area, { cursor } = {}) {
      if (!AREAS.includes(area)) throw new Error('unknown Commerce area: ' + area);
      if (!root) return NOT_AVAILABLE;
      const url = new URL('/v1/me/' + area, root);
      if (cursor) url.searchParams.set('cursor', String(cursor).slice(0, 200));
      try {
        const r = await fetch(url, { credentials: 'include', redirect: 'error', headers: { accept: 'application/json' } });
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
    // FULFILLMENT-002: a label or packing slip. It holds an address: read with the person's session, kept in memory, never a public link.
    async file(path, body) {
      if (!root) return NOT_AVAILABLE;
      try {
        const r = await fetch(new URL('/v1/me' + path, root), { method: body ? 'POST' : 'GET', credentials: 'include', redirect: 'error', headers: body ? { 'content-type': 'application/json', 'x-sercle-csrf': csrf || '' } : {}, body: body ? JSON.stringify(body) : undefined });
        if (!r.ok) { const j = await r.json(); return { status: 'ERROR', code: j.code || 'COMMERCE_UNAVAILABLE' }; }
        const type = (r.headers.get('content-type') || '').split(';')[0], end = { 'application/pdf': 'pdf', 'image/svg+xml': 'svg' }[type] || 'zpl';
        return { status: 'OK', url: URL.createObjectURL(await r.blob()), name: (body && body.paper === 'slips' ? 'packing-slips.' : 'labels.') + end };
      } catch { return { status: 'ERROR', code: 'COMMERCE_UNAVAILABLE' }; }
    },
    async media(id) { // a private picture: read with the person's session and shown from memory, never by a public link
      if (!root || !/^med_[\w-]{10,20}$/.test(id)) return null;
      try { const r = await fetch(new URL('/v1/me/fulfillment/media/' + id, root), { credentials: 'include', redirect: 'error' }); return r.ok ? URL.createObjectURL(await r.blob()) : null; } catch { return null; }
    },
    // Starts the person's Commerce session from their Sercle Account sign-in with Account's one-time platform ticket
    // (Account docs/access-package/web.md): Commerce creates and keeps the binding, Account issues a ticket bound to it,
    // Commerce redeems it on its server. The page never sees an Account session or any Commerce secret.
    async connect(account) {
      if (!root) return false;
      try {
        const b = await fetch(new URL('/v1/session/begin', root), { method: 'POST', credentials: 'include', redirect: 'error' });
        if (!b.ok) return false;
        const binding = (await b.json())?.data?.binding;
        const ticket = await platformTicket(account, binding, local ? cfg.localTicketUrl : null);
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
      try { await fetch(new URL('/v1/session', root), { method: 'DELETE', credentials: 'include', redirect: 'error', headers: csrf ? { 'x-sercle-csrf': csrf } : {} }); } catch { /* best effort */ }
      csrf = null;
    }
  };
}

// POST {account}/v1/{clientId}/platform-ticket {binding} with the CSRF header Account requires; answers { ticket }.
async function platformTicket(account, binding, localTicketUrl) {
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
