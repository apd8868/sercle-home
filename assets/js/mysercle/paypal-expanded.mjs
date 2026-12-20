// PayPal Expanded Checkout inside Sercle's checkout (OWN-PAY-024): card fields, Apple Pay and Google Pay.
// Card, bank and wallet data go from PayPal's own frames and sheets straight to PayPal. This page only ever sees an order id:
// Commerce creates the order (and decides the amount), PayPal confirms it in the browser, Commerce captures it. Nothing here
// moves money, and nothing runs unless this site's configuration names the processor (production names none today).
const SDK = 'https://www.paypal.com/sdk/js', GOOGLE = 'https://pay.google.com/gp/p/js/pay.js';
const COMPONENTS = ['buttons', 'card-fields', 'applepay', 'googlepay'];

// The one address the PayPal script may come from. A local stand-in is accepted only in a synthetic test run.
export function sdkUrl(client, { synthetic = false, standIn = null } = {}) {
  if (!client || client.type !== 'paypal_expanded' || !/^[\w-]{10,200}$/.test(client.client_id || '')) return null;
  const comps = (client.components || []).filter((c) => COMPONENTS.includes(c));
  const u = new URL(synthetic && standIn ? standIn : SDK);
  if (!(u.origin === 'https://www.paypal.com' || (synthetic && u.hostname === '127.0.0.1'))) return null;
  u.searchParams.set('client-id', client.client_id); u.searchParams.set('components', comps.join(',')); u.searchParams.set('currency', 'USD'); u.searchParams.set('intent', 'capture');
  return u.href;
}

const loaded = new Map();
export function loadScript(href, key, doc = globalThis.document, win = globalThis) {
  if (!loaded.has(href)) loaded.set(href, new Promise((resolve, reject) => {
    if (win[key]) return resolve(win[key]);
    const s = doc.createElement('script'); s.src = href;
    s.addEventListener('load', () => resolve(win[key])); s.addEventListener('error', () => { loaded.delete(href); s.remove(); reject(new Error('script_unavailable')); });
    doc.head.append(s);
  }));
  return loaded.get(href);
}
export const loadPayPal = (client, opts, doc, win) => { const href = sdkUrl(client, opts); return href ? loadScript(href, 'paypal', doc, win) : Promise.reject(new Error('script_refused')); };
export const loadGoogle = (doc, win) => loadScript(GOOGLE, 'google', doc, win);

// Card fields: PayPal draws three frames. `createOrder` asks Commerce for the order id; `onApproved` runs after PayPal confirmed.
export function cardFields(paypal, { slots, createOrder, onApproved, onError }) {
  const cf = paypal.CardFields({ createOrder, onApprove: async () => { await onApproved(); }, onError: (e) => onError(e) });
  if (!cf.isEligible()) return null;
  cf.NumberField().render(slots.number); cf.ExpiryField().render(slots.expiry); cf.CVVField().render(slots.cvv);
  return { submit: () => cf.submit(), close: () => { try { cf.close && cf.close(); } catch { /* the frames are gone with the page */ } } };
}

// The wallets come in two halves (MASTER-031). Safari opens Apple's sheet, and a browser Google's window, only directly from the person's
// click: so everything that has to wait is done by prepare…() while the page is shown, and start…() waits for nothing before the sheet.
// Apple Pay: null where this device or account cannot.
export async function prepareApplePay(paypal, win) {
  if (!win.ApplePaySession || !win.ApplePaySession.canMakePayments()) return null;
  const ap = paypal.Applepay(), cfg = await ap.config();
  return cfg && cfg.isEligible ? { ap, cfg } : null;
}
export function startApplePay({ ap, cfg }, win, { amount, currency = 'USD', createOrder, onApproved, onError, name = 'Sercle' }) {
  const s = new win.ApplePaySession(4, { countryCode: cfg.countryCode, currencyCode: cfg.currencyCode || currency, merchantCapabilities: cfg.merchantCapabilities, supportedNetworks: cfg.supportedNetworks,
    requiredBillingContactFields: ['postalAddress', 'name'], total: { label: name, amount, type: 'final' } });
  s.onvalidatemerchant = async (e) => { try { const v = await ap.validateMerchant({ validationUrl: e.validationURL, displayName: name }); s.completeMerchantValidation(v.merchantSession); } catch (err) { s.abort(); onError(err); } };
  s.onpaymentauthorized = async (e) => {
    try { const orderId = await createOrder(); await ap.confirmOrder({ orderId, token: e.payment.token, billingContact: e.payment.billingContact }); s.completePayment({ status: win.ApplePaySession.STATUS_SUCCESS }); await onApproved(); }
    catch (err) { s.completePayment({ status: win.ApplePaySession.STATUS_FAILURE }); onError(err); }
  };
  s.oncancel = () => onError(null);
  s.begin();
}

// Google Pay: the sheet is Google's, the confirmation goes to PayPal. `environment` follows the key's mode.
export async function prepareGooglePay(paypal, google, environment) {
  const gp = paypal.Googlepay(), cfg = await gp.config();
  if (!cfg || !cfg.allowedPaymentMethods) return null;
  const client = new google.payments.api.PaymentsClient({ environment: environment === 'live' ? 'PRODUCTION' : 'TEST' });
  const ready = await client.isReadyToPay({ apiVersion: cfg.apiVersion, apiVersionMinor: cfg.apiVersionMinor, allowedPaymentMethods: cfg.allowedPaymentMethods });
  return ready && ready.result ? { gp, cfg, client } : null;
}
export async function startGooglePay({ gp, cfg, client }, { amount, currency = 'USD', createOrder, onApproved, onError }) {
  try {
    const data = await client.loadPaymentData({ apiVersion: cfg.apiVersion, apiVersionMinor: cfg.apiVersionMinor, allowedPaymentMethods: cfg.allowedPaymentMethods, merchantInfo: cfg.merchantInfo,
      transactionInfo: { countryCode: cfg.countryCode || 'US', currencyCode: currency, totalPriceStatus: 'FINAL', totalPrice: amount } });
    const orderId = await createOrder(), r = await gp.confirmOrder({ orderId, paymentMethodData: data.paymentMethodData });
    if (r && r.status === 'PAYER_ACTION_REQUIRED') await gp.initiatePayerAction({ orderId });
    await onApproved();
  } catch (err) { onError(err && err.statusCode === 'CANCELED' ? null : err); }
}
