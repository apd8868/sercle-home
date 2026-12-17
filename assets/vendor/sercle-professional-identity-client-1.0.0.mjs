// Sercle Account — professional identity client 1.0.0 (SERCLE-MY-ACCOUNT-008). A SEPARATE add-on to the browser client: client.mjs (1.5.0)
// is unchanged and keeps its pinned hash. Browser only, for clients the Account host allows (My Sercle). It reads and writes the signed-in
// person's own self-declared identities; it can never set verification, read another person, or change any right.
export const professionalIdentityClientVersion = '1.0.0';
export class ProfessionalIdentityError extends Error { constructor(code) { super('Professional identity operation could not be completed'); this.name = 'ProfessionalIdentityError'; this.code = code; } }
const SAFE = new Set(['SESSION_INVALID', 'ACCOUNT_DEACTIVATED', 'AUTHORITY_UNAVAILABLE', 'CONFLICT', 'INVALID_REQUEST', 'CSRF_REJECTED', 'ORIGIN_REJECTED', 'RATE_LIMIT', 'BODY_LIMIT',
  'IDENTITIES_INVALID', 'IDENTITIES_TOO_MANY', 'IDENTITY_UNKNOWN_TYPE', 'IDENTITY_DUPLICATE', 'IDENTITY_PRIMARY_HIDDEN', 'IDENTITY_PRIMARY_MULTIPLE']);
const TYPE = /^[a-z][a-z-]{1,31}$/;
// Strict shape check of Account's answer: anything unexpected is treated as Account being unavailable (never shown half-checked).
function checked(d) {
  const ok = d && typeof d === 'object' && Number.isSafeInteger(d.revision) && d.revision >= 0 && typeof d.registryVersion === 'string'
    && Array.isArray(d.identities) && d.identities.every((x) => x && TYPE.test(x.type) && ['public', 'hidden'].includes(x.visibility) && typeof x.primary === 'boolean'
      && Number.isSafeInteger(x.order) && x.verification && x.verification.state === 'none')
    && Array.isArray(d.types) && d.types.every((t) => t && TYPE.test(t.id) && t.names && typeof t.names.en === 'string');
  if (!ok) throw new ProfessionalIdentityError('AUTHORITY_UNAVAILABLE');
  return Object.freeze({ identities: d.identities.map((x) => Object.freeze({ type: x.type, visibility: x.visibility, primary: x.primary, order: x.order, declaredAt: x.declaredAt ?? null, verification: Object.freeze({ state: 'none' }) })),
    revision: d.revision, registryVersion: d.registryVersion, types: d.types.map((t) => Object.freeze({ id: t.id, names: Object.freeze({ ...t.names }) })) });
}
export function createProfessionalIdentityClient({ baseUrl, clientId, fetchImpl = fetch }) {
  const u = new URL(baseUrl);
  if (u.protocol !== 'https:' || u.origin !== baseUrl || !/^[a-z0-9-]+$/.test(clientId)) throw new ProfessionalIdentityError('INVALID_REQUEST');
  async function call(operation, body) {
    try {
      const headers = {};
      if (body) {
        const c = await fetchImpl(`${baseUrl}/v1/${clientId}/csrf`, { credentials: 'include', redirect: 'error' });
        if (!c.ok) throw new ProfessionalIdentityError('AUTHORITY_UNAVAILABLE');
        headers['content-type'] = 'application/json'; headers['x-sercle-csrf'] = (await c.json()).csrf;
      }
      const r = await fetchImpl(`${baseUrl}/v1/${clientId}/${operation}`, { method: body ? 'POST' : 'GET', credentials: 'include', redirect: 'error', headers, ...(body ? { body: JSON.stringify(body) } : {}) });
      const d = await r.json();
      if (!r.ok) throw new ProfessionalIdentityError(SAFE.has(d?.error) ? d.error : 'AUTHORITY_UNAVAILABLE');
      return checked(d);
    } catch (e) { if (e instanceof ProfessionalIdentityError) throw e; throw new ProfessionalIdentityError('AUTHORITY_UNAVAILABLE'); }
  }
  return Object.freeze({
    /** { identities: [{type, visibility, primary, order, declaredAt, verification:{state:'none'}}], revision, registryVersion, types: [{id, names}] } */
    getProfessionalIdentities: () => call('professional-identities'),
    /** Sends only {type, visibility, primary} in display order. CONFLICT when `revision` is stale. */
    updateProfessionalIdentities: ({ identities }, revision) => call('update-professional-identities', {
      identities: (Array.isArray(identities) ? identities : []).map((x) => ({ type: x.type, visibility: x.visibility, primary: x.primary === true })), revision })
  });
}
