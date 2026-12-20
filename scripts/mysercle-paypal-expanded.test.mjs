// PayPal Expanded Checkout helpers (OWN-PAY-024): fake PayPal / Apple / Google objects, no network, no browser. Simulated only.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { sdkUrl, cardFields, prepareApplePay, startApplePay, prepareGooglePay, startGooglePay } from '../assets/js/mysercle/paypal-expanded.mjs';

// both halves one after the other, as the page does it
const applePay = async (paypal, win, flow) => { const r = await prepareApplePay(paypal, win); if (!r) return false; startApplePay(r, win, flow); return true; };
const googlePay = async (paypal, google, { environment, ...flow }) => { const r = await prepareGooglePay(paypal, google, environment); if (!r) return false; await startGooglePay(r, flow); return true; };

const client = { type: 'paypal_expanded', client_id: 'AbCdEfGhIjKlMnOp', mode: 'sandbox', components: ['card-fields', 'applepay', 'googlepay', 'buttons', 'evil'] };

test('the script comes only from PayPal, with only known components', () => {
  const u = new URL(sdkUrl(client)); assert.equal(u.origin, 'https://www.paypal.com'); assert.equal(u.searchParams.get('components'), 'card-fields,applepay,googlepay,buttons');
  assert.equal(sdkUrl({ ...client, type: 'stripe' }), null); assert.equal(sdkUrl({ ...client, client_id: 'x' }), null);
  assert.equal(new URL(sdkUrl(client, { synthetic: false, standIn: 'https://evil.example/sdk' })).origin, 'https://www.paypal.com', 'a stand-in is ignored outside a test run');
  assert.equal(sdkUrl(client, { synthetic: true, standIn: 'http://127.0.0.1:9/sdk' }).startsWith('http://127.0.0.1:9/sdk'), true);
  assert.equal(sdkUrl(client, { synthetic: true, standIn: 'https://evil.example/sdk' }), null);
});

test('card fields: the order is asked for at submit, success goes to Commerce, failure gives the order up', async () => {
  const log = []; let cfg;
  const paypal = { CardFields: (c) => { cfg = c; return { isEligible: () => true, NumberField: () => ({ render: (s) => log.push(s) }), ExpiryField: () => ({ render: (s) => log.push(s) }), CVVField: () => ({ render: (s) => log.push(s) }), submit: async () => { const id = await c.createOrder(); log.push('order:' + id); await c.onApprove({ orderID: id }); } }; } };
  const f = cardFields(paypal, { slots: { number: '#n', expiry: '#e', cvv: '#c' }, createOrder: async () => 'ORD1', onApproved: async () => log.push('approved'), onError: (e) => log.push('error') });
  assert.deepEqual(log, ['#n', '#e', '#c']); await f.submit(); assert.deepEqual(log.slice(3), ['order:ORD1', 'approved']);
  cfg.onError(new Error('x')); assert.equal(log.at(-1), 'error');
  assert.equal(cardFields({ CardFields: () => ({ isEligible: () => false }) }, { slots: {} }), null);
});

const apple = (eligible = true) => { const calls = []; const ap = { config: async () => ({ isEligible: eligible, countryCode: 'US', currencyCode: 'USD', merchantCapabilities: ['supports3DS'], supportedNetworks: ['visa'] }), validateMerchant: async () => ({ merchantSession: 'S' }), confirmOrder: async (x) => calls.push(['confirm', x.orderId]) };
  class Session { constructor(v, o) { this.o = o; Session.last = this; } begin() { calls.push('begin'); } completeMerchantValidation(s) { calls.push(['validated', s]); } completePayment(r) { calls.push(['completed', r.status]); } abort() { calls.push('abort'); } }
  Session.canMakePayments = () => true; Session.STATUS_SUCCESS = 0; Session.STATUS_FAILURE = 1; return { calls, ap, Session }; };

