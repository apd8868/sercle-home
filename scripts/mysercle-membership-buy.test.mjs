// MASTER-031: buying a first membership. Stubbed Commerce, a very small fake DOM. No network, no browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

class Node_ {
  constructor(tag) { this.tag = tag; this.attrs = {}; this.children = []; this.listeners = {}; this._text = ''; this.value = ''; this.disabled = false; this.hidden = false; this.focused = false; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'hidden') this.hidden = true; }
  getAttribute(k) { return this.attrs[k] ?? null; }
  append(...k) { for (const x of k) this.children.push(typeof x === 'string' ? { text: x } : x); }
  replaceChildren(...k) { this.children = []; this.append(...k); }
  remove() { const i = document.body.children.indexOf(this); if (i >= 0) document.body.children.splice(i, 1); }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  set textContent(t) { this.children = []; this._text = String(t); this.hidden = false; }
  get textContent() { return this._text + this.children.map((c) => (c.text ?? c.textContent)).join(''); }
  focus() { this.focused = true; }
  showModal() {} close() {}
  all(out = []) { for (const c of this.children) if (!c.text) { out.push(c); c.all(out); } return out; }
  find(fn) { return this.all().find(fn); }
  querySelector(sel) { return this.find((n) => n.tag === sel); }
  async fire(t, ev = {}) { for (const f of this.listeners[t] || []) await f({ preventDefault() {}, ...ev }); }
}
globalThis.document = { createElement: (t) => new Node_(t), createElementNS: (_, t) => new Node_(t), body: new Node_('body') };

const { createMembershipBuy } = await import('../assets/js/mysercle/membership-buy.mjs');
const { createCheckout } = await import('../assets/js/mysercle/checkout.mjs');
const usd = (n) => ({ amountMinor: n, currency: 'USD' }), PAY = 'https://sercle.com/account/billing/pi_aaaaaaaaaaaaaaaaaaaa';
const PLUS = { planId: 'sercle_plus_monthly', name: 'Sercle Plus', interval: 'month', price: usd(1234), monthlyCredits: 4321, autoRenew: true };
const YEAR = { ...PLUS, planId: 'sercle_plus_yearly', interval: 'year', price: usd(9876) };
function setup(answer) {
  const s = { calls: [], said: [], opened: [], reloads: 0 };
  const commerce = { post: async (p, b) => { s.calls.push([p, b]); return typeof answer === 'function' ? answer() : answer; } };
  s.panels = createMembershipBuy({ commerce, say: (t) => s.said.push(t), payPage: (u) => (/^https:/.test(u || '') ? u : null), openPay: async (u) => { s.opened.push(u); }, reload: async () => { s.reloads++; } });
  s.draw = (first) => { const h = new Node_('div'); h.append(...s.panels(first)); return h; };
  return s;
}
const tick = () => new Promise((r) => setTimeout(r, 0)), dialog = () => document.body.children.at(-1), choose = (h, n = 0) => h.all().filter((x) => x.tag === 'button' && x.textContent === 'Choose')[n];
const press = async (label) => { const b = dialog().find((x) => x.tag === 'button' && x.textContent === label); assert.ok(b, label); await b.fire('click'); await tick(); };
const OK = { status: 'OK', data: { kind: 'membership', payUrl: PAY } };

