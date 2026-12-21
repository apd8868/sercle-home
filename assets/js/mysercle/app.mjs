// My Sercle — the user management centre for the whole Sercle ecosystem (SERCLE-MY-ACCOUNT-001/002), at https://sercle.com/account.
// Identity and security come from Sercle Account through the official browser client 1.5.0; commercial areas come from Sercle Commerce
// (not connected yet → "Not available yet"). Rules kept from WEB-005 / access package 1.1.0 docs/web.md:
//  - no Account value is stored by this page (only a short "which section" note in sessionStorage while signing in), no iframe, no proxy;
//  - AUTHORITY_UNAVAILABLE means "no decision": never shown as signed in or signed out;
//  - every request is about the signed-in person only (the session cookie lives on Account's origin; no identifier is ever sent);
//  - new-account registration stays closed (createAccount must be exactly true to offer it).
import { methodsPanel, call as accountCall } from './methods.mjs';
import { consentStatus, consentPanel } from './consent.mjs';
import { createBrowserClient } from '../../vendor/sercle-account-client-1.5.0.mjs';
import { createProfessionalIdentityClient } from '../../vendor/sercle-professional-identity-client-1.0.0.mjs';
import { createIdentitySharingClient } from '../../vendor/sercle-identity-sharing-client-1.0.0.mjs';
import { GROUPS, SECTIONS, EXTENSIONS, section, isExtension } from './sections.mjs';
import { slugFromPath, subFromPath, payArea, quoteFromSearch, safeReturn, sectionHref, RESUME_KEY, makeResume, readResume } from './routes.mjs';
import { createCommerce, ITEM_KINDS, RIGHT_SOURCES, RIGHT_SCOPES, formatMoney } from './commerce.mjs';
import { createFulfillment } from './fulfillment.mjs';
import { createCart } from './cart.mjs';
import { createQuotes } from './quotes.mjs';
import { createCheckout } from './checkout.mjs';
import { createRefunds, isDigitalKind } from './refunds.mjs';
import { createMembershipBuy } from './membership-buy.mjs';
import { ICONS, el, button, notAvailable, panel, facts, confirmDialog, continuePayment, orderState, ORDER_ID, initials } from './ui.mjs';
import { IDENTITY_TYPES, identityLabel, VISIBILITY, VERIFICATION, SHARING_TEXT, createIdentityStore, publicIdentities, primaryIdentity, draftAdd, draftRemove, draftSetVisibility, draftSetPrimary, draftHideAll } from './identity.mjs';
import { createEarnings } from './earnings.mjs';
import { createLicences } from './works.mjs';
import { CREATOR_AREAS, creatorArea, suggested, creatorStart, areaState, STATE_LABELS, WORK_TYPES, RELATIONSHIPS, WORK_STATUS, PLATFORMS, PLATFORM_STATES, labelOf, madeLabel, createWorks } from './creator.mjs';
import './user-menu.mjs';
// One account-deletion scope text for the Security page and the confirm dialog (DELNOTICE-NAR-064: Narrative's server-side story copies are deleted with the account).
const DELETE_SCOPE = 'This deletes your Sercle Account. Copies of your Narrative stories on Sercle\'s servers are deleted with it; copies in server backups are removed when those backups expire, and stories kept only on your own device stay there. Data held by other Sercle platforms is not yet deleted with it: delete it in each platform first, where possible, or email support@sercle.com. Some security records, and records we are required by law to keep, may not be deleted straight away. This cannot be undone or cancelled.';

const cfg = window.SERCLE_ACCOUNT;
const RETURN_KEY = 'mysercle.return';   // the validated platform return link of this tab (never an Account value)
const commerce = createCommerce(window.SERCLE_COMMERCE || null);
const works = createWorks(window.SERCLE_CREATOR || null);   // MY-ACCOUNT-006: platform work references (null in production → not connected)
const SLOW_MS = 300;   // how long the page before stays on screen while the next one is read
let commerceLive = false; // true only after this person's Commerce session was actually established
const MESSAGES = {
  AUTHORITY_UNAVAILABLE: 'Sercle Account is not available right now. Please try again later.',
  RATE_LIMIT: 'Too many attempts. Please wait a moment and try again.',
  AUTHENTICATION_FAILED: 'Sign-in did not complete. Please try again.',
  LINK_CONFLICT: 'That sign-in method already belongs to another Sercle account, or this account has the most methods allowed. Nothing was changed.',
  ACCOUNT_EMAIL_IN_USE: 'A Sercle account already uses this e-mail address, so no new account was created. Sign in to that account with the method you used for it, then add this sign-in under Security > Sign-in methods.',
  ACCOUNT_NOT_FOUND: 'You signed in, but there is no Sercle account for this sign-in. New accounts are not open yet. Sign in with the method you used for your existing Sercle account.',
  ACCOUNT_NOT_FOUND_OPEN: 'You signed in, but this e-mail sign-in has no Sercle account yet. Choose "Continue with Google" to make a free one, or sign in with the method you used before. If you already have an account, do not create a second one: sign in to it, then add this method under Security.',
  TRANSACTION_EXPIRED: 'Signing in took too long and was stopped. Please sign in again.',
  SESSION_INVALID: 'Your session has ended. Please sign in again.',
  REAUTHENTICATION_REQUIRED: 'For your security, please sign in again, then repeat this step.',
  ACCOUNT_DEACTIVATED: 'This account is deactivated. You can restore it by signing in again.',
  AGE_REQUIRED: 'Sercle Account needs your age before continuing.',
  AGE_INELIGIBLE: 'This account cannot use Sercle at this time.',
  MFA_REQUIRED: 'Sercle Account needs an extra sign-in step.',
  HANDLE_INVALID: 'Handles use 3–24 characters: a letter first, then lowercase letters, numbers or _. Some words are reserved.',
  HANDLE_UNAVAILABLE: 'That handle is taken. Please choose another.',
  PROFILE_INVALID: 'Please check the profile details.',
  CONFLICT: 'Your profile changed somewhere else. It has been reloaded; please try again.',
  IDENTITY_CONFLICT: 'Your identities were changed in another window or device. The latest version is shown now; please make your change again.',
  CSRF_REJECTED: 'Please reload the page and try again.',
  IDENTITY_PRIMARY_HIDDEN: 'Your primary identity must be public. Make it public or choose another primary.',
  IDENTITY_PRIMARY_MULTIPLE: 'Choose only one primary identity.',
  IDENTITY_DUPLICATE: 'Each identity can be added once.',
  IDENTITY_UNKNOWN_TYPE: 'That identity is not available.',
  IDENTITIES_TOO_MANY: 'You have added the maximum number of identities.',
  IDENTITIES_INVALID: 'Please check your professional identities.',
  SHARING_PLATFORM_UNAVAILABLE: 'This platform cannot read identities now.',
  SHARING_TEXT_CHANGED: 'The text about sharing has changed. Please reload the page and read it again.'
};
const message = (code) => MESSAGES[code] || MESSAGES.AUTHORITY_UNAVAILABLE;
// A sign-in that came back with account_error=<code> (Account transport 1.1.0). The person must be told, and the answer must stay on the
// sign-in page (the 6-15 s status line is not enough): an unknown code is a failed sign-in, never "Account is unavailable".
let returnedError = null;

const $ = (id) => document.getElementById(id);
const status = $('acct-status');
// A message is read out once by screen readers (role="status") and then leaves the screen by itself: 6 seconds, longer for a longer text.
// It stays while the pointer is on it. Removing it is silent; problems that need an answer are shown in the page or dialog itself.
let sayTimer = 0;
const hush = (ms) => { clearTimeout(sayTimer); sayTimer = setTimeout(() => { if (status.matches(':hover')) hush(1500); else status.textContent = ''; }, ms); };
const say = (text) => { clearTimeout(sayTimer); status.textContent = ''; requestAnimationFrame(() => { status.textContent = text; if (text) hush(Math.min(15000, Math.max(6000, String(text).length * 90))); }); };

if (cfg) start();

function currentReturn() {
  const q = new URLSearchParams(location.search).get('return_to');
  const fromQuery = safeReturn(q);
  if (fromQuery) { sessionStorage.setItem(RETURN_KEY, fromQuery.href); return fromQuery; }
  return safeReturn(sessionStorage.getItem(RETURN_KEY));
}

async function start() {
  const client = createBrowserClient({ baseUrl: cfg.baseUrl, clientId: cfg.clientId });
  const params = new URLSearchParams(location.search);
  if (params.get('account_linked') === '1') say('Sign-in method added. Either method now opens this account.');
  const returned = params.get('account_error');
  if (returned) { returnedError = MESSAGES[returned] && /^[A-Z_]{3,40}$/.test(returned) ? MESSAGES[returned === 'ACCOUNT_NOT_FOUND' && cfg.createAccount === true ? 'ACCOUNT_NOT_FOUND_OPEN' : returned] : MESSAGES.AUTHENTICATION_FAILED; say(returnedError); }
  if (params.has('account_error')) { params.delete('account_error'); history.replaceState(null, '', location.pathname + (params.toString() ? '?' + params : '') + location.hash); }

  let slug = slugFromPath(location.pathname) ?? (location.pathname.startsWith('/account') ? 'not-found' : 'overview');
  // Back from Sercle Account (always to /account): resume the section the person asked for.
  const resume = readResume(sessionStorage.getItem(RESUME_KEY));
  sessionStorage.removeItem(RESUME_KEY);

  let state;
  try { state = await client.getSessionState(); } catch (e) { notLoaded(message(e.code)); return; }
  if (state.state === 'AUTHORITY_UNAVAILABLE') { notLoaded(message('AUTHORITY_UNAVAILABLE')); return; }
  document.querySelector('.env').textContent = 'Connected to Sercle Account';

  if (state.state !== 'AUTHENTICATED') return signedOut(client, slug);
  if (resume && slug === 'overview') {
    slug = resume.slug;
    if (resume.ret) sessionStorage.setItem(RETURN_KEY, resume.ret);
    history.replaceState(null, '', sectionHref(slug, resume.ret, resume.area));
  }
  // MY-ACCOUNT-008: professional identities through the separate Account add-on client, only when switched on (off in production).
  const pi = window.SERCLE_PROFESSIONAL_IDENTITY === true ? createProfessionalIdentityClient({ baseUrl: cfg.baseUrl, clientId: cfg.clientId }) : null;
  // MY-ACCOUNT-011: letting a platform read public identities has its own switch; it needs professional identities too.
  const sharing = pi && window.SERCLE_IDENTITY_SHARING === true ? createIdentitySharingClient({ baseUrl: cfg.baseUrl, clientId: cfg.clientId }) : null;
  const app = new App(client, pi, sharing);
  try { await app.load(); } catch (e) {
    if (e.code === 'SESSION_INVALID') return signedOut(client, slug);
    notLoaded(message(e.code)); return;
  }
  app.show(slug);
}

// No decision from Sercle Account: say so where "Loading" stood, never as signed in or signed out.
function notLoaded(text) {
  document.querySelector('.auth').classList.remove('ms-loading');
  document.querySelector('.env').textContent = 'Not connected to Sercle Account';
  $('acct-title').textContent = 'My Sercle could not be opened';
  $('acct-lede').textContent = text;
  $('acct-load-actions').replaceChildren(button('Try again', async () => location.reload(), true), el('a', { class: 'btn btn-ghost', href: '/' }, 'Back to home'));
  say(text);
}

// FREE-REGISTRATION: one click for Google. A new Google identity gets a free account and a session in this same step; a known one signs in.
function beginGoogle(slug) {
  return async () => {
    try {
      sessionStorage.setItem(RESUME_KEY, makeResume(slug, currentReturn()?.href, Date.now(), subFromPath(location.pathname)));
      const r = await accountCall(cfg, 'begin', { intent: 'signin', connection: 'google' });
      location.assign(r.authorizationUrl);
    } catch (e) { sessionStorage.removeItem(RESUME_KEY); say(message(e.code)); }
  };
}