test('Apple Pay: nothing without a device, the order is made only after the person authorised, success goes on to capture', async () => {
  assert.equal(await applePay({}, {}, {}), false, 'no ApplePaySession');
  const { calls, ap, Session } = apple(), done = [];
  assert.equal(await applePay({ Applepay: () => ap }, { ApplePaySession: Session }, { amount: '5.00', createOrder: async () => { calls.push('create'); return 'ORD2'; }, onApproved: async () => done.push('ok'), onError: (e) => done.push('err') }), true);
  const s = Session.last; assert.equal(calls.includes('create'), false, 'no order before authorisation'); await s.onvalidatemerchant({ validationURL: 'https://apple-pay-gateway.apple.com/x' }); await s.onpaymentauthorized({ payment: { token: 't', billingContact: {} } });
  assert.deepEqual(calls.filter((c) => c !== 'begin'), [['validated', 'S'], 'create', ['confirm', 'ORD2'], ['completed', 0]]); assert.deepEqual(done, ['ok']);
  const b = apple(); await applePay({ Applepay: () => b.ap }, { ApplePaySession: b.Session }, { amount: '5.00', createOrder: async () => { throw new Error('refused'); }, onApproved: async () => done.push('ok2'), onError: (e) => done.push('err') });
  await b.Session.last.onpaymentauthorized({ payment: {} }); assert.deepEqual(b.calls.at(-1), ['completed', 1]); assert.equal(done.includes('ok2'), false);
  const c = apple(false); assert.equal(await applePay({ Applepay: () => c.ap }, { ApplePaySession: c.Session }, {}), false);
});

test('Google Pay: the sheet comes first, then the order, then PayPal confirms; cancel gives nothing up as an error', async () => {
  const log = []; const mk = (cancel) => ({ payments: { api: { PaymentsClient: class { constructor(o) { log.push(o.environment); } isReadyToPay = async () => ({ result: true }); loadPaymentData = async () => { if (cancel) throw { statusCode: 'CANCELED' }; return { paymentMethodData: { x: 1 } }; }; } } } });
  const paypal = { Googlepay: () => ({ config: async () => ({ allowedPaymentMethods: [{}], apiVersion: 2, apiVersionMinor: 0, merchantInfo: {} }), confirmOrder: async (x) => { log.push('confirm:' + x.orderId); return { status: 'APPROVED' }; } }) };
  const flow = { amount: '7.00', createOrder: async () => { log.push('create'); return 'ORD3'; }, onApproved: async () => log.push('approved'), onError: (e) => log.push(e === null ? 'cancelled' : 'error') };
  assert.equal(await googlePay(paypal, mk(false), { ...flow, environment: 'sandbox' }), true); assert.deepEqual(log, ['TEST', 'create', 'confirm:ORD3', 'approved']);
  log.length = 0; await googlePay(paypal, mk(true), { ...flow, environment: 'live' }); assert.deepEqual(log, ['PRODUCTION', 'cancelled'], 'no order was made for a cancelled sheet');
});

test('card fields: our own style file sizes PayPal\'s frames, because the page rules refuse PayPal\'s inline style; the page rules stay as strict as before', () => {
  const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), css = read('assets/css/mysercle.css').replace(/\/\*[\s\S]*?\*\//g, ''), rule = (sel) => css.split(/[{}]/).map((x) => x.trim()).reduce((all, x, i, a) => (x === sel ? a[i + 1] : all), '');
  for (const d of ['position:absolute', 'width:100%', 'height:100%', 'top:0', 'left:0']) assert.ok(rule('.pay-frame-slot iframe').split(';').includes(d), d);
  for (const d of ['position:relative', 'width:100%']) assert.ok(rule('.pay-frame-slot div').split(';').includes(d), d);
  assert.match(rule('.pay-frame-slot iframe.zoid-invisible'), /opacity:0/); assert.match(read('assets/js/mysercle/checkout.mjs'), /class: 'pay-frame-slot'/);
  const csp = [/Content-Security-Policy" content="([^"]+)"/.exec(read('account.html'))[1], ...JSON.parse(read('vercel.json')).headers.flatMap((h) => h.headers).filter((h) => h.key === 'Content-Security-Policy').map((h) => h.value)];
  assert.ok(csp.length > 1); for (const v of csp) assert.deepEqual(/style-src ([^;]+)/.exec(v)[1].trim().split(/\s+/), ["'self'"]);
});
