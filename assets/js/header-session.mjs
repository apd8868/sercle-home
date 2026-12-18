// HEADER-SESSION-001: the site header shows the person's unified Sercle session. Signed out: the header keeps "Sign in" and "Create account".
// Signed in: both are replaced by the standard Sercle user menu (avatar, My Sercle, Account settings, sign out). Nothing is stored here; the answer
// comes from Sercle Account on every page load. An Account that cannot answer changes nothing (the header stays as served).
import { createBrowserClient } from './../vendor/sercle-account-client-1.5.0.mjs';
import './mysercle/user-menu.mjs';

const cfg = window.SERCLE_ACCOUNT;
if (cfg && cfg.baseUrl && cfg.clientId && !document.getElementById('ms-user-menu')) {
  const client = createBrowserClient({ baseUrl: cfg.baseUrl, clientId: cfg.clientId });
  client.getSessionState().then((s) => {
    if (!s || s.state !== 'AUTHENTICATED') return;
    const actions = document.querySelector('.head-actions');
    if (!actions) return;
    const menu = document.createElement('sercle-user-menu');
    menu.id = 'site-user-menu';
    menu.setAttribute('signout-label', 'Sign out on this browser');
    menu.platform = 'Sercle'; menu.myAccountOrigin = location.origin; menu.client = client;
    menu.addEventListener('sercle-signout', async (ev) => { ev.preventDefault(); try { await client.signOut(); } finally { location.reload(); } });
    menu.addEventListener('sercle-signed-out-everywhere', () => location.reload());
    actions.querySelectorAll('a.text-link, a.btn-ghost').forEach((a) => { if (/account/.test(a.getAttribute('href') || '')) { a.hidden = true; a.style.display = 'none'; } });
    document.querySelectorAll('#mobile-menu a[href="account"]').forEach((a) => { a.textContent = 'My Sercle'; });
    const toggle = actions.querySelector('.menu-toggle');
    actions.insertBefore(menu, toggle || null);
  }).catch(() => {});
}
