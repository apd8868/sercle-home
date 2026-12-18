// IDENTITY-LINKING-001 (My Sercle side): the person's sign-in methods. Account does all the checking; this page only shows the methods
// (a kind and a short id, never an e-mail or identifier), starts "add a method" and removes one. Off unless window.SERCLE_ACCOUNT.signInMethods === true.
import { el, button, panel } from './ui.mjs';

const KIND = { password: 'E-mail and password', google: 'Google', apple: 'Apple', other: 'Other sign-in' };

export async function call(cfg, op, body) {
  const base = `${cfg.baseUrl}/v1/${cfg.clientId}`;
  const init = { credentials: 'include', redirect: 'error' };
  if (body === undefined && op === 'methods') {
    const r = await fetch(`${base}/methods`, init);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error('methods'), { code: j.error || 'AUTHORITY_UNAVAILABLE' });
    return j;
  }
  const c = await fetch(`${base}/csrf`, init);
  const { csrf } = await c.json();
  const r = await fetch(`${base}/${op}`, { ...init, method: 'POST', headers: { 'content-type': 'application/json', 'x-sercle-csrf': csrf }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(op), { code: j.error || 'AUTHORITY_UNAVAILABLE' });
  return j;
}

/** null when the feature is off. `fail(e)` is the page's own error/re-sign-in handler. */
export async function methodsPanel(cfg, { say, fail, refresh }) {
  if (cfg.signInMethods !== true) return null;
  let list;
  try { list = (await call(cfg, 'methods')).methods; } catch (e) { fail(e); return null; }
  const rows = list.map((m) => el('li', {}, `${KIND[m.provider] || KIND.other}`,
    list.length > 1 ? button('Remove', async () => {
      try { await call(cfg, 'unlink', { id: m.id }); say('Sign-in method removed.'); await refresh(); } catch (e) { fail(e); }
    }) : ''));
  return panel('Sign-in methods', [
    el('p', {}, 'Any of these opens the same Sercle account. Adding a method asks you to sign in again first, then to sign in with the new method. Sercle never joins accounts because they share an e-mail address.'),
    el('ul', { class: 'acct-methods' }, ...rows),
    el('p', { class: 'acct-actions' }, button('Add a sign-in method', async () => {
      try { const r = await call(cfg, 'link-begin', {}); location.assign(r.authorizationUrl); } catch (e) { fail(e); }
    }))], { hint: 'You always keep at least one method.' });
}
