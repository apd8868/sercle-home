// Billing page dates (BILLING DATE FIX): Commerce's GET /v1/me/pay/billing sends whole Unix seconds, and some times are null.
// Renders the real Billing section with data in that exact shape, before and after "Cancel automatic renewal".
import assert from 'node:assert/strict';
import test from 'node:test';

class Node_ {
  constructor(tag) { this.tag = tag; this.attrs = {}; this.kids = []; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  append(...k) { this.kids.push(...k); }
  addEventListener() {}
  get text() { return this.kids.map((k) => (typeof k === 'string' ? k : k.text)).join(' '); }
}
globalThis.document = { createElement: (t) => new Node_(t), createElementNS: (_, t) => new Node_(t) };
globalThis.location = { origin: 'https://sercle.com' };
const { createCheckout, day } = await import('../assets/js/mysercle/checkout.mjs');

const END = 1798761600; // 2027-01-01T00:00:00Z, in seconds as Commerce sends it
const bill = (o) => ({ number: 'B-0001', at: END - 30 * 86400, title: 'Plus — First payment', amount_minor: 999, discount_minor: 0, tax_minor: 0, currency: 'USD', status: 'paid', period_start: END - 30 * 86400, period_end: END, method: 'card', brand: 'visa', last4: '1111', pay_url: null, ...o });
const view = (o) => ({
  membership: { plan_id: 'plus_monthly', name: 'Plus', status: 'active', amount_minor: 999, currency: 'USD', interval: 'month', period_end: END, auto_renew: true, ...o },
  payment_method: { method: 'card', brand: 'visa', last4: '1111', agreed_at: END - 30 * 86400 },
  problem: null,
  bills: [bill({}), bill({ number: 'B-0002', title: 'Plus — Payment method', amount_minor: 0, period_start: null, period_end: null })],
  late_money_minor: 0,
});
const render = async (data) => {
  const c = createCheckout({ commerce: { get: async () => ({ status: 'OK', data }), post: async () => ({ status: 'OK', data: {} }) }, say() {}, link: () => '', go() {}, config: {} });
  return (await c.billing(() => {})).map((n) => n.text).join(' ');
};

test('date helper: seconds, null, missing and unreadable values never throw', () => {
  assert.equal(day(END), '2027-01-01');
  assert.equal(day(String(END)), '2027-01-01');
  assert.equal(day('2027-01-01T00:00:00.000Z'), '2027-01-01');
  for (const v of [null, undefined, 0, '', '  ', 'not a date', NaN, Infinity, 1e20, {}, [], true]) assert.equal(day(v), '—', String(v));
});

test('Billing with renewal on: plan, renewal date and bills render; a bill without a period shows no 1970', async () => {
  const t = await render(view({}));
  assert.match(t, /Automatic renewal On/); assert.match(t, /Renews on 2027-01-01/); assert.match(t, /Cancel automatic renewal/);
  assert.match(t, /covers until 2027-01-01/); assert.doesNotMatch(t, /1970|Invalid|NaN/);
});

test('Billing after cancelling renewal: status stays active, renewal Off, access kept until the period end', async () => {
  const t = await render(view({ auto_renew: false }));
  assert.match(t, /Plan Plus/); assert.match(t, /Automatic renewal Off/); assert.match(t, /Ends on 2027-01-01/);
  assert.match(t, /Turn renewal on again/); assert.doesNotMatch(t, /Cancel automatic renewal|1970|Invalid|NaN/);
});

test('Billing never crashes on missing or malformed times', async () => {
  const d = view({ auto_renew: false, period_end: undefined });
  d.problem = { since: null, next_try_at: null, needs_you: false, pay_url: null };
  d.payment_method = null; d.bills = [bill({ at: undefined, period_end: 'garbage' })];
  const t = await render(d);
  assert.match(t, /Ends on —/); assert.doesNotMatch(t, /Invalid|NaN|1970/);
});
