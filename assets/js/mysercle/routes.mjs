// My Sercle routing: stable section links, safe return to the platform the person came from, and resuming the
// requested section after sign-in. Pure functions (no DOM) so they can be tested on their own.
import { BASE_PATH, section } from './sections.mjs';

// The only places "Back to …" may lead. Exact https origins of Sercle properties; anything else is ignored.
export const RETURN_ORIGINS = Object.freeze({
  'https://sercle.com': 'Sercle',
  'https://aeon.sercle.com': 'Aeon',
  'https://atmos.sercle.com': 'Atmos',
  'https://loop.sercle.com': 'Loop',
  'https://narrative.sercle.com': 'Narrative',
  'https://cast.sercle.com': 'Cast',
  'https://audio.sercle.com': 'Audio',
  'https://forge.sercle.com': 'Forge',
  'https://lens.sercle.com': 'Lens',
  'https://render.sercle.com': 'Render',
  'https://stage.sercle.com': 'Stage',
  'https://cinema.sercle.com': 'Cinema',
  'https://books.sercle.com': 'Books'
});

// What may follow a section: an area of Creator Center (MY-ACCOUNT-006), one purchase, the Fulfillment Studio or one of its orders (FULFILLMENT-001).
const SUB = { creator: /^[a-z-]{2,40}$/, purchases: /^(job_[\w-]{10,20}|ord_[\w-]{6,40})$/, seller: /^(fulfillment|earnings|fees|job_[\w-]{10,20})$/,
  library: /^(browse|lib_[\w-]{10,36}|lst_[\w-]{10,20})$/, billing: /^pi_[\w-]{20}$/, quotes: /^qrq_[\w-]{10,24}$/ };   // what is on sale, one bought licence, one work (DIGITAL-LICENSING-001)
const subOk = (slug, sub) => Object.hasOwn(SUB, slug) && SUB[slug].test(sub);
/** The part after the section ("job_…", "fulfillment", a Creator Center area), or null. */
export function subFromPath(pathname) {
  const m = String(pathname || '').replace(/\/+$/, '').match(/^\/account\/([a-z-]{2,40})\/([\w-]{2,40})$/);
  return m && subOk(m[1], m[2]) ? m[2] : null;
}

/** One request is named in the path (/account/quotes/qrq_…), which is the link Commerce gives to every platform; the older form with ?id= keeps working. */
const QUOTE = /^qrq_[\w-]{10,24}$/;
export function quoteFromSearch(search) { const id = new URLSearchParams(search || '').get('id'); return id && QUOTE.test(id) ? id : null; }

/** Section slug from a pathname: /account, /account/, /account.html → overview; /account/<slug> → slug; unknown → null. */
export function slugFromPath(pathname) {
  const p = String(pathname || '').replace(/\/+$/, '');
  if (p === BASE_PATH || p === BASE_PATH + '.html' || p === '') return 'overview';
  const m = p.match(/^\/account\/([a-z-]{2,40})(?:\/([\w-]{2,40}))?$/);
  if (!m) return null;
  if (m[2] && !subOk(m[1], m[2])) return null;
  return section(m[1]) ? m[1] : null;
}

/** The payment named by a link to this site's own payment page (https://sercle.com/account/billing/pi_…), or null for any other address. */
export function payArea(href, origin) {
  let u;
  try { u = new URL(href); } catch { return null; }
  if (u.origin !== origin || u.username || u.password || u.search || u.hash) return null;
  return slugFromPath(u.pathname) === 'billing' ? subFromPath(u.pathname) : null;
}

/** Creator Center sub-area from a pathname (/account/creator/<area>), or null for the Creator Center home. */
export function areaFromPath(pathname) {
  const m = String(pathname || '').replace(/\/+$/, '').match(/^\/account\/creator\/([a-z-]{2,40})$/);
  return m ? m[1] : null;
}

/**
 * A return link is accepted only if it is an absolute https URL on one of RETURN_ORIGINS, with no credentials,
 * no explicit port and at most 2048 characters. Returns { href, label } or null. Never throws.
 */
export function safeReturn(value) {
  if (typeof value !== 'string' || !value || value.length > 2048) return null;
  let u;
  try { u = new URL(value); } catch { return null; }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) return null;
  const label = RETURN_ORIGINS[u.origin];
  if (!label) return null;
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return null;
  return { href: u.href, label };
}

// Sign-in resume: Sercle Account always returns to https://sercle.com/account (its registered return address).
// Before leaving, the page notes which section was requested (and the safe return link) in sessionStorage of this tab.
// Nothing from Sercle Account is stored; the note expires after 15 minutes and is read once.
export const RESUME_KEY = 'mysercle.resume';
const RESUME_TTL_MS = 15 * 60 * 1000;
export function makeResume(slug, returnHref, now = Date.now(), area) {
  // a payment the person came to make is found again after signing in (only its name, which is no secret)
  const pay = slug === 'billing' && area && subOk(slug, area) ? { area } : {};
  return JSON.stringify({ v: 1, slug: section(slug) ? slug : 'overview', ret: safeReturn(returnHref)?.href || null, at: now, ...pay });
}
export function readResume(raw, now = Date.now()) {
  try {
    const r = JSON.parse(raw);
    if (!r || r.v !== 1 || typeof r.at !== 'number' || now - r.at > RESUME_TTL_MS || now < r.at - 60000) return null;
    return { slug: section(r.slug) ? r.slug : 'overview', ret: safeReturn(r.ret)?.href || null, ...(r.slug === 'billing' && subOk(r.slug, r.area) ? { area: r.area } : {}) };
  } catch { return null; }
}

/** The path (with the safe return link, if any) to show for a section. */
export function sectionHref(slug, returnHref, area) {
  const path = (slug === 'overview' ? BASE_PATH : BASE_PATH + '/' + slug) + (area && subOk(slug, area) ? '/' + area : '');
  const ret = safeReturn(returnHref), query = [ret ? 'return_to=' + encodeURIComponent(ret.href) : ''].filter(Boolean).join('&');
  return query ? path + '?' + query : path;
}