function beginSignIn(client, slug, begin) {
  return async () => {
    try {
      sessionStorage.setItem(RESUME_KEY, makeResume(slug, currentReturn()?.href, Date.now(), subFromPath(location.pathname)));
      const r = await (begin || client.beginSignIn)();
      location.assign(r.authorizationUrl);
    } catch (e) { sessionStorage.removeItem(RESUME_KEY); say(message(e.code)); }
  };
}

function signedOut(client, slug) {
  commerce.disconnect(); works.disconnect();   // every way of signing out ends the other Sercle services' sign-ins too
  const live = $('acct-live'), placeholder = document.querySelector('.form-wrap');
  $('ms-app').hidden = true; document.querySelector('.auth').hidden = false; document.querySelector('.auth').classList.remove('ms-loading');
  placeholder.hidden = true; live.hidden = false;
  const target = section(slug);
  const ret = currentReturn();
  const open = cfg.createAccount === true;
  const actions = open
    ? el('p', { class: 'acct-actions' }, button('Continue with Google', beginGoogle(slug), true), button('Sign in with e-mail', beginSignIn(client, slug)))
    : el('p', { class: 'acct-actions' }, button('Sign in to Sercle', beginSignIn(client, slug), true));
  live.replaceChildren(
    el('p', { class: 'eyebrow' }, 'My Sercle'),
    el('h1', {}, open ? 'Create your free Sercle account or sign in' : 'Sign in to Sercle'),
    returnedError ? el('p', { class: 'acct-note', role: 'alert', id: 'acct-return-error' }, returnedError) : '',
    el('p', { class: 'sub' }, target && slug !== 'overview'
      ? 'Sign in to open ' + target.title + '. You will continue on the Sercle sign-in page and come back here.'
      : 'One account and one place to manage it, for every Sercle platform. You will continue on the Sercle sign-in page and come back here.'),
    actions,
    cfg.createAccount === true
      ? el('p', { class: 'methods' }, 'New here? Continue with Google: your free account is created and you are signed in, nothing else to set up. Already have a Sercle account with e-mail? Sign in with e-mail first, then add Google under Security so you do not end up with two accounts. By continuing you agree to the ', el('a', { href: '/terms.html' }, 'Terms'), ' and the ', el('a', { href: '/privacy.html' }, 'Privacy Policy'), '. Your age is asked once, before you create a profile.')
      : el('p', { class: 'methods' }, 'New Sercle accounts are not open yet. Existing accounts can sign in.'),
    ret ? el('p', { class: 'form-links' }, el('a', { href: ret.href }, '← Back to ' + ret.label)) : '');
  document.title = (target ? target.title + ' — ' : '') + 'My Sercle';
}

// A section is "not available yet" when it is a planned extension, or Commerce-backed while no Commerce session exists.
// Creator Center opens for everyone (D4), but carries the mark while nothing behind it is switched on.
const creatorLive = () => window.SERCLE_PROFESSIONAL_IDENTITY === true || works.connected || commerceLive;
const notYet = (s) => s.source === 'reserved' || (s.source === 'commerce' && !commerceLive) || (s.source === 'creator' && !creatorLive());
function membershipSummary(r) {
  if (!r || r.status !== 'OK') return 'Not available yet';
  const m = ((r.data && r.data.memberships) || []).find((x) => x.status === 'active' || x.status === 'trialing');
  return m ? m.name : 'No membership';
}

class App {
  constructor(client, pi, sharing) { this.client = client; this.sharing = sharing || null; this.account = null; this.profile = null; this.age = null; this.slug = null; this.cart = createCart({ commerce, say, payPage, placeName, link: (slug, label, attrs, area) => this.link(slug, label, attrs, area) }); this.identity = createIdentityStore(pi); this.identities = null; this.fulfillment = createFulfillment({ commerce, say, section, link: (slug, label, attrs, area) => this.link(slug, label, attrs, area), agreed: (a) => this.quotes.agreed(a) });
    this.buyMembership = createMembershipBuy({ commerce, say, payPage, openPay: (url) => this.openPay(url), reload: () => this.show('membership') });
    this.refunds = createRefunds({ commerce, say, payPage, link: (slug, label, attrs, area) => this.link(slug, label, attrs, area) });
    this.earnings = createEarnings({ commerce, say, placeName, link: (slug, label, attrs, area) => this.link(slug, label, attrs, area) });
    this.checkout = createCheckout({ commerce, say, config: window.SERCLE_COMMERCE || {}, link: (slug, label, attrs, area) => this.link(slug, label, attrs, area), go: (slug, area) => { history.pushState(null, '', sectionHref(slug, currentReturn()?.href, area)); this.show(slug); } });
    this.licences = createLicences({ commerce, say, placeName, cartChanged: () => this.cart.load(), link: (slug, label, attrs, area) => this.link(slug, label, attrs, area), go: (slug, area) => { history.pushState(null, '', sectionHref(slug, currentReturn()?.href, area)); this.show(slug, true); } });
    this.quotes = createQuotes({ commerce, say, placeName, tools: this.fulfillment.tools, cartChanged: () => this.cart.load(), link: (slug, label, attrs, area) => this.link(slug, label, attrs, area), go: (slug, area) => { history.pushState(null, '', sectionHref(slug, currentReturn()?.href, area)); this.show(slug, true); } }); }

