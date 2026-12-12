// <sercle-user-menu> — the standard Sercle user menu (SERCLE-MY-ACCOUNT-002 §3). One implementation for every platform.
// The platform gives it its own Sercle Account browser client (access package 1.1.0) and its name; the menu reads the session
// and profile, and links to My Sercle (https://sercle.com/account/<section>?return_to=<this page>). It holds no account logic of its own.
//
//   import './my-sercle/user-menu.mjs';
//   const menu = document.querySelector('sercle-user-menu');
//   menu.platform = 'Loop';                    // label: "Sign out of Loop" (or set signout-label)
//   menu.client = createBrowserClient({ baseUrl: 'https://accounts.sercle.com', clientId: 'loop-web' });
//   menu.addEventListener('sercle-signout', (e) => { e.preventDefault(); /* the platform's own sign-out */ });
//   menu.addEventListener('sercle-signin', (e) => { /* optional: e.preventDefault() and start the platform's own sign-in */ });
//
// Look: style it with CSS custom properties on the element (--sercle-menu-bg, --sercle-menu-text, --sercle-menu-muted,
// --sercle-menu-line, --sercle-menu-accent, --sercle-menu-radius, --sercle-menu-font). Wording and links stay standard.
import { sectionUrl } from './sections.mjs';

const ITEMS = [
  ['overview', 'My Sercle'], ['membership', 'Membership'], ['purchases', 'Purchases'], ['usage-credits', 'Usage & Credits'],
  ['personal-information', 'Account settings'], ['security', 'Security'], ['help', 'Help & Support']
];
const CSS = `
:host{position:relative;display:inline-block;font:var(--sercle-menu-font,500 14px/1.4 system-ui,sans-serif);color:var(--sercle-menu-text,#171715)}
button{font:inherit;color:inherit;cursor:pointer}
.trigger{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 10px 0 4px;border:1px solid var(--sercle-menu-line,#d9d5cc);border-radius:999px;background:var(--sercle-menu-bg,#fffefa)}
.trigger:focus-visible,a:focus-visible,.panel button:focus-visible{outline:2px solid var(--sercle-menu-accent,#2f56e0);outline-offset:2px}
.av{display:inline-grid;place-items:center;width:34px;height:34px;border-radius:50%;background:var(--sercle-menu-line,#d9d5cc);font-weight:700;font-size:12.5px}
.panel{position:absolute;right:0;top:calc(100% + 6px);z-index:1000;min-width:264px;max-width:min(320px,calc(100vw - 24px));padding:8px;border:1px solid var(--sercle-menu-line,#d9d5cc);border-radius:var(--sercle-menu-radius,12px);background:var(--sercle-menu-bg,#fffefa);box-shadow:0 12px 40px rgba(0,0,0,.18)}
.panel[hidden]{display:none}
.id{padding:8px 10px 10px;border-bottom:1px solid var(--sercle-menu-line,#d9d5cc);margin-bottom:6px}
.id strong{display:block;overflow-wrap:anywhere}.id small,.mem{color:var(--sercle-menu-muted,#5f5c57);font-size:12.5px}
.mem{display:block;margin-top:4px}
ul{list-style:none;margin:0;padding:0}
a,.panel button{display:flex;align-items:center;width:100%;min-height:40px;padding:0 10px;border:0;border-radius:8px;background:none;text-align:left;text-decoration:none;color:inherit;box-sizing:border-box}
a:hover,.panel button:hover{background:color-mix(in srgb,var(--sercle-menu-line,#d9d5cc) 45%,transparent)}
hr{border:0;border-top:1px solid var(--sercle-menu-line,#d9d5cc);margin:6px 0}
.danger{color:var(--sercle-menu-danger,#a32b24)}
.note{padding:6px 10px;color:var(--sercle-menu-muted,#5f5c57);font-size:12.5px}
@media (max-width:420px){.panel{position:fixed;left:12px;right:12px;top:64px;max-width:none}}
`;

