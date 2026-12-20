// MASTER-031: Apple Pay and Google Pay start directly in the person's click. Safari refuses an ApplePaySession made after any wait, and a
// browser may block Google's window. The stand-ins below refuse exactly that. Stubbed Commerce, a very small fake DOM. No network, no browser.
import assert from 'node:assert/strict';
import test from 'node:test';

class Node_ {
  constructor(tag) { this.tag = tag; this.attrs = {}; this.children = []; this.listeners = {}; this.disabled = false; this.checked = false; this.focused = false; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  append(...k) { for (const x of k) { this.children.push(typeof x === 'string' ? { text: x } : x); if (x.tag === 'script') scripts(x); } }
  replaceChildren(...k) { this.children = []; this.append(...k); }
  remove() {}
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  get textContent() { return this.children.map((c) => c.text ?? c.textContent).join(''); }
  focus() { this.focused = true; }
  get isConnected() { return true; }
  all(out = []) { for (const c of this.children) if (c.text === undefined) { out.push(c); c.all(out); } return out; }
}
let scripts = () => {};
globalThis.document = { createElement: (t) => new Node_(t), createElementNS: (_, t) => new Node_(t), body: new Node_('body'), head: new Node_('head') };
globalThis.window = globalThis; globalThis.PaymentRequest = class {};

// the page loads each script once, so there is one PayPal and one Google for all tests; they follow the test that runs now
let current = null;
const sandbox = { Applepay: () => current.paypal.Applepay(), Googlepay: () => current.paypal.Googlepay() };
globalThis.paypal = sandbox;
globalThis.google = { payments: { api: { PaymentsClient: class { constructor(o) { return new current.Client(o); } } } } };

let inClick = false;   // true only while the click itself runs, as in Safari
const { createCheckout } = await import('../assets/js/mysercle/checkout.mjs');
const PI = 'pi_' + 'a'.repeat(20), settle = async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 0)); };
const client = { type: 'paypal_expanded', client_id: 'AbCdEfGhIjKlMnOp', mode: 'sandbox', components: ['card-fields', 'applepay', 'googlepay', 'buttons'] };
const FAILED = 'The secure payment sheet could not be loaded. Nothing was charged.';

async function setup({ methods = ['apple_pay', 'google_pay', 'paypal'], renewal = null, appleConfig, googleConfig, ready = true } = {}) {
  const s = { log: [], said: [], posts: [], state: 'ready', appleCalls: 0 };
  current = s;
  globalThis.ApplePaySession = class {
    static canMakePayments() { return true; } static STATUS_SUCCESS = 0; static STATUS_FAILURE = 1;
    constructor(v, request) { if (!inClick) throw new Error('InvalidAccessError: Must create a new ApplePaySession from a user gesture handler.'); this.request = request; s.session = this; s.log.push('apple session'); }
    begin() { if (!inClick) throw new Error('InvalidAccessError'); s.log.push('apple sheet'); }
    completeMerchantValidation() { s.log.push('validated'); } completePayment(r) { s.log.push('completed ' + r.status); } abort() { s.log.push('abort'); }
  };
  s.paypal = {
    Applepay: () => ({ config: async () => { s.appleCalls++; return appleConfig ? appleConfig(s.appleCalls) : { isEligible: true, countryCode: 'US', currencyCode: 'USD', merchantCapabilities: ['supports3DS'], supportedNetworks: ['visa'] }; },
      validateMerchant: async () => ({ merchantSession: 'M' }), confirmOrder: async (x) => { s.log.push('apple confirm ' + x.orderId); } }),
    Googlepay: () => ({ config: async () => (googleConfig ? googleConfig() : { allowedPaymentMethods: [{}], apiVersion: 2, apiVersionMinor: 0, merchantInfo: {} }), confirmOrder: async (x) => { s.log.push('google confirm ' + x.orderId); return { status: 'APPROVED' }; } })
  };
  s.Client = class { constructor(o) { s.environment = o.environment; } async isReadyToPay() { return { result: ready }; }
    async loadPaymentData() { if (!inClick) throw new Error('the window was blocked'); s.log.push('google sheet'); if (s.cancelGoogle) throw { statusCode: 'CANCELED' }; return { paymentMethodData: {} }; } };
  const view = () => ({ status: 'OK', data: { state: s.state, purpose: renewal ? 'invoice' : 'order', amount_minor: 499, currency: 'USD', subtotal_minor: 499, tax_minor: 0, items: [], renewal,
    methods: methods.map((method) => ({ method, channel: 'paypal', client })), attempt: null } });
  const commerce = { get: async () => view(), post: async (path, body) => { s.posts.push([path.split('/').at(-1), body.method, body.consent]); s.log.push(path.split('/').at(-1));
    if (path.endsWith('/confirm')) return { status: 'OK', data: { ...view().data, attempt: { action: { type: 'client_confirm', order_id: 'ORD1' } } } };
    if (path.endsWith('/refresh')) s.state = 'paid'; return view(); } };
  const c = createCheckout({ commerce, say: (t) => s.said.push(t), link: () => '', go() {}, config: { processors: { paypal: 'paypal_expanded' } } });
  s.host = (await c.page(PI)).at(-1); s.host.shown();
  s.button = (label) => s.host.all().find((x) => x.tag === 'button' && x.textContent === label);
  s.click = async (label) => { const b = s.button(label); assert.ok(b, label); if (b.disabled) return 'disabled'; inClick = true; const runs = b.listeners.click.map((f) => f()); inClick = false; await Promise.race([Promise.all(runs), settle()]); await settle(); return 'clicked'; };   // never waits for a load that does not end
  return s;
}