  async load() {
    this.account = await this.client.getCurrentAccount();
    commerceLive = await commerce.connect(window.SERCLE_ACCOUNT || null, this.account.account_id); // when it fails, the commerce areas show "unavailable" as today
    try { this.profile = await this.client.getCurrentProfile(); } catch (e) { if (e.code !== 'PROFILE_NOT_FOUND') throw e; this.profile = null; }
    this.consent = await consentStatus(cfg);   // null while Account asks for no consent
    try { this.age = await this.client.getAgeEligibility(); } catch (e) { if (e.code === 'SESSION_INVALID') throw e; this.age = null; }
    if (this.identity.available) { try { this.identities = await this.identity.get(); } catch (e) { if (e.code === 'SESSION_INVALID') throw e; this.identities = null; this.identity = createIdentityStore(null); } } // no answer → "Not available yet", never an empty list
    this.membershipLabel = commerceLive ? membershipSummary(await commerce.read('membership')) : 'Not available yet';
    if (commerceLive) await Promise.all([this.cart.load(), this.quotes.load()]);
    document.querySelector('.auth').hidden = true;
    $('ms-app').hidden = false;
    this.cart.onCount = (n) => this.cartSign(n);
    this.renderRail();
    const menu = $('ms-user-menu');
    menu.setAttribute('signout-label', 'Sign out on this browser'); menu.platform = 'Sercle'; menu.myAccountOrigin = location.origin; menu.client = this.client;
    menu.addEventListener('sercle-signout', async (ev) => {
      ev.preventDefault();
      try { await this.client.signOut(); say('Signed out on this browser.'); signedOut(this.client, 'overview'); } catch (e) { say(message(e.code)); }
    });
    menu.addEventListener('sercle-signed-out-everywhere', () => { say('Signed out of Sercle on all devices.'); signedOut(this.client, 'overview'); });
    document.addEventListener('click', (ev) => {
      const a = ev.target.closest && ev.target.closest('a[data-ms], a[href]');
      if (!a || ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      if (!a.dataset.ms) { if (!a.target && payArea(a.href, location.origin)) { ev.preventDefault(); this.openPay(a.href); } return; }
      ev.preventDefault();
      history.pushState(null, '', a.getAttribute('href'));
      this.show(a.dataset.ms, true);
    });
    addEventListener('popstate', () => this.show(slugFromPath(location.pathname) ?? 'not-found', true));
    // Works change on their platform, not here: coming back to this tab reads them again, so a deleted, hidden or revoked work does not stay on screen.
    if (works.connected) document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') this.refreshWorks(); });
  }

  // MASTER-030: Sercle's own payment page is part of My Sercle, so it opens here without loading the whole page again; any other address is left to the browser
  async openPay(url) {
    const pay = payArea(url, location.origin);
    if (!pay) { location.assign(url); return; }
    history.pushState(null, '', sectionHref('billing', currentReturn()?.href, pay));
    await this.show('billing', true);
  }

  // the cart and how many things are in it; without a cart in Commerce there is no sign of one
  hidden(s) { return (s.slug === 'cart' && this.cart.count === null) || (s.slug === 'quotes' && this.quotes.count === null); }
  cartSign(n) {
    const a = $('ms-cart'); a.hidden = n === null; if (n === null) return;
    a.replaceChildren(ICONS('cart'), n ? el('span', { class: 'ct-badge', 'aria-hidden': 'true' }, n > 99 ? '99+' : String(n)) : '');
    a.setAttribute('aria-label', n ? 'Cart, ' + n + (n === 1 ? ' item' : ' items') : 'Cart, empty');
  }

  link(slug, label, attrs = {}, area) {
    return el('a', { href: sectionHref(slug, currentReturn()?.href, area), 'data-ms': slug, ...attrs }, ...[].concat(label));
  }

  renderRail() {
    const rail = $('ms-rail'); rail.replaceChildren();
    rail.append(el('a', { class: 'brand', href: '/', 'aria-label': 'Sercle home' }, el('span', { class: 'wordmark', role: 'img', 'aria-label': 'SERCLE' })));
    rail.append(el('p', { class: 'ms-rail-title' }, 'My Sercle'));
    for (const g of GROUPS) {
      const ul = el('ul', {});
      for (const s of SECTIONS.filter((x) => x.group === g.id && !this.hidden(x))) {
        ul.append(el('li', {}, this.link(s.slug, [ICONS(s.icon), el('span', {}, s.title), notYet(s) ? el('span', { class: 'ms-na-dot', title: 'Not available yet' }, el('span', { class: 'visually-hidden' }, ' (not available yet)')) : ''])));
      }
      rail.append(el('p', { class: 'ms-group' }, g.label), ul);
    }
    const more = el('ul', {});
    for (const x of EXTENSIONS) more.append(el('li', {}, this.link(x.slug, [el('span', {}, x.title), el('span', { class: 'visually-hidden' }, ' (not available yet)')], { class: 'ms-ext' })));
    rail.append(el('details', { class: 'ms-more' }, el('summary', {}, 'Coming later'), more));
    const ret = currentReturn();
    if (ret) rail.append(el('a', { class: 'ms-back', href: ret.href }, '← Back to ' + ret.label));
  }

  async show(slug, focus) {
    // CONSENT-001: the exact current Terms/Privacy versions must be accepted first (only when Account names them).
    if (this.consent && this.consent.satisfied === false) { this.turn = (this.turn || 0) + 1; clearTimeout(this.slow); $('ms-content').removeAttribute('aria-busy'); $('ms-content').inert = false; $('ms-title').textContent = 'My Sercle'; $('ms-content').replaceChildren(consentPanel(cfg, this.consent, { say, done: async () => { this.consent = await consentStatus(cfg); this.show(slug); } })); return; }
    // FREE-REGISTRATION: a person who has not declared an age declares it first (it protects people under 13 and drives the minor protections).
    if (this.age && this.age.ageEligibility === 'UNDECLARED' && slug !== 'personal-information') { say('Please declare your age first.'); slug = 'personal-information'; history.replaceState(null, '', sectionHref(slug)); }
    this.slug = slug;
    const turn = this.turn = (this.turn || 0) + 1;
    const s = section(slug);
    for (const a of document.querySelectorAll('#ms-rail a[data-ms]')) {
      if (a.dataset.ms === slug) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    }
    $('ms-cart').classList.toggle('ct-quiet', slug === 'seller');   // a phone's header has no room for it beside the studio's title
    this.area = slugFromPath(location.pathname) === slug ? (slug === 'quotes' ? (subFromPath(location.pathname) ?? quoteFromSearch(location.search)) : subFromPath(location.pathname)) : null;   // sub-page (Creator Center area, one purchase, the studio), read back from the path
    const ca = slug === 'creator' && this.area ? creatorArea(this.area) : null, area = this.area;
    const up = !area || slug === 'creator' ? null : slug === 'billing' ? ['Checkout', 'billing', null, 'Billing & Payments'] : slug === 'quotes' ? ['Request and quote', 'quotes', null, 'Quotes'] : slug === 'purchases' ? ['Order tracking', 'purchases', null, 'Purchases'] : slug === 'library' ? (area === 'browse' ? ['On sale', 'library', null, 'My Library'] : area.startsWith('lst_') ? ['On sale', 'library', 'browse', 'On sale'] : ['Your licence', 'library', null, 'My Library']) : area === 'fulfillment' ? ['Fulfillment Studio', 'seller', null, 'Seller Center'] : area === 'earnings' ? ['Earnings', 'seller', null, 'Seller Center'] : area === 'fees' ? ['Fees', 'seller', null, 'Seller Center'] : ['Studio order', 'seller', 'fulfillment', 'Fulfillment Studio'];
    const title = s ? (ca ? ca.title : up ? up[0] : s.title) : 'Page not found';
    $('ms-title').textContent = slug === 'overview' ? 'My Sercle' : title;
    document.title = (slug === 'overview' ? 'My Sercle' : title + ' — My Sercle') + ' — Sercle';
    const back = $('ms-back');
    back.hidden = slug === 'overview';
    const to = ca ? ['', 'creator', null, 'Creator Center'] : up || ['', 'overview', null, 'My Sercle'];
    back.setAttribute('href', sectionHref(to[1], currentReturn()?.href, to[2])); back.dataset.ms = to[1]; back.textContent = '‹ ' + to[3];
    const ret = currentReturn(), topRet = $('ms-return');
    topRet.hidden = !ret; if (ret) { topRet.href = ret.href; topRet.textContent = 'Back to ' + ret.label; }
    // What is on screen stays until the next page is there; only a slow answer shows the grey bar. Nothing on the old page can be used meanwhile.
    const content = $('ms-content'), wait = () => content.replaceChildren(el('div', { class: 'skeleton', 'aria-hidden': 'true' }));
    content.setAttribute('aria-busy', 'true'); content.inert = true;
    clearTimeout(this.slow);
    if (content.childElementCount) this.slow = setTimeout(wait, SLOW_MS); else wait();
    let nodes;
    try { nodes = await this.render(slug); } catch (e) {
      if (e.code === 'SESSION_INVALID') { signedOut(this.client, slug); say(message('SESSION_INVALID')); return; }
      // only a coded error from Sercle Account is reported as one; anything else is this page's own failure
      nodes = [panel('Something went wrong', [el('p', { class: 'error-box', role: 'alert' }, e && e.code ? message(e.code) : 'This page could not be shown. Please reload and try again.')], { wide: true })];
    }
    if (this.turn !== turn) return;   // a later navigation won
    clearTimeout(this.slow);
    content.replaceChildren(...nodes);
    content.removeAttribute('aria-busy'); content.inert = false;
    for (const n of nodes) if (n && typeof n.shown === 'function') n.shown();   // what can only be drawn once it is in the page
    if (focus) { window.scrollTo(0, 0); $('ms-title').focus(); }
  }

  async render(slug) {
    if (slug === 'not-found' || !section(slug)) return [panel('Page not found', [el('p', {}, 'This My Sercle page does not exist. '), this.link('overview', 'Go to My Sercle')], { wide: true })];
    if (isExtension(slug)) { const x = section(slug); return [notAvailable(x.title, x.summary, 'This area is planned for a later release of My Sercle.', { wide: true })]; }
    const R = {
      overview: () => this.overview(), 'personal-information': () => this.personal(), security: () => this.security(),
      privacy: () => this.privacy(), help: () => this.help(), preferences: () => this.reserved('preferences'),
      notifications: () => (commerceLive ? this.fulfillment.notifications() : this.reserved('notifications')), membership: () => this.membership(), 'products-access': () => this.access(),
      'usage-credits': () => this.usage(), cart: () => this.cart.page(), quotes: () => (!commerceLive ? this.reserved('quotes') : this.area ? this.quotes.one(this.area) : this.quotes.page()), purchases: () => this.purchases(), billing: () => this.billing(), library: () => this.library(),
      seller: () => this.seller(), creator: () => this.creator()
    };
    return R[slug]();
  }

  // ---------- Account-backed sections ----------
  displayName() { return (this.profile && (this.profile.displayName || this.profile.handle)) || 'your Sercle Account'; }
  ageLabel() {
    const a = this.age && this.age.ageEligibility;
    return a === 'ADULT' ? 'Adult' : a === 'MINOR' ? 'Under 18 (minor protections apply)' : a === 'UNDECLARED' ? 'Not declared yet' : a === 'INELIGIBLE' ? 'Not eligible' : 'Not available';
  }
  stateLabel() {
    const s = this.account && this.account.state;
    return s === 'ACTIVE' ? 'Active' : s === 'DEACTIVATED' ? 'Deactivated' : s === 'DELETION_PENDING' ? 'Deletion requested' : s ? s.charAt(0) + s.slice(1).toLowerCase() : 'Unknown';
  }

  overview() {
    const hello = el('section', { class: 'panel wide ms-hello' },
      el('div', { class: 'ms-hello-id' }, el('span', { class: 'avatar ms-avatar-l', 'aria-hidden': 'true' }, initials(this.profile)),
        el('div', {}, el('h2', {}, this.profile ? 'Hello, ' + (this.profile.displayName || this.profile.handle) : 'Welcome to My Sercle'),
          el('p', { class: 'hint' }, 'One account and one place to manage it, for every Sercle platform.'))),
      facts([
        this.profile && ['Handle', '@' + this.profile.handle],
        ['Account status', this.stateLabel()],
        this.account && this.account.created_at && ['Member since', String(this.account.created_at).slice(0, 10)],
        ['Age status', this.ageLabel()],
        ['Professional identity', this.identitySummary()],
        ['Membership', this.membershipLabel || 'Not available yet']
      ]),
      this.profile ? '' : el('p', { class: 'acct-actions' }, this.link('personal-information', 'Create your profile', { class: 'btn btn-primary' })));
    const cards = el('ul', { class: 'ms-cards' });
    for (const s of SECTIONS.filter((x) => x.slug !== 'overview' && !this.hidden(x))) {
      const na = notYet(s);
      cards.append(el('li', {}, this.link(s.slug, [ICONS(s.icon), el('span', { class: 't' }, el('strong', {}, s.title), el('small', {}, s.summary),
        na ? el('span', { class: 'pill ms-pill-na' }, 'Not available yet') : '')], { class: 'tile ms-card' })));
    }
    const note = el('p', { class: 'anno ms-commerce-note' }, commerceLive
      ? (commerce.synthetic ? 'Synthetic test data — local layout check only.' : 'Membership and purchase data come from Sercle Commerce.')
      : 'Memberships, purchases, payments, credits and sales will appear here when Sercle Commerce opens. Nothing is charged today.');
    const later = el('ul', { class: 'ms-links' }, ...EXTENSIONS.map((x) => el('li', {}, this.link(x.slug, x.title), ' — not available yet')));
    return [hello, el('section', { class: 'panel wide' }, el('div', { class: 'panel-head' }, el('h2', {}, 'Manage your account')), cards),
      panel('Coming later', [later], { wide: true, hint: 'Planned areas of My Sercle.' }), note];
  }

  personal() {
    const out = [];
    const view = el('div', {});
    const draw = () => {
      if (!this.profile) {
        view.replaceChildren(el('p', {}, 'You have not created a Sercle profile yet. Your profile is how you appear on Sercle platforms.'), this.profileForm(view, draw));
        return;
      }
      const p = this.profile;
      view.replaceChildren(facts([['Display name', p.displayName], ['Handle', '@' + p.handle], ['Profile picture', avatarLabel(p.avatar)],
        p.updated_at && ['Last updated', String(p.updated_at).slice(0, 10)]]),
      el('p', { class: 'acct-actions' }, button('Edit profile', () => { view.replaceChildren(this.profileForm(view, draw)); view.querySelector('input').focus(); }, true)));
    };
    draw();
    out.push(panel('Profile', [view], { hint: 'Shown on Sercle platforms.' }));
    out.push(this.identityPanel());
    out.push(panel('Age status', [this.ageView()], { hint: 'Sercle Account decides the age class; this page never calculates it.' }));
    out.push(panel('Sign-in email', [el('p', {}, 'Your sign-in email and password are managed on the Sercle sign-in page. To change your password, choose "Reset password" there.')]));
    return out;
  }

  profileForm(view, done) {
    const p = this.profile || { displayName: '', handle: '', avatar: 'default' };
    const err = el('p', { class: 'error-box', role: 'alert', hidden: '' });
    const f = el('form', { class: 'ms-form', novalidate: '' },
      field('ms-dn', 'Display name', el('input', { id: 'ms-dn', name: 'displayName', maxlength: '80', autocomplete: 'nickname', value: p.displayName || '', required: '' }), 'Up to 80 characters.'),
      field('ms-h', 'Handle', el('input', { id: 'ms-h', name: 'handle', maxlength: '24', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'none', value: p.handle || '', required: '' }), '3–24 characters: a letter first, then lowercase letters, numbers or _.'),
      el('fieldset', { class: 'ms-avatars' }, el('legend', {}, 'Profile picture'),
        ...['default', 'circle', 'leaf', 'star'].map((a) => el('label', { class: 'opt' }, el('input', { type: 'radio', name: 'avatar', value: a, ...(a === (p.avatar || 'default') ? { checked: '' } : {}) }), avatarLabel(a)))),
      err,
      el('p', { class: 'acct-actions' }, el('button', { type: 'submit', class: 'btn btn-primary' }, this.profile ? 'Save changes' : 'Create profile'),
        this.profile ? button('Cancel', () => done()) : ''));
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const data = { displayName: f.displayName.value.trim(), handle: f.handle.value.trim().toLowerCase(), avatar: f.avatar.value || 'default' };
      err.hidden = true;
      if (!data.displayName || data.displayName.length > 80) { err.textContent = 'Please enter a display name (up to 80 characters).'; err.hidden = false; f.displayName.focus(); return; }
      if (!/^[a-z][a-z0-9_]{2,23}$/.test(data.handle)) { err.textContent = message('HANDLE_INVALID'); err.hidden = false; f.handle.focus(); return; }
      const submit = f.querySelector('button[type=submit]'); submit.disabled = true;
      try {
        this.profile = this.profile ? await this.client.updateProfile(data, this.profile.revision) : await this.client.createProfile(data);
        say('Profile saved.'); done();
      } catch (e) {
        if (e.code === 'CONFLICT') { try { this.profile = await this.client.getCurrentProfile(); } catch { /* keep */ } }
        if (e.code === 'AGE_REQUIRED') { err.textContent = 'Please declare your age below first.'; } else err.textContent = message(e.code);
        err.hidden = false;
      } finally { submit.disabled = false; }
    });
    return f;
  }

  ageView() {
    const box = el('div', {});
    const a = this.age && this.age.ageEligibility;
    if (!this.age) { box.append(el('p', {}, 'Age status is not available right now.')); return box; }
    box.append(facts([['Status', this.ageLabel()]]));
    if (a !== 'UNDECLARED') return box;
    const now = new Date(), years = [];
    for (let y = now.getFullYear(); y >= now.getFullYear() - 110; y--) years.push(y);
    const err = el('p', { class: 'error-box', role: 'alert', hidden: '' });
    const f = el('form', { class: 'ms-form', novalidate: '' },
      el('p', {}, 'Some Sercle platforms need to know whether you are an adult. Enter your birth month and year. Only the result (adult, under 18) is kept, not your birth date.'),
      el('div', { class: 'ms-row' },
        field('ms-bm', 'Birth month', el('select', { id: 'ms-bm', name: 'm', required: '' }, el('option', { value: '' }, 'Month'), ...Array.from({ length: 12 }, (_, i) => el('option', { value: String(i + 1) }, new Date(2000, i, 1).toLocaleString('en', { month: 'long' }))))),
        field('ms-by', 'Birth year', el('select', { id: 'ms-by', name: 'y', required: '' }, el('option', { value: '' }, 'Year'), ...years.map((y) => el('option', { value: String(y) }, String(y)))))),
      el('p', { class: 'hint' }, 'You can declare this once; it cannot be changed here afterwards. People under 13 cannot use Sercle, and their account is closed.'),
      err, el('p', { class: 'acct-actions' }, el('button', { type: 'submit', class: 'btn btn-primary' }, 'Declare age')));
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault(); err.hidden = true;
      const birthMonth = Number(f.m.value), birthYear = Number(f.y.value);
      if (!birthMonth || !birthYear) { err.textContent = 'Please choose your birth month and year.'; err.hidden = false; return; }
      const ok = await confirmDialog({ title: 'Declare your age?', body: 'You are declaring ' + f.m.selectedOptions[0].textContent + ' ' + birthYear + '. This cannot be changed here afterwards.', confirm: 'Declare age' });
      if (!ok) return;
      try { this.age = await this.client.declareAge({ birthYear, birthMonth }); say('Age declared.'); box.replaceWith(this.ageView()); }
      catch (e) { if (e.code === 'AGE_INELIGIBLE') { signedOut(this.client, 'overview'); say(message('AGE_INELIGIBLE')); return; } err.textContent = message(e.code); err.hidden = false; }
    });
    box.append(f);
    return box;
  }

  async security() {
    const sessions = panel('Sign-in and sessions', [
      el('p', {}, 'You sign in on the Sercle sign-in page. To change your password, choose "Reset password" on that page.'),
      facts([['Two-step verification', 'Not available yet']]),
      el('p', { class: 'acct-actions' },
        button('Sign out on this browser', async () => {
          try { await this.client.signOut(); say('Signed out on this browser.'); signedOut(this.client, 'overview'); } catch (e) { say(message(e.code)); }
        }),
        button('Sign out of Sercle on all devices', async () => {
          const ok = await confirmDialog({ title: 'Sign out of Sercle on all devices?', body: 'This ends every Sercle session you have, on every platform and device, including this one.', confirm: 'Sign out everywhere' });
          if (!ok) return;
          try { await this.client.signOutEverywhere(); say('Signed out of Sercle on all devices.'); signedOut(this.client, 'overview'); } catch (e) { say(message(e.code)); }
        }))], { hint: 'Sessions are managed by Sercle Account.' });
    let del = null;
    try { del = await this.client.getDeletionStatus(); } catch (e) { if (e.code === 'SESSION_INVALID') throw e; }
    const lifecycle = el('div', {});
    if (del && del.state && del.state !== 'ACTIVE') {
      lifecycle.append(el('p', { class: 'error-box' }, 'Deletion of this account has been requested. It cannot be cancelled.'));
    } else {
      lifecycle.append(
        el('h3', { class: 'ms-h3' }, 'Deactivate account'),
        el('p', {}, 'Your account is paused and you are signed out everywhere. You can restore it later by signing in and choosing to restore it.'),
        el('p', { class: 'acct-actions' }, button('Deactivate account', () => this.lifecycle('deactivate'))),
        el('h3', { class: 'ms-h3' }, 'Delete account'),
        el('p', {}, DELETE_SCOPE + ' Consider downloading your data first.'),
        el('p', { class: 'acct-actions' }, button('Delete account…', () => this.lifecycle('delete'), false, 'btn btn-danger')));
    }
    const methods = await methodsPanel(cfg, { say, fail: (e) => this.reauthOr(e, 'security'), refresh: () => this.show('security') });
    return [sessions, ...(methods ? [methods] : []), panel('Account status', [facts([['Status', this.stateLabel()]]), lifecycle], { hint: 'For your security, these steps may ask you to sign in again first.' })];
  }

  async lifecycle(kind) {
    const del = kind === 'delete';
    const ok = await confirmDialog(del
      ? { title: 'Delete your Sercle Account?', body: DELETE_SCOPE, confirm: 'Delete account', danger: true, typed: 'DELETE' }
      : { title: 'Deactivate your Sercle Account?', body: 'You will be signed out everywhere. You can restore the account later by signing in.', confirm: 'Deactivate', danger: true });
    if (!ok) return;
    try {
      if (del) await this.client.requestDeletion(); else await this.client.requestDeactivation();
      say(del ? 'Deletion requested. You have been signed out.' : 'Account deactivated. You have been signed out.');
      signedOut(this.client, 'overview');
    } catch (e) { this.reauthOr(e, 'security'); }
  }

  reauthOr(e, slug) {
    if (e.code === 'REAUTHENTICATION_REQUIRED' || e.code === 'MFA_REQUIRED') {
      say(message(e.code));
      const go = beginSignIn(this.client, slug, e.code === 'MFA_REQUIRED' ? this.client.beginStepUp : this.client.beginSignIn);
      const c = $('ms-content');
      c.prepend(panel('Sign in again', [el('p', {}, message(e.code)), el('p', { class: 'acct-actions' }, button('Sign in again', go, true))], { wide: true }));
      return;
    }
    say(message(e.code));
  }

  privacy() {
    return [
      panel('Download your data', [
        el('p', {}, 'Get a copy of what Sercle Account holds about you: account, profile, age status, sign-in methods, active sessions, platforms used and account events. Data that platforms hold themselves is downloaded from each platform.'),
        el('p', { class: 'acct-actions' }, button('Download my data', async () => {
          try {
            const data = await this.client.exportData();
            const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
            const a = el('a', { href: url, download: 'sercle-account-export.json' }); document.body.append(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000); say('Your data download has started.');
          } catch (e) { this.reauthOr(e, 'privacy'); }
        }, true))], { hint: 'Format sercle.account.export.v1 (JSON).' }),
      panel('How your data is handled', [el('ul', { class: 'ms-links' },
        el('li', {}, el('a', { href: '/privacy' }, 'Sercle Privacy Policy')), el('li', {}, el('a', { href: '/terms' }, 'Sercle Terms')),
        el('li', {}, this.link('security', 'Deactivate or delete your account')), el('li', {}, el('a', { href: 'mailto:support@sercle.com' }, 'support@sercle.com')))]),
      ...(this.sharing && this.identity.available ? [this.sharingPanel()] : []),
      notAvailable('Privacy choices', this.sharing && this.identity.available ? 'Choices such as personalisation will be managed here.' : 'Choices such as personalisation and data sharing across platforms will be managed here.', 'Not available yet.')
    ];
  }

  // MY-ACCOUNT-011 (Owner D5): which platforms may read the person's PUBLIC identities. Off for each platform until the person allows it here.
  sharingPanel() {
    const box = el('div', { id: 'identity-sharing', 'aria-live': 'polite' }, el('p', { class: 'hint' }, 'Loading…'));
    const err = el('p', { class: 'error-box', role: 'alert', hidden: '' });
    const day = (v) => new Date(v).toLocaleDateString(undefined, { dateStyle: 'medium' });
    const unknown = () => box.replaceChildren(el('p', { class: 'error-box', role: 'alert' }, 'Your choices cannot be shown right now. Please try again later.'));
    const change = async (p, work, done) => {
      err.hidden = true;
      try { draw(await work()); say(done); const b = box.querySelector('[data-share="' + p + '"]'); if (b) b.focus(); }
      catch (e) {
        if (e.code === 'SESSION_INVALID') { signedOut(this.client, 'privacy'); say(message('SESSION_INVALID')); return; }
        // the change may or may not have reached Account: show what Account says now, never the old state as if it were certain
        await this.sharing.getIdentitySharing().then(draw, unknown);
        err.textContent = message(e.code); err.hidden = false;
      }
    };
    const draw = (v) => {
      const pub = publicIdentities(this.identityList());
      box.replaceChildren(
        el('p', {}, pub.length ? 'Public now: ' + pub.map((x) => x.label).join(', ') + '.' : 'You have no public identity now, so there is nothing to read. ', pub.length ? '' : this.link('personal-information', 'Manage identities')),
        v.platforms.length ? el('ul', { class: 'list ms-share' }, ...v.platforms.map((x) => {
          const name = labelOf(PLATFORMS, x.platform, x.platform);
          const state = (x.shared ? 'Allowed since ' + day(x.since) : 'Not allowed') + (x.offered ? '' : ' · cannot read identities now') + (x.lastSharedAt ? ' · last read ' + day(x.lastSharedAt) : '');
          const b = x.shared || !x.offered
            ? button('Stop', () => change(x.platform, () => this.sharing.withdraw(x.platform), name + ' can no longer read your public identities.'))
            : button('Allow', async () => {
              if (await confirmDialog({ title: 'Let ' + name + ' read your public identities?', body: SHARING_TEXT.body(name), confirm: 'Allow ' + name }))
                await change(x.platform, () => this.sharing.allow(x.platform, SHARING_TEXT.version), name + ' can now read your public identities.');
            });
          b.dataset.share = x.platform; b.setAttribute('aria-label', (x.shared || !x.offered ? 'Stop ' : 'Allow ') + name);
          return el('li', {}, el('span', {}, el('strong', {}, name), el('small', { class: 'meta ms-block' }, state)), b);
        })) : el('p', { class: 'hint' }, 'No platform can read identities yet.'), err);
    };
    this.sharing.getIdentitySharing().then(draw, (e) => {   // no answer is never shown as "not allowed"
      if (e.code === 'SESSION_INVALID') { signedOut(this.client, 'privacy'); say(message('SESSION_INVALID')); return; }
      unknown();
    });
    return panel('Share your public identities', [box], { hint: 'You choose for each platform. Marking an identity Public does not share it by itself.' });
  }

  help() {
    return [
      panel('Contact Sercle', [el('ul', { class: 'ms-links' },
        el('li', {}, el('a', { href: 'mailto:support@sercle.com' }, 'support@sercle.com'), ' — general, privacy and legal questions'))]),
      panel('Find answers', [el('ul', { class: 'ms-links' },
        el('li', {}, el('a', { href: '/support' }, 'Support')), el('li', {}, el('a', { href: '/status' }, 'Platform status')),
        el('li', {}, el('a', { href: '/worlds' }, 'All Sercle worlds')))])
    ];
  }

  reserved(slug) {
    const s = section(slug);
    const plans = slug === 'preferences'
      ? ['Language and region', 'Display and accessibility', 'Content preferences shared by every platform']
      : ['Account and security messages', 'Product news', 'Messages from platforms you use'];
    return [notAvailable(s.title, s.summary, 'Not available yet. Planned: ' + plans.join(', ') + '.', { wide: true })];
  }

  // ---------- Professional identity (MY-ACCOUNT-006/008/009; Sercle Account extension) ----------
  identityList() { return (this.identities && this.identities.identities) || []; }
  identitySummary() {
    if (!this.identity.available) return 'Not available yet';
    const list = this.identityList();
    if (!list.length) return 'None (optional)';
    const p = primaryIdentity(list);
    const rest = list.filter((x) => x !== p).map((x) => identityLabel(x.type) + (x.visibility === 'hidden' ? ' (hidden)' : ''));
    return (p ? identityLabel(p.type) + ' (primary)' : 'No primary') + (rest.length ? ' · ' + rest.join(', ') : '');
  }
  identityPills(list, { publicOnly } = {}) {
    const shown = publicOnly ? publicIdentities(list) : list.map((x) => ({ type: x.type, label: identityLabel(x.type), primary: x.primary === true, verified: x.verification?.state === 'verified', hidden: x.visibility === 'hidden' }));
    return el('ul', { class: 'ms-id-pills', 'aria-label': publicOnly ? 'Public professional identities' : 'Your professional identities' },
      ...shown.map((x) => el('li', { class: 'pill' + (x.primary ? ' ms-id-primary' : '') + (x.hidden ? ' ms-id-hidden' : '') },
        x.label, x.primary ? el('small', {}, ' · primary') : '', x.hidden ? el('small', {}, ' · hidden') : '', x.verified ? el('small', {}, ' · verified') : '')));
  }
  identityRightsNote() {
    return el('p', { class: 'hint ms-id-note' }, 'A professional identity is a label on your profile. It does not give you publishing, selling or payout rights or any Sercle staff role, and it does not change how you sign in. Those are granted separately by each platform and by Sercle Commerce.');
  }

  // Who can see what, in words: the person always knows which identities are marked public. While sharing is off, nobody else can read any.
  identityAudience(list) {
    const names = (v) => list.filter((x) => x.visibility === v).map((x) => identityLabel(x.type)).join(', ') || 'None';
    return el('div', { class: 'ms-id-audience' }, facts([['Public', names('public')], ['Hidden (only you)', names('hidden')]]),
      this.sharing ? el('p', { class: 'hint' }, 'A platform can read your public identities only after you allow it in ', this.link('privacy', 'Privacy & Data'), '. Hidden ones are never sent. You can change this at any time.') :
      el('p', { class: 'hint' }, 'Sercle does not show your identities to anyone today. Public marks the ones that may be shown if Sercle opens public profiles; hidden ones are never shown. You can change this at any time.'));
  }

  identityPanel() {
    const box = el('div', { id: 'identity' });
    if (!this.identity.available) {
      return notAvailable('Professional identity', 'Show what you do on Sercle: Author, Director, Musician, Seller and more.', 'Not available yet. Sercle Account does not offer professional identities yet.');
    }
    const draw = () => {
      const list = this.identityList();
      if (!list.length) {
        box.replaceChildren(el('p', {}, 'You have not added a professional identity. You do not need one to use Sercle.'),
          el('p', { class: 'acct-actions' }, button('Add a professional identity', () => { box.replaceChildren(this.identityEditor(box, draw)); }, true)), this.identityRightsNote());
        return;
      }
      box.replaceChildren(this.identityPills(list),
        this.identityAudience(list), el('p', { class: 'hint' }, 'All identities are self-declared. Sercle has not verified them.'),
        el('p', { class: 'acct-actions' }, button('Manage identities', () => { box.replaceChildren(this.identityEditor(box, draw)); }, true)),
        this.identityRightsNote());
    };
    draw();
    return panel('Professional identity', [box], { hint: 'Optional and free, with or without a membership. You choose which identities are public.' });
  }

  identityEditor(box, done) {
    const current = () => this.identityList().map((x) => ({ type: x.type, visibility: x.visibility, primary: x.primary === true, verification: x.verification }));
    let draft = current();
    const audience = el('div', { class: 'ms-id-preview', 'aria-live': 'polite' });
    const err = el('p', { class: 'error-box', role: 'alert', hidden: '' });
    const rows = el('ol', { class: 'list ms-id-edit', 'aria-label': 'Your identities, in display order' });
    const addSel = el('select', { id: 'ms-id-add', 'aria-label': 'Identity to add' });
    const visOptions = (v) => [['hidden', 'Hidden (only you)'], ['public', 'Public']].map(([k, l]) => el('option', { value: k, ...(k === v ? { selected: '' } : {}) }, l));
    const hideAll = button('Hide all', () => { draft = draftHideAll(draft); draw(); });
    const draw = () => {
      const focused = rows.contains(document.activeElement) ? document.activeElement.getAttribute('aria-label') : null;
      rows.replaceChildren(...draft.map((x, i) => {
        const vis = el('select', { 'aria-label': 'Visibility of ' + identityLabel(x.type) }, ...visOptions(x.visibility));
        vis.addEventListener('change', () => { draft = draftSetVisibility(draft, x.type, vis.value); draw(); });
        const prim = el('input', { type: 'radio', name: 'ms-id-primary', 'aria-label': 'Make ' + identityLabel(x.type) + ' primary', ...(x.primary ? { checked: '' } : {}), ...(x.visibility === 'hidden' ? { disabled: '' } : {}) });
        prim.addEventListener('change', () => { draft = draftSetPrimary(draft, x.type); draw(); });
        const move = (d) => () => { const j = i + d; if (j < 0 || j >= draft.length) return; [draft[i], draft[j]] = [draft[j], draft[i]]; draw(); };
        const small = (label, fn, aria, dis) => { const b = el('button', { type: 'button', class: 'btn btn-ghost ms-btn-s', 'aria-label': aria, ...(dis ? { disabled: '' } : {}) }, label); b.addEventListener('click', fn); return b; };
        return el('li', {},
          el('span', {}, el('strong', {}, identityLabel(x.type)), el('small', { class: 'meta ms-block' }, VERIFICATION[x.verification?.state || 'none'])),
          el('span', { class: 'ms-id-ctl' }, el('label', { class: 'ms-id-prim' }, prim, ' Primary'), vis,
            small('↑', move(-1), 'Move ' + identityLabel(x.type) + ' up', i === 0), small('↓', move(1), 'Move ' + identityLabel(x.type) + ' down', i === draft.length - 1),
            small('Remove', () => { draft = draftRemove(draft, x.type); draw(); if (!addSel.disabled) addSel.focus(); }, 'Remove ' + identityLabel(x.type))));
      }));
      const left = IDENTITY_TYPES.filter((t) => !draft.some((x) => x.type === t.id));
      addSel.replaceChildren(el('option', { value: '' }, left.length ? 'Choose an identity…' : 'All identities added'), ...left.map((t) => el('option', { value: t.id }, t.label + ' — ' + t.group)));
      addSel.disabled = !left.length;
      audience.replaceChildren(el('h3', { class: 'ms-h3' }, 'After you save'), this.identityAudience(draft),
        el('p', { class: 'hint' }, draft.some((x) => x.primary) ? 'Primary: ' + identityLabel(draft.find((x) => x.primary).type) + '.' : draft.some((x) => x.visibility === 'public') ? 'No primary identity. Choose one if you like.' : 'Only a public identity can be primary.'));
      if (focused) { // rows are redrawn: keep keyboard focus on the same control (or its row when it became disabled)
        const all = [...rows.querySelectorAll('[aria-label]')], same = all.find((n) => n.getAttribute('aria-label') === focused);
        const target = same && same.disabled ? same.closest('li').querySelector('button:not([disabled])') : same;
        if (target) target.focus();
      }
    };
    const add = button('Add', () => {
      if (!addSel.value) return;
      draft = draftAdd(draft, addSel.value);   // starts hidden and not primary
      draw();
    });
    draw();
    const save = el('button', { type: 'button', class: 'btn btn-primary' }, 'Save identities');
    save.addEventListener('click', async () => {
      err.hidden = true; save.disabled = true;
      try {
        this.identities = await this.identity.save(draft, this.identities && this.identities.revision);
        say('Professional identity saved.'); done();
      } catch (e) {
        if (e.code === 'CONFLICT') { // never overwrite the other change: show the saved version and let the person redo theirs
          try { this.identities = await this.identity.get(); draft = current(); draw(); } catch { /* keep the draft */ }
        }
        err.textContent = message(e.code === 'CONFLICT' ? 'IDENTITY_CONFLICT' : e.code); err.hidden = false;
      } finally { save.disabled = false; }
    });
    return el('div', { class: 'ms-form ms-id-form' },
      el('p', {}, 'Add the identities that describe your work, as many as you need. A new identity stays hidden until you choose Public for it, and only a public one can be your primary. Nothing changes until you save.'),
      rows,
      el('div', { class: 'field ms-id-addrow' }, el('label', { for: 'ms-id-add' }, 'Add an identity'), el('div', { class: 'ms-id-ctl' }, addSel, add)),
      audience,
      this.identityRightsNote(), err,
      el('p', { class: 'acct-actions' }, save, hideAll, button('Cancel', () => done())));
  }

  // ---------- Creator Center (MY-ACCOUNT-006) ----------
  /** Another tab may have signed in someone else since this page was built: then the page starts again, for that person. */
  async samePerson() {
    if (!works.connected || works.synthetic) return true;
    if ((await this.client.getCurrentAccount()).account_id === this.account.account_id) return true;
    location.reload(); return false;
  }
  async creatorContext() {
    this.worksSeen = 'no answer';   // until the list is here: a page that shows an error is drawn again at the next look
    if (!await this.samePerson()) await new Promise(() => {});   // the page is being replaced
    const [w, sel] = await Promise.all([works.read(this.account.account_id), commerceLive ? commerce.read('seller') : Promise.resolve({ status: 'NOT_AVAILABLE' })]);
    const list = this.identityList();
    this.worksSeen = JSON.stringify(w);
    return { works: w, seller: sel, list, types: new Set(list.map((x) => x.type)), sellerStatus: sel.status === 'OK' ? sel.data.status : null, hasWorks: w.status === 'OK' && w.data.works.length > 0, identityAvailable: this.identity.available };
  }
  async refreshWorks() {
    if (this.slug !== 'creator' || !this.worksSeen) return;
    try { if (!await this.samePerson()) return; } catch (e) { if (e.code === 'SESSION_INVALID') signedOut(this.client, 'creator'); else if (this.slug === 'creator') await this.show('creator'); return; }   // no answer: say so, and do not leave an old list standing
    const seen = this.worksSeen, now = await works.read(this.account.account_id);
    if (this.slug === 'creator' && this.worksSeen === seen && JSON.stringify(now) !== seen) await this.show('creator');
  }
  statePill(state) {
    return el('span', { class: 'pill ' + (state === 'connected' ? 'ms-pill-ok' : 'ms-pill-na') }, STATE_LABELS[state]);
  }
  syntheticBanner(ctx) {
    return (works.synthetic || commerce.synthetic) ? [el('p', { class: 'ms-synthetic', role: 'note' }, 'Synthetic test data — local prototype only. These people, works and amounts are not real.')] : [];
  }

  async creator() {
    const ctx = await this.creatorContext();
    if (this.area) {
      const a = creatorArea(this.area);
      if (!a) return [panel('Page not found', [el('p', {}, 'This Creator Center page does not exist. '), this.link('creator', 'Go to Creator Center')], { wide: true })];
      return [...this.syntheticBanner(ctx), ...(await this.creatorAreaView(a, ctx))];
    }
    const out = [...this.syntheticBanner(ctx)];
    const list = ctx.list, p = primaryIdentity(list);
    const head = el('section', { class: 'panel wide ms-hello' },
      el('div', { class: 'ms-hello-id' }, el('span', { class: 'avatar ms-avatar-l', 'aria-hidden': 'true' }, initials(this.profile)),
        el('div', {}, el('h2', {}, this.displayName()),
          el('p', { class: 'hint' }, p ? identityLabel(p.type) + ' on Sercle' : list.length ? 'No primary identity chosen' : 'No professional identity'))),
      list.length ? this.identityPills(list) : '',
      !list.length ? el('p', {}, 'Creator Center is open to everyone with a Sercle Account. It is for people who make, publish or sell on Sercle. You do not need it, a professional identity or a membership to use Sercle.') : '',
      !ctx.identityAvailable ? el('p', {}, 'Professional identities are not available yet.')
        : !list.length ? el('p', { class: 'acct-actions' }, this.link('personal-information', 'Add a professional identity', { class: 'btn btn-primary' }))
          : el('p', { class: 'acct-actions' }, this.link('personal-information', 'Manage identities', { class: 'btn btn-ghost' })),
      list.length ? this.identityRightsNote() : '');
    out.push(head);
    // The creator start is for everyone without an identity, works or a seller account, whether or not identities are switched on (D4).
    if (creatorStart(ctx)) {
      out.push(panel('If you make something on Sercle', [el('ul', { class: 'list ms-start' },
        !ctx.identityAvailable ? '' : el('li', {}, el('span', {}, el('strong', {}, 'Say what you do'), el('small', { class: 'meta ms-block' }, 'Add one or more identities, such as Author or Musician. They are free, stay hidden until you make them public, and can be removed at any time.'))),
        el('li', {}, el('span', {}, el('strong', {}, 'Your works appear here'), el('small', { class: 'meta ms-block' }, 'You make and edit works on each Sercle platform. When a connected platform reports yours, they are listed here. There is nothing to upload.'))),
        el('li', {}, el('span', {}, el('strong', {}, 'Selling is separate'), el('small', { class: 'meta ms-block' }, commerceLive ? 'Selling needs a seller account, approved in Sercle Commerce. An identity does not give you one.' : 'Selling is not available yet. It will need a seller account, approved in Sercle Commerce. An identity will not give you one.'))))], { wide: true }));
    }
    const mine = CREATOR_AREAS.filter((a) => suggested(a, ctx)), other = CREATOR_AREAS.filter((a) => !suggested(a, ctx));
    const card = (a) => el('li', {}, this.link('creator', [el('span', { class: 't' }, el('strong', {}, a.title), el('small', {}, a.summary), this.statePill(areaState(a, ctx)))], { class: 'tile ms-card' }, a.id));
    if (mine.length) out.push(el('section', { class: 'panel wide' }, el('div', { class: 'panel-head' }, el('div', {}, el('h2', {}, 'Your creator areas'), el('p', { class: 'hint' }, 'Suggested from your identities and your Sercle Commerce seller account. Data comes from each platform and from Sercle Commerce.'))), el('ul', { class: 'ms-cards' }, ...mine.map(card))));
    out.push(el('section', { class: 'panel wide' }, el('details', { class: 'ms-more' }, el('summary', {}, mine.length ? 'Other areas' : 'All Creator Center areas'), el('ul', { class: 'ms-cards' }, ...other.map(card)))));
    out.push(this.platformPanel(ctx));
    out.push(panel('Bought, not made', [el('p', {}, 'Works you bought or are licensed to use are in ', this.link('library', 'My Library'), '. Creator Center only lists works you made, uploaded or hold rights to.'),
      el('p', {}, commerceLive ? 'Selling, earnings and payouts are handled by Sercle Commerce in ' : 'Selling, earnings and payouts are not available yet. They will be handled by Sercle Commerce in ', this.link('seller', 'Seller Center'), '.')]));
    return out;
  }

  platformPanel(ctx) {
    const w = ctx.works;
    if (w && w.status === 'ERROR') return panel('Platforms', [el('p', {}, 'Your works are unavailable right now. Please try again later. Nothing has changed on the platforms.')], { hint: 'Each platform stays the authority for its own works.' });
    if (!w || w.status !== 'OK') return panel('Platforms', [el('p', {}, 'Not connected. No Sercle platform reports works to My Sercle yet, so no works are shown.')], { hint: 'Each platform stays the authority for its own works.' });
    return panel('Platforms', [list(w.data.platforms.map((x) => [el('strong', {}, labelOf(PLATFORMS, x.platformId, x.platformId)), el('span', { class: 'pill ' + (x.state === 'connected' ? 'ms-pill-ok' : 'ms-pill-na') }, labelOf(PLATFORM_STATES, x.state, 'Not connected') + (x.partial ? ' · some works not shown' : ''))]))],
      { hint: 'Each platform stays the authority for its own works. Creator Center only shows what a connected platform reports.' });
  }

  /** Says when the list may be missing something: a platform that did not answer, or one that could not send everything. */
  worksGaps(w) {
    const names = (f) => w.data.platforms.filter(f).map((x) => labelOf(PLATFORMS, x.platformId, x.platformId)).join(', ');
    const down = names((x) => x.state === 'unavailable'), part = names((x) => x.state === 'connected' && x.partial);
    return [down ? el('p', { class: 'hint', role: 'note' }, 'Unavailable right now: ' + down + '. Works there are not shown until it answers again.') : '',
      part ? el('p', { class: 'hint', role: 'note' }, 'Not every work from ' + part + ' is shown here. See them all on the platform.') : ''].filter(Boolean);
  }

  worksTable(rows) {
    const pf = (w) => labelOf(PLATFORMS, w.platformId, w.platformId);
    return table(['Work', 'Type', 'Platform', 'Made by you', 'Your rights', 'Contributors', 'Status', 'Manage'], rows.map((w) => [
      el('span', {}, el('strong', {}, w.title), w.restricted ? el('small', { class: 'meta ms-block' }, 'Hidden on ' + pf(w) + ' by its moderators. See ' + pf(w) + ' for the reason.') : w.visibility === 'private' ? el('small', { class: 'meta ms-block' }, 'Private on ' + pf(w)) : '',
        w.visibility === 'public' && !w.publicDisplay ? el('small', { class: 'meta ms-block' }, 'Not shown on your public profile') : ''),
      labelOf(WORK_TYPES, w.workType, 'Work'), pf(w), madeLabel(w), labelOf(RELATIONSHIPS, w.relationship, 'Not recorded'),
      w.contributors.map((a) => a.displayName + (a.role ? ' (' + a.role + ')' : '')).join(', ') || '—', labelOf(WORK_STATUS, w.status, '—'),
      w.manageUrl ? el('a', { href: w.manageUrl, rel: 'noopener' }, 'On ' + pf(w)) : '—']));
  }

  async creatorAreaView(a, ctx) {
    const state = areaState(a, ctx);
    const head = (extra) => panel(a.title, [el('p', {}, a.summary), el('p', {}, this.statePill(state)), ...(extra || [])], { wide: true });
    if (a.source === 'identity') {
      const list = ctx.list;
      if (!ctx.identityAvailable) return [notAvailable(a.title, a.summary, 'Not available yet. Sercle Account does not offer professional identities yet.', { wide: true })];
      const pub = publicIdentities(list);
      return [panel('How others see you', [el('p', { class: 'ms-pub-name' }, el('strong', {}, this.displayName()), this.profile ? el('span', { class: 'meta' }, ' @' + this.profile.handle) : ''),
        pub.length ? this.identityPills(list, { publicOnly: true }) : el('p', { class: 'hint' }, 'No public identity. Others would see only your name and handle.'),
        el('p', { class: 'hint' }, 'This is a preview. Public Sercle profiles are not open' + (this.sharing ? '. A platform sees your public identities only if you allowed it in Privacy & Data.' : ', so nobody else sees this today.') + ' Hidden identities are never included.')], { wide: true }),
      panel('Your identities', [list.length ? facts(list.map((x) => [identityLabel(x.type), [VISIBILITY[x.visibility], x.primary ? 'primary' : '', VERIFICATION[x.verification?.state || 'none']].filter(Boolean).join(' · ')])) : el('p', {}, 'None.'),
        el('p', { class: 'acct-actions' }, this.link('personal-information', 'Manage identities', { class: 'btn btn-primary' })), this.identityRightsNote()]),
      panel('Verification', [el('p', {}, 'Verified identities are not available yet. When they are, Sercle Account will verify an identity; you cannot mark yourself verified.')])];
    }
    if (a.source === 'none') {
      return [panel(a.title, [el('div', { class: 'empty ms-na' }, this.statePill('not-connected'), el('p', {}, a.summary),
        el('p', { class: 'hint' }, 'Not connected. No Sercle platform reports this yet, so nothing is shown. Sercle never estimates followers, readers, views or plays.'))], { wide: true })];
    }
    if (a.source === 'link') {
      return [head([facts([['Seller account (Sercle Commerce)', sellerLabel(ctx.sellerStatus)]]),
        state === 'needs-seller' ? el('p', {}, 'Choosing the Seller identity does not create a seller account. A seller account is opened and approved in Sercle Commerce.') : '',
        el('p', { class: 'acct-actions' }, this.link('seller', 'Open Seller Center', { class: 'btn btn-primary' }))])];
    }
    if (a.source === 'sales' || a.id === 'consents') return commerceLive ? (a.id === 'consents' ? this.licences.consents() : this.licences.selling()) : [notAvailable(a.title, a.summary, 'Not available yet. This shows your information from Sercle Commerce when it opens.', { wide: true })];
    if (a.source === 'income') {
      if (state === 'not-available') return [notAvailable(a.title, a.summary, 'Not available yet. This shows your information from Sercle Commerce when it opens.', { wide: true })];
      return a.id === 'royalties' ? this.earnings.shared() : a.id === 'payouts' ? this.earnings.earnings() : this.earnings.income();
    }
    // works-backed areas
    const w = ctx.works;
    if (w && w.status === 'ERROR') return [panel(a.title, [el('div', { class: 'empty ms-na' }, this.statePill('unavailable'), el('p', {}, a.summary), el('p', { class: 'hint' }, 'Your works are unavailable right now. Please try again later.'))], { wide: true }), this.platformPanel(ctx)];
    if (!w || w.status !== 'OK') return [panel(a.title, [el('div', { class: 'empty ms-na' }, this.statePill('not-connected'), el('p', {}, a.summary), el('p', { class: 'hint' }, 'Not connected. No Sercle platform reports works to My Sercle yet, so no works are shown.'))], { wide: true }), this.platformPanel(ctx)];
    const rows = a.filter ? w.data.works.filter(a.filter) : w.data.works;
    const out = [], gaps = this.worksGaps(w);
    if (a.id === 'rights') {
      const by = new Map();
      for (const x of w.data.works) by.set(x.relationship, [...(by.get(x.relationship) || []), x]);
      out.push(panel('Your rights in your works', by.size ? [...by].map(([rel, ws]) => el('div', {}, el('h3', { class: 'ms-h3' }, labelOf(RELATIONSHIPS, rel) + ' — ' + ws.length), this.worksTable(ws)))
        : [el('p', { class: 'empty' }, 'No works reported by connected platforms.')], { wide: true, hint: 'As each platform records it. “Not recorded” means the platform keeps no record of who holds the rights. Your identity never changes a rights relationship.' }));
      if (gaps.length) out.push(panel('Not shown', gaps));
      out.push(panel('Licences you offer', commerceLive ? [el('p', {}, this.link('creator', 'Works on sale', {}, 'licences'), ' has the licence of everything you sell. ', this.link('creator', 'Voice and likeness', {}, 'consents'), ' has the consents.')] : [this.statePill('not-connected'), el('p', { class: 'hint' }, 'Not connected. Licences are sold through Sercle Commerce, which is not open yet.')]));
      out.push(panel('Licences you hold', [el('p', {}, 'Licences you bought are in ', this.link('library', 'My Library'), '.')]));
    } else {
      out.push(panel(a.title, [rows.length ? this.worksTable(rows) : el('p', { class: 'empty' }, 'No works of this kind reported by connected platforms.'), ...gaps],
        { wide: true, hint: a.id === 'works' ? 'Works you made, uploaded or hold rights to, as each platform records them. Making a work and holding its rights are shown separately; “Not recorded” means the platform keeps no such record. Works you delete on a platform leave this list. Bought works are in My Library; buying never gives rights.' : a.summary }));
    }
    out.push(this.platformPanel(ctx));
    return out;
  }

  // ---------- Commerce-backed sections ----------
  async commerceArea(area) {
    const r = await commerce.read(area);
    return r;
  }
  commerceShell(slug, r, renderOk, emptyText) {
    const s = section(slug);
    if (r.status === 'NOT_AVAILABLE') return [notAvailable(s.title, s.summary, 'Not available yet. This will show your information from Sercle Commerce when it opens. Nothing is charged today.', { wide: true })];
    // ORDER 060: Commerce unreachable, or this person not allowed (yet): the same calm "Not available yet", never an error.
    if (r.status !== 'OK') return [notAvailable(s.title, s.summary, 'Not available yet. Nothing is charged today.', { wide: true })];
    const banner = commerce.synthetic ? [el('p', { class: 'ms-synthetic', role: 'note' }, 'Synthetic test data — local layout check only. Not real.')] : [];
    const body = renderOk(r.data || {});
    return [...banner, ...(body.length ? body : [panel(s.title, [el('p', { class: 'empty' }, emptyText)], { wide: true })])];
  }

  async membership() {
    const [r, p, e] = await Promise.all([this.commerceArea('membership'), this.commerceArea('plans'), this.commerceArea('entitlements')]);
    const out = this.membershipList(r);
    // the rights the membership gives now, exactly as Commerce lists them (this page grants nothing)
    const now = Date.now(), live = (x) => (!x.startsAt || Date.parse(x.startsAt) <= now) && (!x.endsAt || Date.parse(x.endsAt) > now);
    const given = r.status === 'OK' && e.status === 'OK' ? ((e.data && e.data.rights) || []).filter((x) => x.source === 'membership' && live(x)) : [];
    if (given.length) out.push(this.rightsPanel('Active membership rights', given, 'What your membership gives you now. From Sercle Commerce; this page cannot grant rights.'));
    if (r.status !== 'OK' || p.status !== 'OK' || !p.data) return out;
    return [...out, ...(p.data.current ? this.planPanels(p.data) : this.buyMembership(p.data.firstPurchase))];
  }
  rightsPanel(title, rights, hint) {
    return panel(title, [list(rights.map((x) => [
      el('span', {}, el('strong', {}, x.product), el('small', { class: 'meta ms-block' }, [placeName(x.platform), labelOf(RIGHT_SCOPES, x.scope, 'Use'), 'from ' + labelOf(RIGHT_SOURCES, x.source, 'Sercle')].filter(Boolean).join(' · ')),
        (x.restrictions || []).length ? el('small', { class: 'meta ms-block' }, 'Limits: ' + x.restrictions.map((q) => q.note || q.type).join('; ')) : ''),
      el('span', { class: 'meta' }, (x.startsAt ? 'from ' + day(x.startsAt) : '') + (x.endsAt ? ' · until ' + day(x.endsAt) : ' · no end date'))]))], { wide: true, hint });
  }
  // Every price, date and credit comes from Commerce; the person confirms exactly what is shown, and Commerce refuses anything else.
  planPanels(d) {
    const per = (x) => formatMoney(x.price) + (x.interval === 'year' ? ' per year' : ' per month'), term = (x) => x.name + (x.interval === 'year' ? ', yearly' : ', monthly');
    const ask = async (wanted) => {
      const r = await commerce.changePlan(wanted);
      if (r.status !== 'OK') { await this.show('membership'); say(PLAN_MESSAGES[r.code] || 'Your plan was not changed. Please try again later.'); return; }
      const url = wanted && r.data.open && payPage(r.data.open.payUrl);
      if (url) { await this.openPay(url); return; }
      await this.show('membership'); say(wanted ? 'Your plan change is saved.' : 'The plan change was withdrawn. Your plan stays as it is.');
    };
    if (d.open) {
      const o = d.open, url = payPage(o.payUrl), later = o.status === 'scheduled';
      return [panel('Plan change', [facts([['New plan', term(o)], ['Price', per(o)], later ? ['Starts', day(o.effectiveAt)] : ['To pay now', formatMoney(o.due)], ['Status', later ? 'Scheduled' : 'Waiting for payment']]),
        el('p', { class: 'hint' }, later ? 'You keep ' + d.current.name + ' until then.' : 'Your plan changes when the payment is confirmed. If you have just paid, this can take a few minutes. If you do not pay, nothing changes.'),
        el('p', { class: 'acct-actions ms-plan-actions' }, !later && url ? el('a', { href: url, class: 'btn btn-primary' }, 'Continue to payment') : '', button('Withdraw change', () => ask(null)))], { wide: true })];
    }
    if (!d.plans.length) { const why = PLAN_MESSAGES[String(d.reason || '').toUpperCase()]; return why ? [panel('Change plan', [el('p', { class: 'hint' }, why)], { wide: true })] : []; }
    const rows = d.plans.map((q) => {
      const choose = button('Choose', async () => {
        const body = q.effective === 'now'
          ? 'You pay ' + formatMoney(q.due) + ' now: ' + formatMoney(q.price) + ' less ' + formatMoney(q.credit) + ' for the unused part of your current period. A new period starts when the payment is confirmed, then it is ' + per(q) + '. Your remaining ' + num(q.creditsReplaced) + ' monthly credits are replaced by ' + num(q.monthlyCredits) + '.'
          : 'You keep ' + d.current.name + ' until ' + day(q.effectiveAt) + '. After that it is ' + term(q) + ', ' + per(q) + '. You pay nothing today, and the current period is not refunded.';
        if (await confirmDialog({ title: 'Change to ' + term(q) + '?', body, confirm: q.effective === 'now' ? 'Continue to payment' : 'Schedule change' })) await ask(q);
      });
      choose.setAttribute('aria-label', 'Choose ' + term(q));
      return [el('span', { class: 'ms-plan' }, el('strong', {}, term(q)), el('small', { class: 'meta ms-block' }, per(q) + ' · ' + num(q.monthlyCredits) + ' credits each month'),
        el('small', { class: 'meta ms-block' }, q.effective === 'now' ? 'Starts now · you pay ' + formatMoney(q.due) + ' today' : 'Starts ' + day(q.effectiveAt) + ' · nothing to pay today')), choose];
    });
    return [panel('Change plan', [list(rows)], { wide: true, hint: 'Your plan is ' + term(d.current) + ', ' + per(d.current) + '. The current period ends ' + day(d.current.periodEndsAt) + '.' })];
  }
  membershipList(r) {
    return this.commerceShell('membership', r, (d) => (d.memberships || []).length ? [panel('Your memberships', [list(d.memberships.map((m) => [
      el('span', {}, el('strong', {}, m.name), el('small', { class: 'meta' }, ' ' + (m.platform || 'All Sercle platforms'))),
      el('span', { class: 'meta' }, statusLabel(m.status) + (m.renewsAt ? ' · renews ' + day(m.renewsAt) : m.endsAt ? ' · ends ' + day(m.endsAt) : ''))]))], { wide: true })] : [], 'You have no memberships.');
  }

  async access() {
    const r = await this.commerceArea('entitlements');
    const pub = el('ul', { class: 'list' });
    for (const w of window.SERCLE_WORLDS || []) {
      const st = (window.SERCLE_STATUS || {})[w.status] || { label: w.status };
      pub.append(el('li', {}, el('span', {}, el('strong', {}, w.name), w.notice ? el('small', { class: 'meta ms-block' }, w.notice) : ''),
        el('span', { class: 'meta' }, (w.statusLabel || st.label) + (w.publicUrl ? ' · ' : ''), w.publicUrl ? el('a', { href: w.publicUrl }, 'Open') : '')));
    }
    const publicPanel = panel('Platform availability', [pub], { hint: 'Public availability of each platform — not a personal right.' });
    // ORDER 060: purchase rights first (what the person bought), then everything else they may use
    const rights = this.commerceShell('products-access', r, (d) => {
      const all = d.rights || [], bought = all.filter((x) => x.source === 'purchase'), other = all.filter((x) => x.source !== 'purchase');
      return [bought.length ? this.rightsPanel('Purchase rights', bought, 'What you bought and may use. From Sercle Commerce (authoritative); this page cannot grant rights.') : '',
        other.length ? this.rightsPanel(bought.length ? 'Other rights' : 'Your rights', other, 'From your membership, Sercle or a promotion. From Sercle Commerce (authoritative).') : ''].filter(Boolean);
    }, 'You have no product rights yet.');
    return [...rights, publicPanel];
  }

  async usage() {
    const [r, h, p] = await Promise.all([this.commerceArea('usage'), this.commerceArea('credits'), this.commerceArea('plans')]);
    const history = r.status === 'OK' && h.status === 'OK' ? [this.creditHistory(h)] : [];
    return [...this.usageAreas(r), ...(r.status === 'OK' ? this.creditPacks(p) : []), ...history];
  }
  // MASTER-029 item 2: buying AI Credits. Commerce lists the packs (GET /v1/me/plans -> packs) only to whom it may sell them, and only while
  // checkout is open; otherwise nothing is shown. The purchase is the one Commerce checkout (POST /v1/me/checkout {items:[{packId}]}) and its
  // payment page, the same as works and membership; every number shown comes from Commerce and the page sends only the pack's id.
  creditPacks(p) {
    const packs = p && p.status === 'OK' && p.data && Array.isArray(p.data.packs) ? p.data.packs.filter((x) => x && typeof x.packId === 'string' && Number.isFinite(x.credits) && x.price) : [];
    if (!packs.length) return [];
    let busy = false;
    const buy = async (x) => {
      if (busy) return;
      if (!(await confirmDialog({ title: 'Buy ' + num(x.credits) + ' AI Credits?', body: 'You pay ' + formatMoney(x.price) + ' on the next page. The credits are added when the payment is confirmed. If you do not pay, nothing is charged.', confirm: 'Continue to payment' }))) return;
      busy = true;
      try {
        // The key stays until Commerce has answered with an order: trying again after a lost answer opens that same order, never a second one.
        const keys = this.buyKeys ??= new Map();
        const again = keys.has(x.packId);
        if (!again) keys.set(x.packId, 'credits-' + crypto.randomUUID());
        const r = await commerce.post('/checkout', { items: [{ packId: x.packId }], idempotencyKey: keys.get(x.packId) });
        if (r.status === 'OK') keys.delete(x.packId);
        const url = r.status === 'OK' && r.data && payPage(r.data.payUrl);
        if (url) { await this.openPay(url); return; }
        say(again && r.status === 'OK' ? 'Your earlier purchase is already paid or closed. Its state is in Purchases. To buy more, choose Buy again.'
          : r.status === 'NOT_AVAILABLE' ? 'Buying AI Credits is not available right now. Nothing was charged.'
          : r.code === 'PAYMENT_IN_PROGRESS' ? 'A payment is already in progress. Finish or cancel it first. Nothing more was charged.'
          : 'This did not work. Nothing was charged. Please try again later.');
      } finally { busy = false; }
    };
    const rows = packs.map((x) => {
      const b = button('Buy', () => buy(x)); b.setAttribute('aria-label', 'Buy ' + num(x.credits) + ' AI Credits for ' + formatMoney(x.price));
      return [el('span', {}, el('strong', {}, num(x.credits) + ' AI Credits'), el('small', { class: 'meta ms-block' }, formatMoney(x.price) + ' · one-time, no renewal')), b];
    });
    return [panel('Buy AI Credits', [list(rows)], { wide: true, hint: 'Pay by card, PayPal, Google Pay or Apple Pay on the next page. Card details are typed into the payment processor’s own form.' })];
  }
  // ORDER 060: AI Credits entry by entry, newest first, exactly as Commerce lists them (GET /v1/me/credits, paged).
  creditHistory(first) {
    const KIND = { added: 'Added', used: 'Used', removed: 'Removed', expired: 'Expired' }, JOB = { 'in-progress': 'in progress', done: 'done', returned: 'given back' };
    const signed = (n) => (Number.isFinite(n) ? (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toLocaleString() : '—');
    const rows = (d) => (d.entries || []).map((e) => [day(e.at), el('span', {}, e.description || labelOf(KIND, e.kind, 'Change'),
      el('small', { class: 'meta ms-block' }, [labelOf(KIND, e.kind, ''), placeName(e.platform), e.status ? labelOf(JOB, e.status, '') : ''].filter(Boolean).join(' · ')),
      // the order these credits were bought with: for a refund it is the original purchase
      ORDER_ID.test(e.orderId || '') ? el('small', { class: 'ms-block' }, this.link('purchases', e.kind === 'removed' ? 'View original order' : 'View order', {}, e.orderId)) : ''), signed(e.credits)]);
    const d0 = first.data || {}, body = el('div'), more = el('p', { class: 'acct-actions' });
    const all = rows(d0);
    const draw = () => body.replaceChildren(all.length ? table(['Date', 'What', 'Credits'], all) : el('p', { class: 'empty' }, 'No credit changes yet.'));
    const next = (cursor) => more.replaceChildren(cursor ? button('Show more', async () => {
      const n = await commerce.read('credits', { cursor });
      if (n.status !== 'OK') { say('More history is not available right now.'); return; }
      all.push(...rows(n.data || {})); draw(); next(n.nextCursor);
    }) : '');
    draw(); next(first.nextCursor);
    return panel('Credits history', [Number.isFinite(d0.held) && d0.held > 0 ? el('p', { class: 'hint' }, num(d0.held) + ' credits are held for work in progress.') : '', body, more],
      { wide: true, hint: 'What came in, what each AI job used, and what was given back or expired.' });
  }
  usageAreas(r) {
    const left = (d) => (d.credits && Number.isFinite(d.credits.balance) && (d.credits.balance > 0 || (d.meters || []).length) ? [panel('Your credits', [facts([['Left to use', num(d.credits.balance) + (d.credits.balance === 1 ? ' credit' : ' credits')], d.credits.expiresAt && ['Next ones end', day(d.credits.expiresAt)]])], { wide: true, hint: 'For AI work on every Sercle platform. Credits from your membership and credits you bought are added together.' })] : []);
    return this.commerceShell('usage-credits', r, (d) => (d.meters || []).length || left(d).length ? [...left(d), !(d.meters || []).length ? panel('This period', [el('p', { class: 'hint' }, 'Nothing used yet.')], { wide: true }) : panel('This period', [list(d.meters.map((m) => [
      el('span', {}, el('strong', {}, m.name), el('small', { class: 'meta ms-block' }, day(m.period && m.period.start) + ' – ' + day(m.period && m.period.end))),
      el('span', { class: 'ms-meter' }, el('meter', { min: '0', max: String(m.included || 1), value: String(Math.min(m.used || 0, m.included || 1)), 'aria-label': m.name }),
        el('span', { class: 'meta' }, num(m.used) + ' / ' + num(m.included) + ' ' + (m.unit || '')))]))], { wide: true })] : [], 'No usage yet.');
  }

  async purchases() {
    if (commerceLive && this.area) return this.area.startsWith('ord_') ? this.refunds.page(this.area) : this.fulfillment.purchase(this.area);
    const r = await this.commerceArea('purchases');
    const row = (o) => [day(o.at), el('span', {}, o.title, el('small', { class: 'meta ms-block' }, labelOf(ITEM_KINDS, o.kind, 'Item')), commerceLive && isDigitalKind(o.kind) && /^ord_/.test(o.id || '') ? el('small', { class: 'ms-block' }, this.link('purchases', 'Details and refund', {}, o.id)) : '', continuePayment(o, payPage)),
      placeName(o.platform) || '—', formatMoney(o.total), orderState(o)];   // a refund's state is on the order's own page (GET /v1/me/orders/ORDER/refund-request)
    const history = this.commerceShell('purchases', r, (d) => {
      if (!(d.orders || []).length) return [];
      const all = d.orders.map(row), body = el('div'), more = el('p', { class: 'acct-actions' });
      const draw = () => body.replaceChildren(table(['Date', 'Item', 'Platform', 'Total', 'Status'], all));
      const next = (cursor) => more.replaceChildren(cursor ? button('Show more', async () => {   // ORDER 060: the whole personal order list, page by page
        const n = await commerce.read('purchases', { cursor });
        if (n.status !== 'OK') { say('More orders are not available right now.'); return; }
        all.push(...((n.data && n.data.orders) || []).map(row)); draw(); next(n.nextCursor);
      }) : '');
      draw(); next(r.nextCursor);
      return [panel('Purchase history', [body, more], { wide: true, hint: 'All orders, newest first.' })];
    }, 'You have no purchases.');
    return commerceLive && r.status === 'OK' ? this.fulfillment.purchases(history.filter((n) => !n.classList.contains('ms-synthetic'))) : history;
  }

  async billing() {
    // one payment to make or to look at (SERCLE-PAYMENT-MASTER-001), or the section itself with the membership's own billing on top
    if (commerceLive && this.area) return this.checkout.page(this.area);
    const own = commerceLive ? await this.checkout.billing(() => this.show('billing')) : [];
    const r = await this.commerceArea('billing');
    const rest = this.commerceShell('billing', r, (d) => {
      const out = [];
      if ((d.payments || []).length) out.push(panel('Payment history', [table(['Date', 'Description', 'Amount', 'Status'], d.payments.map((p) => [day(p.at), p.description, formatMoney(p.amount), statusLabel(p.status)]))], { wide: true }));
      if ((d.methods || []).length) out.push(panel('Payment methods', [list(d.methods.map((m) => [el('span', {}, el('strong', {}, (m.brand || 'Card') + ' ending ' + String(m.last4 || '').replace(/\D/g, '').slice(-4))), el('span', { class: 'meta' }, 'expires ' + String(m.expMonth).padStart(2, '0') + '/' + m.expYear)])),
        el('p', { class: 'hint' }, 'Sercle never shows or stores full card numbers. Changing payment methods is not available yet.')]));
      return out;
    }, 'No payments yet.');
    return [...own, ...rest];
  }

  async library() {
    if (commerceLive) return this.area ? this.licences.page(this.area) : this.licences.library();
    const r = await this.commerceArea('library');
    return this.commerceShell('library', r, (d) => {
      const items = d.items || [];
      if (!items.length) return [];
      const kinds = [...new Set(items.map((i) => i.kind))];
      const listEl = el('ul', { class: 'list' });
      const draw = (k) => listEl.replaceChildren(...items.filter((i) => !k || i.kind === k).map((i) => el('li', {},
        el('span', {}, el('strong', {}, i.title), el('small', { class: 'meta ms-block' }, [ITEM_KINDS[i.kind] || 'Item', i.creator, placeName(i.platform)].filter(Boolean).join(' · '))),
        el('span', { class: 'meta' }, (RIGHT_SCOPES[i.scope] || 'Use') + (i.expiresAt ? ' · until ' + day(i.expiresAt) : '')))));
      const chips = el('div', { class: 'ms-chips', role: 'group', 'aria-label': 'Filter by kind' });
      const chip = (k, label) => { const b = el('button', { type: 'button', class: 'pill', 'aria-pressed': k ? 'false' : 'true' }, label); b.addEventListener('click', () => { chips.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); draw(k); }); return b; };
      chips.append(chip('', 'All'), ...kinds.map((k) => chip(k, ITEM_KINDS[k] || 'Item')));
      draw('');
      return [panel('Your library', [chips, listEl], { wide: true, hint: 'Things you own or are licensed to use, on every platform.' })];
    }, 'Your library is empty.');
  }

  async seller() {
    if (commerceLive && this.area) return this.area === 'fulfillment' ? this.fulfillment.studio() : this.area === 'earnings' ? this.earnings.earnings() : this.area === 'fees' ? this.earnings.fees() : this.fulfillment.studioJob(this.area);
    const r = await this.commerceArea('seller');
    return this.commerceShell('seller', r, (d) => d.status ? [d.status === 'active' ? panel('Fulfillment Studio', [el('p', {}, 'Orders to make, pack and send: queue, schedule, materials, parcels and capacity.'), el('p', { class: 'acct-actions' }, this.link('seller', 'Open Fulfillment Studio', { class: 'btn btn-primary' }, 'fulfillment'))], { wide: true }) : '', this.quotes.count === null ? '' : panel('Requests and quotes', [el('p', {}, 'Buyers ask for something of their own; you answer with a quote.'), el('p', { class: 'acct-actions' }, this.link('quotes', 'Open requests', { class: 'btn btn-ghost' }))], { wide: true }), panel('Seller account', [facts([['Status', sellerLabel(d.status)], ['Listings', num(d.listings)],
      ['Pending earnings', formatMoney(d.balances && d.balances.pending)], ['Available earnings', formatMoney(d.balances && d.balances.available)]]),
    el('p', { class: 'acct-actions' }, this.link('seller', 'Earnings and settlements', { class: 'btn btn-primary' }, 'earnings'), this.link('seller', 'Fees before a sale', { class: 'btn btn-ghost' }, 'fees')),
    el('p', { class: 'hint' }, 'Payouts are not available yet.')], { wide: true })] : [], 'You are not a seller yet.');
  }
}

