// CONSENT-001 (My Sercle side): when Account names approved Terms / Privacy Policy versions, a person must accept those exact versions once
// before using My Sercle. Account answers 400 INVALID_REQUEST while the feature is off, which is treated as "nothing to accept". No text is stored here.
import { el, button, panel } from './ui.mjs';
import { call } from './methods.mjs';

const LINK = { terms: ['/terms.html', 'Terms'], privacy: ['/privacy.html', 'Privacy Policy'] };

export async function consentStatus(cfg) {
  try { const r = await fetch(`${cfg.baseUrl}/v1/${cfg.clientId}/consent`, { credentials: 'include', redirect: 'error' }); if (!r.ok) return null; const j = await r.json(); return Array.isArray(j.required) ? j : null; } catch { return null; }
}

export function consentPanel(cfg, status, { say, done }) {
  const docs = status.required.map((d) => ({ document: d.document, version: d.version }));
  const links = status.required.map((d) => el('li', {}, el('a', { href: (LINK[d.document] || ['#'])[0], target: '_blank', rel: 'noopener' }, (LINK[d.document] || [0, d.document])[1])));
  return panel('Terms and Privacy Policy', [
    el('p', {}, 'Please read and accept the current Terms and Privacy Policy to continue. We keep a record of the version you accepted and when.'),
    el('ul', { class: 'acct-methods' }, ...links),
    el('p', { class: 'acct-actions' }, button('I agree', async () => {
      try { await call(cfg, 'accept-consent', { documents: docs }); say('Thank you. Your agreement was recorded.'); await done(); } catch (e) { say('We could not record your agreement. Please try again.'); }
    }, true))], { wide: true });
}