test('Apple Pay: the sheet opens in the click itself; the order is made only after the person authorised it', async () => {
  const s = await setup(); await settle();
  await s.click('Apple Pay');
  assert.deepEqual([s.log, s.said], [['apple session', 'apple sheet'], []]);
  assert.equal(s.session.request.total.amount, '4.99');
  await s.session.onvalidatemerchant({ validationURL: 'https://apple-pay-gateway.apple.com/x' }); await s.session.onpaymentauthorized({ payment: { token: 't' } });
  assert.deepEqual(s.log.slice(2), ['validated', 'confirm', 'apple confirm ORD1', 'completed 0', 'refresh']); assert.match(s.host.textContent, /Payment received/);
});

test('Google Pay: the window opens in the click itself, in the test environment for a sandbox key', async () => {
  const s = await setup(); await settle();
  await s.click('Google Pay');
  assert.deepEqual([s.log, s.said, s.environment], [['google sheet', 'confirm', 'google confirm ORD1', 'refresh'], [], 'TEST']);
});

test('closing either sheet makes no order and charges nothing; both can be opened again', async () => {
  const s = await setup(); await settle();
  await s.click('Apple Pay'); s.session.oncancel(); await settle();
  s.cancelGoogle = true; await s.click('Google Pay'); s.cancelGoogle = false;
  assert.deepEqual([s.posts, s.said], [[], []]);
  assert.equal(await s.click('Apple Pay'), 'clicked'); assert.equal(s.log.filter((x) => x === 'apple sheet').length, 2); assert.equal(s.appleCalls, 1, 'asked once per page');
});

test('renewal terms: without the tick no sheet opens; the tick is read in the click, and the consent goes to Commerce', async () => {
  const s = await setup({ renewal: { text: 'Renews each month.', hash: 'h1', amount_minor: 499, currency: 'USD', interval_days: 30 } }); await settle();
  const box = s.host.all().find((x) => x.attrs.id === 'pay-consent');
  for (const w of ['Apple Pay', 'Google Pay']) { await s.click(w); assert.deepEqual(s.log, [], w); }
  assert.deepEqual(s.said, Array(2).fill('Please read and accept the renewal terms first.')); assert.equal(box.focused, true);
  box.checked = true; await s.click('Apple Pay'); assert.deepEqual(s.log, ['apple session', 'apple sheet']);
  await s.session.onpaymentauthorized({ payment: { token: 't' } }); assert.deepEqual(s.posts[0], ['confirm', 'apple_pay', { accepted: true, hash: 'h1' }]);
});

test('until a wallet is ready its button cannot be pressed; the others can', async () => {
  let go; const s = await setup({ appleConfig: () => new Promise((r) => { go = r; }) }); await settle();
  assert.equal(await s.click('Apple Pay'), 'disabled'); assert.equal(await s.click('Google Pay'), 'clicked'); assert.ok(s.log.includes('google sheet'));
  const t = await setup({ appleConfig: () => new Promise((r) => { go = r; }) }); await settle(); go({ isEligible: true }); await settle();
  assert.equal(await t.click('Apple Pay'), 'clicked'); assert.ok(t.log.includes('apple sheet'));
});