// ---------- small helpers ----------
function field(id, label, control, help) {
  return el('div', { class: 'field' }, el('label', { for: id }, label), help ? el('span', { class: 'help', id: id + '-h' }, help) : '', control);
}
const PLAN_MESSAGES = { QUOTE_CHANGED: 'The price changed while you were looking. Please check the new figures.', CHANGE_ALREADY_OPEN: 'A plan change is already open.', NO_OPEN_CHANGE: 'There is no open plan change.', TOO_MANY_CHANGES: 'You have asked for many plan changes today. Please try again tomorrow. Your plan has not changed.',
  MEMBERSHIP_IS_ENDING: 'This membership is ending, so its plan cannot be changed.', MEMBERSHIP_NOT_ACTIVE: 'This membership is not active, so its plan cannot be changed.', TRY_AGAIN: 'Your plan has just changed. Please reload the page in a moment to see the other plans.',
  CHANGES_CLOSED: 'Plan changes are not open right now.', SESSION_INVALID: 'Your session has ended. Please reload the page and sign in again.' };
// the payment provider's page, as Commerce names it: https only (a local layout check may use its own http page)
function payPage(v) { try { const u = new URL(v); return u.protocol === 'https:' || (commerce.synthetic && u.origin === location.origin) ? u.href : null; } catch { return null; } }
function list(rows) { return el('ul', { class: 'list' }, ...rows.map((r) => el('li', {}, ...r))); }
function table(head, rows) {
  return el('div', { class: 'ms-table-wrap' }, el('table', { class: 'ms-table' }, el('thead', {}, el('tr', {}, ...head.map((h) => el('th', { scope: 'col' }, h)))),
    el('tbody', {}, ...rows.map((r) => el('tr', {}, ...r.map((c, i) => el('td', { 'data-label': head[i] }, c)))))));
}
const day = (v) => (v ? String(v).slice(0, 10) : '—');
// Commerce sends platform ids; people read names
const placeName = (p) => (p === 'sercle' ? 'Sercle' : labelOf(PLATFORMS, p, p));
const num = (n) => (Number.isFinite(n) ? n.toLocaleString() : '—');
const statusLabel = (s) => ({ active: 'Active', canceled: 'Cancelled', cancelled: 'Cancelled', expired: 'Expired', paid: 'Paid', refunded: 'Refunded', pending: 'Pending', failed: 'Failed', completed: 'Completed', trial: 'Trial' }[s] || (s ? String(s) : '—'));
// a refund request's state as Commerce names it (GAP-045); the order page shows the full story
const sellerLabel = (s) => ({ active: 'Active', pending: 'Applied — waiting for approval', suspended: 'Suspended', none: 'No seller account' }[s] || 'Not available');
const avatarLabel = (a) => ({ default: 'Default', circle: 'Circle', leaf: 'Leaf', star: 'Star' }[a] || 'Default');
