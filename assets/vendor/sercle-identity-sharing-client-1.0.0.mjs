// Sercle Account — identity sharing client 1.0.0 (SERCLE-MY-ACCOUNT-011). A SEPARATE add-on to the browser client, like professional-identity.mjs;
// client.mjs is unchanged. Browser only, for clients the Account host allows (My Sercle). It reads and changes the signed-in person's own choice of
// which Sercle platforms may read their PUBLIC professional identities. Off for every platform until the person turns one on.
export const identitySharingClientVersion = '1.0.0';
export class IdentitySharingError extends Error { constructor(code) { super('Identity sharing operation could not be completed'); this.name = 'IdentitySharingError'; this.code = code; } }
const SAFE = new Set(['SESSION_INVALID', 'ACCOUNT_DEACTIVATED', 'AUTHORITY_UNAVAILABLE', 'INVALID_REQUEST', 'CSRF_REJECTED', 'ORIGIN_REJECTED', 'RATE_LIMIT', 'BODY_LIMIT',
  'SHARING_INVALID', 'SHARING_PLATFORM_UNAVAILABLE', 'SHARING_TEXT_CHANGED']);
const time = (v) => v === null || (typeof v === 'string' && Number.isFinite(Date.parse(v)));
// Strict shape check: anything unexpected is treated as Account being unavailable, never as "not shared".
function checked(d) {
  const ok = d && typeof d === 'object' && typeof d.textVersion === 'string' && Number.isSafeInteger(d.maxAgeSeconds) && d.maxAgeSeconds > 0 && Array.isArray(d.platforms)
    && d.platforms.every((p) => p && /^[a-z0-9-]{1,64}$/.test(p.platform) && typeof p.offered === 'boolean' && typeof p.shared === 'boolean' && time(p.since) && time(p.lastSharedAt));
  if (!ok) throw new IdentitySharingError('AUTHORITY_UNAVAILABLE');
  return Object.freeze({ textVersion: d.textVersion, maxAgeSeconds: d.maxAgeSeconds,
    platforms: Object.freeze(d.platforms.map((p) => Object.freeze({ platform: p.platform, offered: p.offered, shared: p.shared, since: p.since, lastSharedAt: p.lastSharedAt }))) });
}
export function createIdentitySharingClient({ baseUrl, clientId, fetchImpl = fetch }) {
  const u = new URL(baseUrl);
  if (u.protocol !== 'https:' || u.origin !== baseUrl || !/^[a-z0-9-]+$/.test(clientId)) throw new IdentitySharingError('INVALID_REQUEST');
  async function call(operation, body) {
    try {
      const headers = {};
      if (body) {
        const c = await fetchImpl(`${baseUrl}/v1/${clientId}/csrf`, { credentials: 'include', redirect: 'error' });
        if (!c.ok) throw new IdentitySharingError('AUTHORITY_UNAVAILABLE');
        headers['content-type'] = 'application/json'; headers['x-sercle-csrf'] = (await c.json()).csrf;
      }
      const r = await fetchImpl(`${baseUrl}/v1/${clientId}/${operation}`, { method: body ? 'POST' : 'GET', credentials: 'include', redirect: 'error', headers, ...(body ? { body: JSON.stringify(body) } : {}) });
      const d = await r.json();
      if (!r.ok) throw new IdentitySharingError(SAFE.has(d?.error) ? d.error : 'AUTHORITY_UNAVAILABLE');
      return checked(d);
    } catch (e) { if (e instanceof IdentitySharingError) throw e; throw new IdentitySharingError('AUTHORITY_UNAVAILABLE'); }
  }
  return Object.freeze({
    /** { platforms: [{platform, offered, shared, since, lastSharedAt}], textVersion, maxAgeSeconds } */
    getIdentitySharing: () => call('identity-sharing'),
    /** `textVersion` is the version of the wording the person just read and agreed to. SHARING_TEXT_CHANGED = the page shows an older wording. */
    allow: (platform, textVersion) => call('update-identity-sharing', { platform, share: true, textVersion }),
    /** Always possible, for any platform. */
    withdraw: (platform) => call('update-identity-sharing', { platform, share: false, textVersion: '' })
  });
}
