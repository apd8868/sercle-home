// Sercle Account on sercle.com: sign in and account management through the official browser client 1.5.0.
// Does nothing while window.SERCLE_ACCOUNT is null (the placeholder page stays as it is).
// Rules (access package 1.1.0, docs/web.md): no Account value is stored by this page, no iframe, no proxy;
// AUTHORITY_UNAVAILABLE means "no decision" and never shows signed in or signed out.
import { createBrowserClient } from '../../vendor/sercle-account-client-1.5.0.mjs';

const cfg = window.SERCLE_ACCOUNT;
const MESSAGES = {
  AUTHORITY_UNAVAILABLE: 'Sercle Account is not available right now. Please try again later.',
  RATE_LIMIT: 'Too many attempts. Please wait a moment and try again.',
  AUTHENTICATION_FAILED: 'Sign-in did not complete. Please try again.',
  SESSION_INVALID: 'Your session has ended. Please sign in again.',
  REAUTHENTICATION_REQUIRED: 'Please sign in again to continue.',
  ACCOUNT_DEACTIVATED: 'This account is deactivated.',
  AGE_REQUIRED: 'Sercle Account needs your age before continuing.',
  AGE_INELIGIBLE: 'This account cannot use Sercle at this time.',
  MFA_REQUIRED: 'Sercle Account needs an extra sign-in step.'
};
const message = (code) => MESSAGES[code] || MESSAGES.AUTHORITY_UNAVAILABLE;

function el(tag, attrs, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, v);
  for (const k of kids) n.append(k);   // text is appended as text nodes, never as markup
  return n;
}
function button(label, onClick, primary) {
  const b = el('button', { type: 'button', class: primary ? 'btn btn-primary' : 'btn btn-ghost' }, label);
  b.addEventListener('click', async () => { b.disabled = true; try { await onClick(); } finally { b.disabled = false; } });
  return b;
}

if (cfg) {
  const live = document.getElementById('acct-live');
  const status = document.getElementById('acct-status');
  const placeholder = document.querySelector('.form-wrap');
  const client = createBrowserClient({ baseUrl: cfg.baseUrl, clientId: cfg.clientId });
  const say = (text) => { status.textContent = text; };

  async function go(begin) {
    try { const r = await begin(); location.assign(r.authorizationUrl); }
    catch (e) { say(message(e.code)); }
  }
  function signedOut() {
    const actions = el('p', { class: 'acct-actions' }, button('Sign in to Sercle', () => go(client.beginSignIn), true));
    if (cfg.createAccount === true) actions.append(button('Create account', () => go(client.beginCreateAccount)));
    live.replaceChildren(el('h1', {}, 'Sign in to Sercle'),
      el('p', { class: 'sub' }, 'You will continue on Sercle Account and return here.'), actions);
  }
  async function signedIn() {
    const account = await client.getCurrentAccount();
    let profile = null;
    try { profile = await client.getCurrentProfile(); } catch (e) { if (e.code !== 'PROFILE_NOT_FOUND') throw e; }
    const name = (profile && (profile.displayName || profile.handle)) || 'your Sercle Account';
    const facts = el('dl', { class: 'acct-facts' });
    if (profile && profile.handle) facts.append(el('dt', {}, 'Handle'), el('dd', {}, '@' + profile.handle));
    if (account.created_at) facts.append(el('dt', {}, 'Member since'), el('dd', {}, String(account.created_at).slice(0, 10)));
    live.replaceChildren(el('h1', {}, 'Signed in'),
      el('p', { class: 'sub' }, 'Signed in as ' + name + '.'), facts,
      el('p', { class: 'acct-actions' },
        button('Download my data', async () => {
          try {
            const data = await client.exportData();
            const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
            const a = el('a', { href: url, download: 'sercle-account-export.json' }); a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000); say('Your data download has started.');
          } catch (e) { say(message(e.code)); }
        }),
        button('Sign out on this browser', async () => {
          try { await client.signOut(); say('Signed out on this browser.'); signedOut(); } catch (e) { say(message(e.code)); }
        }),
        button('Sign out of Sercle on all devices', async () => {
          try { await client.signOutEverywhere(); say('Signed out of Sercle on all devices.'); signedOut(); } catch (e) { say(message(e.code)); }
        })));
  }
  async function start() {
    const returned = new URLSearchParams(location.search).get('account_error');
    if (returned) { say(message(/^[A-Z_]{3,40}$/.test(returned) ? returned : '')); history.replaceState(null, '', location.pathname + location.hash); }
    let state;
    try { state = await client.getSessionState(); } catch (e) { say(message(e.code)); return; }   // no decision: keep the placeholder
    if (state.state === 'AUTHORITY_UNAVAILABLE') { say(message('AUTHORITY_UNAVAILABLE')); return; }
    placeholder.hidden = true; live.hidden = false;
    document.querySelector('.env').textContent = 'Connected to Sercle Account';
    if (state.state === 'AUTHENTICATED') {
      try { await signedIn(); } catch (e) { say(message(e.code)); if (e.code === 'SESSION_INVALID') signedOut(); }
    } else signedOut();
  }
  start();
}