let SHEET = null;
class SercleUserMenu extends HTMLElement {
  #client = null; #state = 'LOADING'; #profile = null; #open = false; #confirming = false;
  #drawn = null; #pressed = false; #waiting = 0; #release = null; #turn = 0; #answered = 0; #asked = 0;   // a refresh never replaces a button between press and release: the click would be lost
  constructor() { super(); this.attachShadow({ mode: 'open' }); SHEET ||= (() => { const c = new CSSStyleSheet(); c.replaceSync(CSS); return c; })(); this.shadowRoot.adoptedStyleSheets = [SHEET]; }
  get platform() { return this.getAttribute('platform') || 'this platform'; }
  set platform(v) { this.setAttribute('platform', v); this.#render(); }
  get myAccountOrigin() { return this.getAttribute('my-account-origin') || 'https://sercle.com'; }
  set myAccountOrigin(v) { this.setAttribute('my-account-origin', v); this.#render(); }
  set client(c) { this.#client = c; this.refresh(); }
  get state() { return this.#state; }
  connectedCallback() { this.#render(); document.addEventListener('keydown', this.#onKey); document.addEventListener('click', this.#onOutside);
    for (const x of ['pointerdown', 'keydown']) this.addEventListener(x, this.#onPress); for (const x of ['pointerup', 'pointercancel', 'keyup']) window.addEventListener(x, this.#onRelease, true); }
  disconnectedCallback() { document.removeEventListener('keydown', this.#onKey); document.removeEventListener('click', this.#onOutside);
    for (const x of ['pointerdown', 'keydown']) this.removeEventListener(x, this.#onPress); for (const x of ['pointerup', 'pointercancel', 'keyup']) window.removeEventListener(x, this.#onRelease, true); this.#settle(); }
  #onPress = (e) => { if (e.type === 'keydown' && (e.key !== ' ' || e.repeat)) return; clearTimeout(this.#release); this.#pressed = true; this.#release = setTimeout(this.#settle, this.#waiting ? Math.max(0, this.#waiting + 2000 - performance.now()) : 2000); };   // a redraw never waits longer than 2 s, however often the menu is pressed
  #onRelease = (e) => { if (!this.#pressed || (e.type === 'keyup' && e.key !== ' ')) return; clearTimeout(this.#release); this.#release = setTimeout(this.#settle, 50); };   // after the click that follows the release
  #settle = () => { clearTimeout(this.#release); this.#pressed = false; if (this.#waiting) this.#render(); };
  #onKey = (e) => { if (e.key === 'Escape' && this.#open) { this.#toggle(false); this.shadowRoot.querySelector('.trigger')?.focus(); } };
  #onOutside = (e) => { if (this.#open && !e.composedPath().includes(this)) this.#toggle(false); };

  #who() { return this.#state + '\n' + JSON.stringify([this.#profile?.handle, this.#profile?.displayName]); }

  async refresh() {
    if (!this.#client) return;
    const turn = ++this.#turn;
    let state = 'UNKNOWN', profile = this.#profile;
    try {
      const s = await this.#client.getSessionState();
      state = s.state === 'AUTHENTICATED' ? 'SIGNED_IN' : s.state === 'AUTHORITY_UNAVAILABLE' ? 'UNKNOWN' : 'SIGNED_OUT';
      if (state === 'SIGNED_IN') { try { profile = await this.#client.getCurrentProfile(); } catch { profile = null; } }
    } catch { state = 'UNKNOWN'; }   // AUTHORITY_UNAVAILABLE: no decision, never shown as signed in or out
    if (turn < this.#answered) return;   // a newer refresh, or signing out everywhere, has answered since
    this.#answered = turn;
    const was = this.#who(); this.#state = state; this.#profile = profile;
    if (was !== this.#who()) this.#confirming = false;   // a confirmation belongs to the person who started it
    if (this.#pressed) this.#waiting ||= performance.now(); else this.#render();
  }

  #link(slug) {
    let ret = location.href;
    if (new URL(this.myAccountOrigin).origin === location.origin) ret = new URLSearchParams(location.search).get('return_to') || '';
    return sectionUrl(slug, ret ? { returnTo: ret } : {}).replace('https://sercle.com', new URL(this.myAccountOrigin).origin);
  }
  #toggle(v) { this.#open = v; this.#confirming = false; this.#render(); if (v) this.shadowRoot.querySelector('.panel a, .panel button')?.focus(); }

  #render() {
    const r = this.shadowRoot; if (!r) return;
    this.#waiting = 0;
    const now = JSON.stringify([this.#state, this.#profile?.displayName, this.#profile?.handle, this.#open, this.#confirming, this.platform, this.getAttribute('signout-label'), this.myAccountOrigin, location.href]);   // everything drawn below
    if (now === this.#drawn) return;
    this.#drawn = now;
    const t = (tag, attrs = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) n.setAttribute(k, v); n.append(...kids.filter((k) => k != null && k !== '')); return n; };
    const name = (this.#profile && (this.#profile.displayName || this.#profile.handle)) || '';
    const ini = (name.trim().split(/\s+/).map((x) => x[0]).join('').slice(0, 2) || 'S').toUpperCase();
    if (this.#state === 'SIGNED_OUT') {
      const b = t('button', { type: 'button', class: 'trigger' }, t('span', { class: 'av', 'aria-hidden': 'true' }, '→'), 'Sign in');
      b.addEventListener('click', async () => {
        const ev = new CustomEvent('sercle-signin', { cancelable: true, bubbles: true, composed: true });
        if (!this.dispatchEvent(ev) || !this.#client) return;
        try { const x = await this.#client.beginSignIn(); location.assign(x.authorizationUrl); } catch { /* stays signed out */ }
      });
      r.replaceChildren(b); return;
    }
    if (this.#state !== 'SIGNED_IN') { r.replaceChildren(t('span', { class: 'trigger', role: 'status' }, t('span', { class: 'av', 'aria-hidden': 'true' }, '·'), this.#state === 'LOADING' ? 'Account' : 'Account unavailable')); return; }
    const trig = t('button', { type: 'button', class: 'trigger', 'aria-expanded': String(this.#open), 'aria-controls': 'p', 'aria-label': 'Account menu' + (name ? ' for ' + name : '') },
      t('span', { class: 'av', 'aria-hidden': 'true' }, ini), t('span', { 'aria-hidden': 'true' }, '▾'));
    trig.addEventListener('click', (e) => { e.stopPropagation(); this.#toggle(!this.#open); });
    const panel = t('div', { class: 'panel', id: 'p', ...(this.#open ? {} : { hidden: '' }) });
    panel.append(t('div', { class: 'id' }, t('strong', {}, name || 'Your Sercle Account'), this.#profile ? t('small', {}, '@' + this.#profile.handle) : '',
      t('span', { class: 'mem' }, 'Membership: not available yet')));
    const ul = t('ul');
    for (const [slug, label] of ITEMS) ul.append(t('li', {}, t('a', { href: this.#link(slug) }, label)));
    panel.append(ul, t('hr'));
    const out = t('button', { type: 'button' }, this.getAttribute('signout-label') || 'Sign out of ' + this.platform);
    out.addEventListener('click', () => { this.dispatchEvent(new CustomEvent('sercle-signout', { cancelable: true, bubbles: true, composed: true })); this.#toggle(false); });
    const shownTo = this.#who(), every = t('button', { type: 'button', class: 'danger' }, this.#confirming ? 'Confirm: sign out of Sercle on all devices' : 'Sign out of Sercle on all devices');
    every.addEventListener('click', async (e) => {
      e.stopPropagation();
      if (shownTo !== this.#who()) { this.#render(); return; }   // someone else is signed in since this button was drawn
      if (e.detail > 1 || (this.#confirming && performance.now() - this.#asked < 500)) return;   // the second half of a double-click or double tap is not a confirmation
      if (!this.#confirming) { this.#confirming = true; this.#asked = performance.now(); this.#render(); this.shadowRoot.querySelector('.danger')?.focus(); return; }
      try { await this.#client.signOutEverywhere(); this.#answered = ++this.#turn; this.#state = 'SIGNED_OUT'; this.#profile = null; this.#open = false; this.dispatchEvent(new CustomEvent('sercle-signed-out-everywhere', { bubbles: true, composed: true })); }
      catch { this.#confirming = false; }
      this.#render();
    });
    every.addEventListener('keydown', (e) => { if (e.repeat) e.preventDefault(); });   // nor is a key held down
    panel.append(out, every);
    if (this.#confirming) panel.append(t('p', { class: 'note', role: 'note' }, 'This ends every Sercle session, on every platform and device.'));
    r.replaceChildren(trig, panel);
  }
}
if (!customElements.get('sercle-user-menu')) customElements.define('sercle-user-menu', SercleUserMenu);
