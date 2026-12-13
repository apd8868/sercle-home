// Sercle Professional Identity (SERCLE-MY-ACCOUNT-008). Pure module: registry, validation, public projection, store.
//
// What a professional identity IS: a self-declared label a person shows on their Sercle profile ("Author", "Director").
// What it is NOT (kept strictly apart, each with its own authority):
//   - verification        → Sercle Account (verification extension point; not built). Shown, never set, by this page.
//   - membership tier     → Sercle Commerce (/v1/me/membership).
//   - business permission → each platform (may this person publish on Narrative?) and Commerce (may this person sell?).
//   - commercial eligibility, ledger, payouts → Sercle Commerce only.
//   - system admin rights → Account / Commerce admin, never derived from a profile label.
// Choosing "Author", "Director" or "Seller" therefore grants nothing: no publishing, selling or payout right, no staff role.
//
// Authority (Owner D1, approved): Sercle Account, a separate extension keyed by Account ID, read and written ONLY through the
// separate Account add-on client sercle-professional-identity-client 1.0.0 (client 1.5.0 stays unchanged). It is switched on
// by window.SERCLE_PROFESSIONAL_IDENTITY === true (creator-config.js); off, My Sercle shows "Not available yet".

export const IDENTITY_REGISTRY_VERSION = '2026-12.v1';

// Owner D2: 11 types, stable ids (append only; never reused or renamed). Names are localisable; Account's answer
// (types[].names) is the source, this list is the offline fallback and the picker grouping.
export const IDENTITY_TYPES = Object.freeze([
  ['author', 'Author', '作者', '作者', 'Writing & publishing'], ['screenwriter', 'Screenwriter', '编剧', '編劇', 'Writing & publishing'],
  ['publisher', 'Publisher', '出版方', '出版方', 'Writing & publishing'],
  ['director', 'Director', '导演', '導演', 'Film & production'], ['producer', 'Producer', '制片人', '製片人', 'Film & production'],
  ['content-creator', 'Content Creator', '内容创作者', '內容創作者', 'Creative'], ['artist', 'Artist', '艺术家', '藝術家', 'Creative'],
  ['musician', 'Musician', '音乐人', '音樂人', 'Creative'], ['designer', 'Designer', '设计师', '設計師', 'Creative'],
  ['developer', 'Developer', '开发者', '開發者', 'Building & business'], ['seller', 'Seller', '卖家', '賣家', 'Building & business']
].map(([id, en, hans, hant, group]) => Object.freeze({ id, names: Object.freeze({ en, 'zh-Hans': hans, 'zh-Hant': hant }), group, get label() { return identityLabel(id); } })));
const BY_ID = new Map(IDENTITY_TYPES.map((t) => [t.id, t]));
let served = null;   // names Account served (types[].names), by id

/** 'en' | 'zh-Hans' | 'zh-Hant' from the page language, else the browser's. */
export function identityLocale(langs = [document.documentElement.lang, ...(navigator.languages || [])]) {
  for (const l of langs.filter(Boolean).map((x) => x.toLowerCase())) {
    if (l.startsWith('zh')) return /hant|-tw|-hk|-mo/.test(l) ? 'zh-Hant' : 'zh-Hans';
    if (l.startsWith('en')) return 'en';
  }
  return 'en';
}
/** Keeps Account's localised names (only for ids this page knows; an unknown new id is not offered until the page knows it). */
export function useServedTypes(types) {
  if (Array.isArray(types)) served = new Map(types.filter((t) => BY_ID.has(t.id)).map((t) => [t.id, t.names]));
}
export const identityLabel = (id, locale = identityLocale()) => {
  const names = served?.get(id) || BY_ID.get(id)?.names;
  return names ? (names[locale] || names.en) : 'Unknown';
};
export const MAX_IDENTITIES = IDENTITY_TYPES.length;
export const VISIBILITY = Object.freeze({ public: 'Public', hidden: 'Hidden' });
export const VERIFICATION = Object.freeze({ none: 'Self-declared', pending: 'Verification pending', verified: 'Verified' });

/**
 * Validates the list a person wants to save. Returns null when valid, otherwise an error code.
 * Rules: known types only, no duplicates, at most MAX_IDENTITIES, visibility public|hidden, at most one primary,
 * the primary must be public (a hidden primary would show nothing), order = array position.
 * An empty list is valid: ordinary users need no identity.
 */
