// My Sercle ↔ Sercle Commerce boundary (SERCLE-MY-ACCOUNT-001 §5, -002 §4).
// Commerce (future service) owns memberships, entitlements, credits, purchases, payments, library and sales. Account owns identity only;
// commercial data is never put into Account. My Sercle only displays what Commerce returns for the signed-in person.
//
// Production: window.SERCLE_COMMERCE is null → every area answers { status: 'NOT_AVAILABLE' } and the page shows "Not available yet".
// Nothing here can grant a right, charge, refund, pay out or invent a value: the client only reads, and only from Commerce.
//
// When Commerce exists, set window.SERCLE_COMMERCE = { baseUrl: 'https://commerce.sercle.com' } (and allow it in connect-src).
// Each read is GET {baseUrl}/v1/me/<area>[?cursor=…] with credentials, answering the envelope documented in
// docs/my-sercle/commerce-interface.md: { status: 'OK', data, nextCursor? } | { status: 'NOT_AVAILABLE' } | { status: 'ERROR', code }.
export const AREAS = Object.freeze(['membership', 'entitlements', 'usage', 'purchases', 'billing', 'library', 'seller']);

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
    }
  };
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