test('a wallet that could not be loaded says so, charges nothing and leaves the others working; the next click tries again', async () => {
  const s = await setup({ appleConfig: (n) => { if (n === 1) throw new Error('offline'); return { isEligible: true }; } }); await settle();
  assert.deepEqual(s.said, [], 'nothing is said before anybody asks for it');
  await s.click('Apple Pay'); assert.deepEqual([s.said, s.log], [[FAILED], []]);
  await s.click('Apple Pay'); assert.deepEqual(s.log, ['apple session', 'apple sheet'], 'loaded again after the first refusal');
  const g = await setup({ appleConfig: () => { throw new Error('offline'); } }); await settle(); await g.click('Google Pay'); assert.ok(g.log.includes('refresh')); assert.deepEqual(g.said, []);
  const p = await setup({ appleConfig: () => { throw new Error('x'); }, googleConfig: () => { throw new Error('x'); } }); await settle(); await p.click('PayPal'); assert.deepEqual(p.posts[0].slice(0, 2), ['confirm', 'paypal']);
});

test('a wallet that never answers counts as not loaded after 15 seconds; the others work at once, and a late answer changes nothing', async () => {
  const real = [globalThis.setTimeout, globalThis.clearTimeout], limits = new Map(); let id = 1e9;
  globalThis.setTimeout = (f, ms, ...a) => { if (ms !== 15000) return real[0](f, ms, ...a); limits.set(++id, f); return id; };
  globalThis.clearTimeout = (t) => { if (!limits.delete(t)) real[1](t); };
  try {
    let answer; const s = await setup({ appleConfig: (n) => (n === 1 ? new Promise((r) => { answer = r; }) : { isEligible: true }) }); await settle();
    assert.equal(limits.size, 1, 'the wallet that answered has no limit left'); assert.equal(s.button('Google Pay').disabled, false); assert.equal(await s.click('Apple Pay'), 'disabled');
    [...limits.values()][0](); await settle(); assert.equal(s.button('Apple Pay').disabled, false); assert.deepEqual(s.said, [], 'nothing is said before anybody asks for it');
    answer({ isEligible: true }); await settle();
    await s.click('Apple Pay'); assert.deepEqual([s.said, s.log, s.posts], [[FAILED], [], []]);
    await s.click('Apple Pay'); assert.deepEqual(s.log, ['apple session', 'apple sheet'], 'loaded again'); assert.equal(limits.size, 0);
  } finally { [globalThis.setTimeout, globalThis.clearTimeout] = real; }
});

test('not eligible or no card in the wallet: said in words, nothing charged', async () => {
  const s = await setup({ appleConfig: () => ({ isEligible: false }), ready: false }); await settle();
  await s.click('Apple Pay'); await s.click('Google Pay');
  assert.deepEqual([s.said, s.log], [['Apple Pay is not available on this device. Nothing was charged.', 'Google Pay is not available on this device. Nothing was charged.'], []]);
});

test('PayPal\'s script cannot be loaded: both wallets say so, PayPal itself still goes on', async () => {
  const s = await setup(); await settle(); delete globalThis.paypal;
  const { loadPayPal } = await import('../assets/js/mysercle/paypal-expanded.mjs'); assert.ok(loadPayPal);
  scripts = (x) => setTimeout(() => x.listeners.error.forEach((f) => f()), 0);
  const other = { ...client, client_id: 'ZyXwVuTsRqPoNmLk' }, said = [], posts = [];   // another id: the script of the tests above is already there
  const data = { state: 'ready', purpose: 'order', amount_minor: 499, currency: 'USD', subtotal_minor: 499, tax_minor: 0, items: [], methods: ['apple_pay', 'google_pay', 'paypal'].map((method) => ({ method, channel: 'paypal', client: other })), attempt: null };
  const c = createCheckout({ commerce: { get: async () => ({ status: 'OK', data }), post: async (p, b) => { posts.push(b.method); return { status: 'OK', data }; } }, say: (t) => said.push(t), link: () => '', go() {}, config: { processors: { paypal: 'paypal_expanded' } } });
  const host = (await c.page(PI)).at(-1); host.shown(); await settle();
  const press = async (label) => { const b = host.all().find((x) => x.tag === 'button' && x.textContent === label); assert.equal(b.disabled, false, label); inClick = true; const r = b.listeners.click.map((f) => f()); inClick = false; await Promise.all(r); await settle(); };
  await press('Apple Pay'); await press('Google Pay'); assert.deepEqual([said, posts], [[FAILED, FAILED], []]);
  await press('PayPal'); assert.deepEqual(posts, ['paypal']); scripts = () => {};
});