export function validateIdentities(list) {
  if (!Array.isArray(list)) return 'IDENTITIES_INVALID';
  if (list.length > MAX_IDENTITIES) return 'IDENTITIES_TOO_MANY';
  const seen = new Set();
  let primaries = 0;
  for (const x of list) {
    if (!x || typeof x !== 'object' || !BY_ID.has(x.type)) return 'IDENTITY_UNKNOWN_TYPE';
    if (seen.has(x.type)) return 'IDENTITY_DUPLICATE';
    seen.add(x.type);
    if (x.visibility !== 'public' && x.visibility !== 'hidden') return 'IDENTITIES_INVALID';
    if (x.primary === true) { primaries++; if (x.visibility !== 'public') return 'IDENTITY_PRIMARY_HIDDEN'; }
    else if (x.primary !== false && x.primary !== undefined) return 'IDENTITIES_INVALID';
    // a person can never set verification; the authority ignores any value sent and keeps its own
  }
  if (primaries > 1) return 'IDENTITY_PRIMARY_MULTIPLE';
  return null;
}

// Editing a draft list (nothing is saved here). Publishing is always the person's own choice: a new identity starts hidden and not
// primary, only a public one can be made primary, and hiding or removing the primary never promotes another identity.
export const draftAdd = (list, type) => (!BY_ID.has(type) || list.some((x) => x.type === type) ? list
  : [...list, { type, visibility: 'hidden', primary: false, verification: { state: 'none' } }]);
export const draftRemove = (list, type) => list.filter((x) => x.type !== type);
export const draftSetVisibility = (list, type, visibility) => list.map((x) => (x.type !== type ? x
  : { ...x, visibility: visibility === 'public' ? 'public' : 'hidden', primary: visibility === 'public' && x.primary === true }));
export const draftSetPrimary = (list, type) => (list.some((x) => x.type === type && x.visibility === 'public') ? list.map((x) => ({ ...x, primary: x.type === type })) : list);
export const draftHideAll = (list) => list.map((x) => ({ ...x, visibility: 'hidden', primary: false }));

/** Only what a person may send: type, visibility, primary, in display order. Everything else is the authority's. */
export function toWrite(list) {
  return list.map((x) => ({ type: x.type, visibility: x.visibility, primary: x.primary === true }));
}

/** The public projection other people (and platforms) see: public identities in order, primary first-flagged, verified badge only. */
export function publicIdentities(list) {
  return (list || []).filter((x) => x.visibility === 'public')
    .map((x) => ({ type: x.type, label: identityLabel(x.type), primary: x.primary === true, verified: x.verification?.state === 'verified' }));
}
export const primaryIdentity = (list) => (list || []).find((x) => x.primary === true && x.visibility === 'public') || null;

/**
 * Wraps the Account professional-identity client (sercle-professional-identity-client 1.0.0). null client → available=false.
 * get() → { identities: [...], revision, registryVersion, types } ; save(list, revision) → same shape (CONFLICT when stale).
 */
// MY-ACCOUNT-011 (Owner D5): what a person agrees to when they let a platform read their public identities. Sercle Account records the version with
// the consent and refuses another one. Changing a word here needs a new version here and in Account (SHARING_TEXT_VERSION); people are then asked again.
export const SHARING_TEXT = Object.freeze({
  version: '2026-12.v1',
  body: (platform) => platform + ' may then read the professional identities you marked Public, and which one is your primary, while you are signed in there. '
    + 'Hidden identities are never sent. Your identities are your own statement: they give you no rights on ' + platform + '. '
    + 'You can stop this here at any time. ' + platform + ' may keep showing what it already read for up to 5 minutes.'
});

export function createIdentityStore(client) {
  const available = !!client && typeof client.getProfessionalIdentities === 'function' && typeof client.updateProfessionalIdentities === 'function';
  const keep = (v) => { useServedTypes(v && v.types); return v; };
  return {
    available,
    async get() { return available ? keep(await client.getProfessionalIdentities()) : null; },
    async save(list, revision) {
      if (!available) throw Object.assign(new Error('NOT_AVAILABLE'), { code: 'NOT_AVAILABLE' });
      const bad = validateIdentities(list);
      if (bad) throw Object.assign(new Error(bad), { code: bad });
      return keep(await client.updateProfessionalIdentities({ identities: toWrite(list) }, revision));
    }
  };
}
