// MASTER-030 item 6: the way back to an unfinished payment, and no flash between My Sercle pages. Stubbed Commerce, a very small fake DOM.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

class Node_ {
  constructor(tag) { this.tag = tag; this.attrs = {}; this.children = []; this._text = ''; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  append(...k) { this.children.push(...k.map((x) => (typeof x === 'string' ? { text: x } : x))); }
  replaceChildren(...k) { this.children = []; this.append(...k); }
  addEventListener() {}
  get textContent() { return this._text + this.children.map((c) => c.text ?? c.textContent).join(''); }
  all(out = []) { for (const c of this.children) if (c.text === undefined) { out.push(c); c.all(out); } return out; }
}
globalThis.document = { createElement: (t) => new Node_(t), createElementNS: (_, t) => new Node_(t), body: new Node_('body') };
const { payArea } = await import('../assets/js/mysercle/routes.mjs');
const { continuePayment } = await import('../assets/js/mysercle/ui.mjs');
const { createRefunds } = await import('../assets/js/mysercle/refunds.mjs');
const { createCheckout } = await import('../assets/js/mysercle/checkout.mjs');

const PI = 'pi_' + 'a'.repeat(20), URL_ = 'https://sercle.com/account/billing/' + PI, ORIGIN = 'https://sercle.com';
const ORDER = { id: 'ord_abcdef123456', at: '2026-12-19T04:14:15Z', title: '1,000 AI Credits', kind: 'credits', status: 'pending' };
const payPage = (v) => { try { const u = new URL(v); return u.protocol === 'https:' ? u.href : null; } catch { return null; } };   // the same rule as app.mjs
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('only this site\'s own payment page opens inside My Sercle', () => {
  assert.equal(payArea(URL_, ORIGIN), PI);
  for (const bad of ['https://www.paypal.com/account/billing/' + PI, 'http://sercle.com/account/billing/' + PI, 'https://sercle.com.evil.example/account/billing/' + PI, 'https://u:p@sercle.com/account/billing/' + PI,
    'https://sercle.com:8443/account/billing/' + PI, 'https://sercle.com/account/billing', 'https://sercle.com/account/billing/pi_short', 'https://sercle.com/account/purchases/ord_abcdef12', 'https://sercle.com/', URL_ + '?x=1', URL_ + '#x', '/account/billing/' + PI, '', null, undefined]) assert.equal(payArea(bad, ORIGIN), null, String(bad));
});

test('Continue payment is shown only with a payUrl that passes the address check', () => {
  const n = continuePayment({ ...ORDER, payUrl: URL_, payBefore: '2026-12-19T05:14:15Z' }, payPage), a = n.all().find((x) => x.tag === 'a');
  assert.equal(a.attrs.href, URL_); assert.equal(a.textContent, 'Continue payment'); assert.match(a.attrs['aria-label'], /Continue payment: 1,000 AI Credits/); assert.match(n.textContent, /Pay before Dec 1\d/);
  for (const payUrl of [undefined, null, '', 'javascript:alert(1)', 'http://sercle.com/x', 'not an address']) assert.equal(continuePayment({ ...ORDER, payUrl }, payPage), '', String(payUrl));
  for (const payBefore of [undefined, null, '', 'soon']) { const x = continuePayment({ ...ORDER, payUrl: URL_, payBefore }, payPage); assert.equal(x.textContent, 'Continue payment'); }
});

test('the order page offers it for an unfinished payment, for every kind, and never otherwise', async () => {
  const text = async (order) => { const r = createRefunds({ commerce: { read: async () => { throw new Error('no scan'); }, get: async (p) => (p === '/orders/' + ORDER.id ? { status: 'OK', data: { order } } : { status: 'ERROR', code: 'UNKNOWN_REQUEST' }), post: async () => ({}) }, say() {}, payPage, link: () => new Node_('a') });
    const h = new Node_('div'); h.append(...await r.page(ORDER.id)); return h.textContent; };
  assert.match(await text({ ...ORDER, payUrl: URL_, payBefore: null }), /Continue payment/);
  assert.match(await text({ ...ORDER, kind: 'handmade', payUrl: URL_ }), /Continue payment/);
  assert.doesNotMatch(await text({ ...ORDER, payUrl: null, payBefore: null }), /Continue payment/);
  assert.doesNotMatch(await text(ORDER), /Continue payment/, 'an older Commerce without the field');
});

test('the payment page is read before it is shown, and drawn only once it is in the page', async () => {
  let answer; const c = createCheckout({ commerce: { get: () => new Promise((r) => { answer = r; }) }, say() {}, link: () => '', go() {}, config: {} });
  let nodes = null; const p = c.page(PI).then((n) => { nodes = n; });
  await new Promise((r) => setTimeout(r, 5)); assert.equal(nodes, null, 'nothing to show yet: the page before stays');
  answer({ status: 'NOT_AVAILABLE' }); await p;
  const host = nodes.at(-1); assert.equal(host.children.length, 0); host.shown(); assert.match(host.textContent, /Paying is not open yet/);
});

test('My Sercle: no full load for its own payment page, no grey bar for a quick answer, nothing about signing in while it loads', () => {
  const app = src('assets/js/mysercle/app.mjs'), html = src('account.html'), boot = src('assets/js/pages/account.js').replace(/^\/\/.*$/gm, '');
  assert.equal(app.split('continuePayment(o, payPage)').length - 1, 1, 'the Purchases row');
  assert.equal((app.match(/location\.assign\(url\)/g) || []).length, 1, 'only openPay may leave, and only for another address');
  assert.equal((app.match(/await this\.openPay\(url\)/g) || []).length, 2, 'buying credits and changing the plan');
  assert.match(app, /if \(content\.childElementCount\) this\.slow = setTimeout\(wait, SLOW_MS\); else wait\(\);/);
  assert.match(app, /if \(this\.turn !== turn\) return;/);
  const first = html.slice(html.indexOf('<div class="auth'), html.indexOf('id="acct-live"'));
  assert.match(first, /Loading My Sercle…/); assert.doesNotMatch(first + boot, /sign in|sign-in|not yet available|placeholder/i);
});