test('a new person sees price, interval, credits and renewal from Commerce, and confirms them before payment; only the plan id is sent', async () => {
  const s = setup(OK), h = s.draw({ open: null, plans: [PLUS, YEAR] });
  for (const x of ['Choose a membership', 'Sercle Plus, monthly', '$12.34 per month, before tax · 4,321 credits each month', 'Renews automatically each month until you cancel', '$98.76 per year', 'Renews automatically each year']) assert.ok(h.textContent.includes(x), x);
  const done = choose(h).fire('click'); await tick(); assert.equal(s.calls.length, 0, 'nothing is sent before the confirmation');
  for (const x of ['$12.34 per month', 'before tax', '4,321 credits each month', 'renews automatically each month until you cancel', 'Nothing is charged until you pay there']) assert.ok(dialog().textContent.includes(x), x);
  await press('Continue to payment'); await done;
  assert.deepEqual(s.calls, [['/checkout', { planId: 'sercle_plus_monthly' }]]); assert.deepEqual(s.opened, [PAY]);
});
test('a double click asks once; cancelling the question sends nothing', async () => {
  const s = setup(OK), h = s.draw({ open: null, plans: [PLUS, YEAR] }), a = choose(h).fire('click'), b = choose(h, 1).fire('click'); await tick();
  await press('Continue to payment'); await Promise.all([a, b]); assert.equal(s.calls.length, 1);
  const c = choose(h).fire('click'); await tick(); const no = dialog().find((x) => x.tag === 'button' && x.textContent !== 'Continue to payment'); await no.fire('click'); await c; assert.equal(s.calls.length, 1);
});
test('a lost answer: the person may try again and reaches the same page', async () => {
  let n = 0; const s = setup(() => (n++ ? OK : { status: 'ERROR', code: 'COMMERCE_UNAVAILABLE' })), h = s.draw({ open: null, plans: [PLUS] });
  for (let i = 0; i < 2; i++) { const d = choose(h).fire('click'); await tick(); await press('Continue to payment'); await d; }
  assert.match(s.said[0], /could not hear back/); assert.equal(s.reloads, 0); assert.deepEqual(s.calls[0], s.calls[1]); assert.deepEqual(s.opened, [PAY]);
});
test('a pending purchase leads back to its own page; without other plans nothing else can be chosen', () => {
  const s = setup(OK), both = s.draw({ open: { ...PLUS, payUrl: PAY }, plans: [YEAR] }), paying = s.draw({ open: { ...PLUS, payUrl: PAY }, plans: [] });
  for (const h of [both, paying]) { assert.ok(h.textContent.includes('Finish your purchase') && h.textContent.includes('Waiting for payment')); assert.equal(h.find((x) => x.tag === 'a').attrs.href, PAY); }
  assert.ok(both.textContent.includes('Choosing another plan replaces')); assert.ok(!choose(paying));
});
test('closed, sold out, member meanwhile, or no page: told plainly, nothing is opened', async () => {
  for (const [r, want] of [[{ status: 'NOT_AVAILABLE' }, /not available right now/], [{ status: 'ERROR', code: 'ALREADY_SUBSCRIBED' }, /already have a membership/], [{ status: 'ERROR', code: 'UNKNOWN_PLAN' }, /no longer on sale/], [{ status: 'ERROR', code: 'PAYMENT_IN_PROGRESS' }, /^A payment is already in progress\. Finish or cancel it first\. Nothing more was charged\.$/], [{ status: 'OK', data: { payUrl: 'javascript:alert(1)' } }, /Nothing was charged/], [{ status: 'ERROR', code: 'SOMETHING' }, /Nothing was charged/]]) {
    const s = setup(r), d = choose(s.draw({ open: null, plans: [PLUS] })).fire('click'); await tick(); await press('Continue to payment'); await d;
    assert.match(s.said[0], want); assert.deepEqual(s.opened, []); assert.equal(s.reloads, 1);
  }
});
test('nothing is offered without a complete offer from Commerce (older Commerce, a member, a missing figure)', () => {
  const s = setup(OK); for (const f of [undefined, null, { open: null, plans: [] }, { open: null }]) assert.deepEqual(s.panels(f), []);
  for (const k of ['price', 'interval', 'monthlyCredits', 'autoRenew', 'name']) assert.deepEqual(s.panels({ open: null, plans: [{ ...PLUS, [k]: undefined }] }), [], k);
  const app = readFileSync(new URL('../assets/js/mysercle/app.mjs', import.meta.url), 'utf8');
  assert.match(app, /if \(r\.status !== 'OK' \|\| p\.status !== 'OK' \|\| !p\.data\) return out;/);                                  // closed checkout or not a tester: NOT_AVAILABLE
  assert.match(app, /p\.data\.current \? this\.planPanels\(p\.data\) : this\.buyMembership\(p\.data\.firstPurchase\)/);      // active and ending keep the plan change
});
test('Billing: an unpaid first bill is a bill to pay, not a membership', async () => {
  const at = (status) => ({ status: 'OK', data: { membership: { name: 'Sercle Plus', status, amount_minor: 1234, currency: 'USD', interval: 'month', period_end: null, auto_renew: status === 'active' }, payment_method: null, problem: null,
    bills: [{ number: 'SRC-000001', at: 1800000000, title: 'Sercle Plus — first period', amount_minor: 1234, currency: 'USD', status: 'open', pay_url: PAY }] } });
  for (const [status, shown] of [['pending', false], ['active', true], ['canceled', true]]) {
    const c = createCheckout({ commerce: { get: async () => at(status) }, say() {}, config: {}, go() {}, link: (slug, label) => { const a = new Node_('a'); a.append(label); return a; } });
    const h = new Node_('div'); h.append(...await c.billing(() => {})); assert.equal(h.textContent.includes('Membership and renewal'), shown, status); assert.ok(h.textContent.includes('Membership bills and receipts'));
  }
});
