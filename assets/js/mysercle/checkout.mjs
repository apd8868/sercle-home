// Sercle's checkout page and Billing (SERCLE-PAYMENT-MASTER-001). Commerce decides everything that matters: the amount, the
// ways to pay, and whether money has arrived. This page never sees a card or bank number: those are typed into the payment
// processor's own frame (Stripe.js, or the simulator's form), which hands back a one-time token; PayPal is approved on PayPal's
// own page. Coming back from a processor page proves nothing; the page asks Commerce. A processor is used only where this
// site's configuration names it (production today names none, so nothing can be paid here).
import { el, button, panel, facts, confirmDialog } from './ui.mjs';
import { loadPayPal, loadGoogle, cardFields, prepareApplePay, startApplePay, prepareGooglePay, startGooglePay } from './paypal-expanded.mjs';

export const METHOD = { card: 'Card (credit or debit)', apple_pay: 'Apple Pay', google_pay: 'Google Pay', paypal: 'PayPal', shop_pay: 'Shop Pay', ach_debit: 'Bank account (ACH)' };
const EXPRESS = ['apple_pay', 'google_pay', 'paypal'];
const WALLET_MS = 15000;   // a wallet that has not answered by then counts as not loaded
const BRAND = { visa: 'Visa', mastercard: 'Mastercard', paypal: 'PayPal', 'test-bank': 'Bank account' };
const DECLINE = {
  card_declined: 'The card was declined.', insufficient_funds: 'There was not enough money on the account.', expired_card: 'The card has expired.',
  authentication_failed: 'The extra check by your bank or wallet was not completed.', payment_intent_authentication_failure: 'The extra check by your bank was not completed.',
  generic_decline: 'The card was declined.', instrument_declined: 'PayPal declined this way of paying.'
};
const REFUSED = {
  CONSENT_REQUIRED: 'Please read and accept the renewal terms first.', PAYMENT_IN_PROGRESS: 'A payment is already being processed. Nothing is charged twice.',
  ALREADY_PAID: 'This is already paid.', PAYMENT_CLOSED: 'This payment is no longer open.', METHOD_NOT_AVAILABLE: 'This way of paying is not available right now.',
  PAYMENTS_NOT_AVAILABLE: 'Paying is paused right now. Nothing was charged.', CARD_DATA_REFUSED: 'Card numbers are never sent to Sercle. Nothing was stored.',
  UNKNOWN_PROMOTION: 'This code is not valid.', INVALID_PROMOTION: 'This code is not valid.', PROMOTION_NOT_FOR_THIS: 'This code does not apply to this payment.',
  ONE_PROMOTION_PER_PAYMENT: 'A code has already been used here.', PROMOTION_TOO_LATE: 'A code cannot be added after you have started paying.',
  UNKNOWN_PAYMENT: 'This payment was not found for your account.', AMOUNT_CHANGED: 'The amount has changed. Please look again.',
  NOTHING_TO_CANCEL: 'There is nothing to cancel any more.', CANNOT_CANCEL_NOW: 'This payment cannot be cancelled right now. Please look again in a moment.'
};
export const money = (minor, currency = 'USD') => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(minor / 100);
// Commerce sends every time as whole Unix seconds (GET /v1/me/pay/billing). A missing, empty or unreadable time shows "—" and never breaks the page.
export const day = (t) => {
  const v = typeof t === 'string' ? t.trim() : t;
  const ms = typeof v === 'number' ? v * 1000 : typeof v === 'string' && v ? (/^\d+$/.test(v) ? Number(v) * 1000 : Date.parse(v)) : NaN;
  return v && Number.isFinite(ms) && Math.abs(ms) <= 8.64e15 ? new Date(ms).toISOString().slice(0, 10) : '—';
};
const paidWith = (a) => (a.last4 ? (BRAND[a.brand] || a.brand || (a.method === 'card' ? 'Card' : METHOD[a.method])) + ' ending ' + a.last4 : METHOD[a.method] || a.method);
const why = (code) => DECLINE[code] || 'The payment did not go through.';

// Wallets are offered only on a device that can use them. (A processor's own script decides this finally in production.)
export function deviceSupports(method, w = globalThis) {
  if (method === 'apple_pay') return !!(w.ApplePaySession && w.ApplePaySession.canMakePayments());
  if (method === 'google_pay') return !!w.PaymentRequest && !/iPhone|iPad|iPod/.test(w.navigator?.userAgent || '');
  return true;
}

export function createCheckout({ commerce, say, link, go, config }) {
  // { paymentForms: { <channel>: <https address of a simulator's form> }, processors: { <channel>: 'stripe' | 'redirect' | 'paypal_expanded' } };
  // a local test run adds its stand-ins.
  const forms = (config && config.paymentForms) || {}, processors = (config && config.processors) || {};
  const safe = (v) => { try { const u = new URL(v, location.origin); return u.protocol === 'https:' || commerce.synthetic ? u : null; } catch { return null; } };
  const words = (r) => REFUSED[r.code] || 'This did not work. Nothing was charged by this step. Please try again.';
  const banner = () => (commerce.synthetic ? [el('p', { class: 'ms-synthetic', role: 'note' }, 'Test checkout. No real money, no real cards: the payment processor here is a simulation.')] : []);

  // The processor's form, in the processor's own origin. Resolves a one-time token, or null when the person closes it.
  function processorForm(host, channel, method, amount) {
    const at = safe(forms[channel]);
    at.searchParams.set('method', method); at.searchParams.set('amount', amount); at.searchParams.set('parent', location.origin);
    const frame = el('iframe', { src: at.href, class: 'pay-frame', title: METHOD[method] + ' — secure form of the payment processor' });
    let done;
    const result = new Promise((resolve) => { done = resolve; });
    const listen = (e) => {
      if (e.source !== frame.contentWindow || e.origin !== at.origin || !e.data || e.data.sercle !== 'pay') return;
      if (e.data.type === 'size') frame.style.height = Math.min(600, Math.max(60, Number(e.data.height) || 0)) + 'px';
      else if (e.data.type === 'token' && typeof e.data.token === 'string') done(e.data.token);
      else if (e.data.type === 'error') { say(String(e.data.message || 'Please check what you typed.').slice(0, 200)); done(undefined); }
      else if (e.data.type === 'cancel') done(null);
    };
    addEventListener('message', listen);
    host.replaceChildren(frame);
    let ask = result;
    return {
      // asks the form for its token; typed card data stays inside the frame
      token: async () => {
        const answer = ask; frame.contentWindow.postMessage({ sercle: 'pay', type: 'tokenize' }, at.origin);
        const t = await answer;
        if (t === undefined) ask = new Promise((resolve) => { done = resolve; });
        return t;
      },
      wait: () => result,
      close: () => { removeEventListener('message', listen); frame.remove(); }
    };
  }

  function walletSheet(channel, method, amount) {
    return new Promise((resolve) => {
      const host = el('div', {}), cancel = el('button', { type: 'button', class: 'btn btn-ghost' }, 'Cancel');
      const d = el('dialog', { class: 'ms-dialog pay-sheet', 'aria-label': METHOD[method] }, el('h2', {}, METHOD[method]), host, el('p', { class: 'acct-actions' }, cancel));
      document.body.append(d); d.showModal();
      const form = processorForm(host, channel, method, amount);
      const finish = (t) => { form.close(); d.close(); d.remove(); resolve(t || null); };
      cancel.addEventListener('click', () => finish(null));
      d.addEventListener('cancel', (e) => { e.preventDefault(); finish(null); });
      form.wait().then(finish);
    });
  }

  // ---------- Stripe.js: only from Stripe's own address (or a local stand-in in a test run) ----------
  const scripts = new Map();
  function stripeFor(client) {
    const at = safe(client.script);
    if (!at || !(at.origin === 'https://js.stripe.com' || (commerce.synthetic && at.hostname === '127.0.0.1'))) return Promise.reject(new Error('script_refused'));
    if (!scripts.has(at.href)) scripts.set(at.href, new Promise((resolve, reject) => {
      if (window.Stripe) return resolve();
      const s = el('script', { src: at.href });
      s.addEventListener('load', () => resolve()); s.addEventListener('error', () => { scripts.delete(at.href); s.remove(); reject(new Error('script_unavailable')); });
      document.head.append(s);
    }));
    return scripts.get(at.href).then(() => window.Stripe(client.publishable_key));
  }
  const elementsFor = (stripe, v, types) => stripe.elements({ ...(v.amount_minor ? { mode: 'payment', amount: v.amount_minor } : { mode: 'setup' }), currency: v.currency.toLowerCase(), paymentMethodCreation: 'manual', ...(types ? { paymentMethodTypes: types } : {}), ...(v.recurring ? { setupFutureUsage: 'off_session' } : {}) });
  async function paymentMethodOf(stripe, elements) {
    const checked = await elements.submit();
    if (checked && checked.error) { say(String(checked.error.message || 'Please check what you typed.').slice(0, 200)); return undefined; }
    const r = await stripe.createPaymentMethod({ elements });
    if (r.error) { say(String(r.error.message || 'Please check what you typed.').slice(0, 200)); return undefined; }
    return r.paymentMethod.id;
  }
  // card or bank fields of Stripe, mounted in the page; same face as the simulator's form
  function stripeField(host, m, v) {
    let field = null;
    const ready = stripeFor(m.client).then((stripe) => {
      const elements = elementsFor(stripe, v, [m.method === 'ach_debit' ? 'us_bank_account' : 'card']);
      field = elements.create('payment', { wallets: { applePay: 'never', googlePay: 'never' } });
      host.replaceChildren(); field.mount(host);
      return { stripe, elements };
    }).catch(() => { host.replaceChildren(el('p', { class: 'error-box' }, 'The secure payment fields could not be loaded. Nothing was charged.')); return null; });
    return { token: async () => { const x = await ready; return x ? paymentMethodOf(x.stripe, x.elements) : undefined; }, close: () => { field && field.destroy(); host.replaceChildren(); } };
  }
  // Apple Pay and Google Pay: Stripe's own buttons, shown only for what this device and account can do
  function stripeWallets(host, methods, v, agreed, pay) {
    stripeFor(methods[0].client).then((stripe) => {
      const elements = elementsFor(stripe, v, ['card']), has = (m) => (methods.some((x) => x.method === m) ? 'auto' : 'never');
      const express = elements.create('expressCheckout', { paymentMethods: { applePay: has('apple_pay'), googlePay: has('google_pay'), link: 'never', paypal: 'never', amazonPay: 'never' } });
      express.on('click', (e) => { if (agreed()) e.resolve(); });
      express.on('confirm', async (e) => {
        const m = methods.find((x) => x.method === e.expressPaymentType), token = m && await paymentMethodOf(stripe, elements);
        if (token) await pay(m, token); else if (e.paymentFailed) e.paymentFailed({ reason: 'fail' });
      });
      express.mount(host);
    }).catch(() => host.replaceChildren());
  }
  // the bank's own check, shown by Stripe
  async function confirmWithBank(action) {
    const stripe = await stripeFor(action);
    const r = action.client_secret.startsWith('seti_') ? await stripe.confirmCardSetup(action.client_secret, { payment_method: action.payment_method })
      : await stripe.confirmCardPayment(action.client_secret, { payment_method: action.payment_method });
    if (r && r.error) say(String(r.error.message || 'The bank check was not completed.').slice(0, 200));
  }

  function summary(v) {
    const rows = [['Subtotal', money(v.subtotal_minor, v.currency)], v.discount_minor ? ['Discount', '− ' + money(v.discount_minor, v.currency)] : null,
      ['Tax', v.tax_minor === null || v.tax_status === 'undetermined' ? 'Not yet determined' : money(v.tax_minor || 0, v.currency)]].filter(Boolean);
    const dl = el('dl', { class: 'ct-sum' });
    for (const [k, x] of rows) dl.append(el('dt', {}, k), el('dd', {}, x));
    dl.append(el('dt', { class: 'ct-strong' }, v.state === 'paid' ? 'Total paid' : v.tax_status === 'undetermined' ? 'Before tax' : 'Total today'), el('dd', { class: 'ct-strong' }, money(v.amount_minor, v.currency)));
    return panel('Order summary', [el('ul', { class: 'ct-orders' }, ...v.items.map((i) => el('li', {}, el('div', { class: 'pay-line' },
      el('span', {}, i.title, i.quantity > 1 ? ' × ' + i.quantity : ''), el('span', {}, money(i.amount_minor, v.currency)))))), dl,
    v.renewal ? el('p', { class: 'hint' }, 'Then ' + money(v.renewal.amount_minor, v.renewal.currency) + (v.renewal.interval_days >= 360 ? ' each year' : ' each month') + ' until you cancel.') : '']);
  }

  // ---------- the checkout page of one payment ----------
  async function page(id) {
    const host = el('div', { class: 'pay-grid' });
    let timer = null, polls = 0, cardForm = null, asked = false;
    const wallets = new Map();   // Apple Pay and Google Pay made ready for this page: method -> { settled, failed, ready, done }
    const load = async () => { const r = await commerce.get('/pay/intents/' + id); draw(r); return r; };
    const later = () => { clearTimeout(timer); if (polls++ < 8) timer = setTimeout(() => { if (host.isConnected) load(); }, 1500); };
    const act = async (path, body) => {
      const r = await commerce.post('/pay/intents/' + id + path, body);
      if (r.status !== 'OK') { say(r.code === 'COMMERCE_UNAVAILABLE' ? 'We could not hear back. This page shows what Sercle knows; nothing is charged twice.' : words(r)); await load(); return false; }
      draw(r); return true;
    };

    function choose(v) {
      const real = (m) => !!m.client && processors[m.channel] === m.client.type;
      const usable = v.methods.filter((m) => (real(m) || (forms[m.channel] && safe(forms[m.channel]))) && deviceSupports(m.method));
      if (!usable.length) return panel('Payment', [el('p', {}, 'Paying is not open. Nothing can be charged here.')]);
      const consent = v.renewal ? el('input', { type: 'checkbox', id: 'pay-consent' }) : null;
      const agreed = () => {
        if (!consent || consent.checked) return true;
        say(REFUSED.CONSENT_REQUIRED); consent.focus(); return false;
      };
      // PayPal Expanded Checkout: card fields, Apple Pay and Google Pay confirm an order that Commerce made; Commerce then captures it
      const expanded = (m) => real(m) && m.client.type === 'paypal_expanded';
      let open = null;
      const orderFor = (m) => async () => {
        if (open && open.method === m.method) return open.id;
        const r = await commerce.post('/pay/intents/' + id + '/confirm', { method: m.method, token: 'paypal_expanded', idempotencyKey: crypto.randomUUID(), ...(v.renewal ? { consent: { accepted: true, hash: v.renewal.hash } } : {}) });
        const a = r.data && r.data.attempt && r.data.attempt.action;   // Commerce answers { status, data: { …, attempt } }
        if (r.status === 'OK' && a && a.type === 'client_confirm') { open = { id: a.order_id, method: m.method }; return open.id; }
        say(words(r)); throw new Error('order_refused');
      };
      const approved = async () => { open = null; await act('/refresh', {}); };
      const refused = async (e) => { // closing the sheet or a refusal: the open order is given up, nothing was taken
        if (open) { open = null; try { await commerce.post('/pay/intents/' + id + '/cancel', {}); } catch { /* the page asks Commerce next */ } }
        if (e) say('The payment did not go through. Nothing was charged.');
        await load();
      };
      const sdk = (m) => loadPayPal(m.client, { synthetic: commerce.synthetic, standIn: forms[m.channel] });
      // made ready while the page is shown, because their sheets open only directly from the click (paypal-expanded.mjs)
      function prepared(m) {
        let w = wallets.get(m.method);
        if (!w) {
          w = { settled: false, failed: false, ready: null };
          const get = async () => { const paypal = await sdk(m); return m.method === 'apple_pay' ? prepareApplePay(paypal, window) : prepareGooglePay(paypal, await loadGoogle(), m.client.mode); };
          let limit = null;
          const late = new Promise((_, reject) => { limit = setTimeout(() => reject(new Error('wallet_timeout')), WALLET_MS); });
          w.done = Promise.race([get(), late]).then((x) => { w.ready = x; }, () => { w.failed = true; }).then(() => { clearTimeout(limit); w.settled = true; });
          wallets.set(m.method, w);
        }
        return w;
      }
      function expandedWallet(m) {
        const b = button(METHOD[m.method], async () => {   // nothing may be awaited here before the sheet is opened
          if (!agreed()) return;
          const w = prepared(m), flow = { amount: (v.amount_minor / 100).toFixed(2), currency: v.currency, createOrder: orderFor(m), onApproved: approved, onError: refused };
          if (w.failed) { say('The secure payment sheet could not be loaded. Nothing was charged.'); wallets.delete(m.method); await prepared(m).done; return; }   // ready for the next click
          if (!w.ready) { say(METHOD[m.method] + ' is not available on this device. Nothing was charged.'); return; }
          try { if (m.method === 'apple_pay') startApplePay(w.ready, window, flow); else await startGooglePay(w.ready, flow); } catch { say('The secure payment sheet could not be loaded. Nothing was charged.'); }
        }, false, 'btn pay-wallet pay-' + m.method);
        const w = prepared(m);
        if (!w.settled) { b.disabled = true; w.done.then(() => { b.disabled = false; }); }
        return b;
      }
      function expandedCard(slot, m) {
        const box = (id, label) => el('div', { class: 'pay-field' }, el('label', {}, label), el('div', { id, class: 'pay-frame-slot' }));
        slot.replaceChildren(box('pp-card-number', 'Card number'), box('pp-card-expiry', 'Expiry'), box('pp-card-cvv', 'Security code'));
        let fields = null;
        const ready = sdk(m).then((paypal) => { fields = cardFields(paypal, { slots: { number: '#pp-card-number', expiry: '#pp-card-expiry', cvv: '#pp-card-cvv' }, createOrder: orderFor(m), onApproved: approved, onError: refused }); if (!fields) throw new Error('not_eligible'); })
          .catch(() => { slot.replaceChildren(el('p', { class: 'error-box' }, 'The secure card fields could not be loaded. Nothing was charged.')); });
        return { token: async () => { await ready; if (fields) await fields.submit().catch(() => refused(true)); return null; }, close: () => { fields && fields.close(); slot.replaceChildren(); } };
      }
      const pay = (m, token) => act('/confirm', { method: m.method, token, idempotencyKey: crypto.randomUUID(), ...(v.renewal ? { consent: { accepted: true, hash: v.renewal.hash } } : {}) });
      // Stripe's wallets draw their own buttons; the others are ours
      const own = usable.filter((m) => EXPRESS.includes(m.method) && real(m) && m.client.type === 'stripe');
      const express = usable.filter((m) => EXPRESS.includes(m.method) && !own.includes(m)), other = usable.filter((m) => !EXPRESS.includes(m.method));
      const nodes = [];
      if (v.state === 'failed' && v.attempt) nodes.push(el('p', { class: 'error-box', role: 'alert' }, why(v.attempt.decline && v.attempt.decline.code), ' You were not charged. You can try again or pay another way.'));
      if (consent) nodes.push(el('div', { class: 'pay-terms' }, el('p', {}, v.renewal.text), el('label', { for: 'pay-consent', class: 'pay-check' }, consent, el('span', {}, 'I agree to automatic renewal on these terms.'))));
      if (express.length || own.length) {
        const walletHost = own.length ? el('div', { class: 'pay-stripe-wallets' }) : '';
        nodes.push(el('h3', { class: 'pay-sub' }, 'Express checkout'), walletHost, el('div', { class: 'pay-express' }, ...express.map((m) => (expanded(m) && m.method !== 'paypal' ? expandedWallet(m) : button(METHOD[m.method], async () => {
          if (!agreed()) return;
          // PayPal is approved on PayPal's own page: Commerce opens the order and we go there
          if (real(m) && (m.client.type === 'redirect' || expanded(m))) { if (await pay(m, 'paypal_redirect')) leaveFor(); return; }
          const token = await walletSheet(m.channel, m.method, money(v.amount_minor, v.currency));
          if (token) await pay(m, token);
        }, false, 'btn pay-wallet pay-' + m.method)))));
        if (own.length) stripeWallets(walletHost, own, v, agreed, pay);
      }
      if (other.length) {
        const slot = el('div', { class: 'pay-slot' });
        const submit = el('div', {});
        const select = (m) => {
          cardForm && cardForm.close();
          cardForm = expanded(m) ? expandedCard(slot, m) : real(m) && m.client.type === 'stripe' ? stripeField(slot, m, v) : processorForm(slot, m.channel, m.method, money(v.amount_minor, v.currency));
          const form = cardForm;
          submit.replaceChildren(button(v.amount_minor ? 'Pay ' + money(v.amount_minor, v.currency) : 'Save payment method', async () => {
            if (!agreed()) return;
            const token = await form.token();
            if (token) await pay(m, token);
          }, true, 'btn btn-primary pay-now'));
        };
        const tabs = other.length > 1 ? el('div', { class: 'ms-chips', role: 'group', 'aria-label': 'Way to pay' }, ...other.map((m, i) => {
          const b = el('button', { type: 'button', class: 'pill', 'aria-pressed': i ? 'false' : 'true' }, METHOD[m.method]);
          b.addEventListener('click', () => { tabs.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); select(m); });
          return b;
        })) : '';
        nodes.push(el('h3', { class: 'pay-sub' }, express.length || own.length ? 'Or pay with' : METHOD[other[0].method]), tabs, slot, submit);
        select(other[0]);
      }
      if (v.purpose !== 'method' && !v.attempt && !v.discount_minor) {
        const code = el('input', { id: 'pay-code', autocomplete: 'off', maxlength: '24' });
        nodes.push(el('details', { class: 'pay-code' }, el('summary', {}, 'Have a code?'), el('div', { class: 'field' }, el('label', { for: 'pay-code' }, 'Discount code'), code),
          button('Apply', async () => { if (code.value.trim()) await act('/promotion', { code: code.value.trim().toUpperCase() }); })));
      }
      nodes.push(el('p', { class: 'hint' }, 'Card and bank details are typed into the payment processor’s own form. Sercle never sees or stores them.'));
      return panel('Payment', nodes);
    }

    function status(v) {
      const a = v.attempt;
      if (v.state === 'paid') {
        return panel('Payment received', [el('p', { class: 'pay-ok', role: 'status' }, v.purpose === 'method' ? 'Your payment method is saved.' : 'Thank you. Sercle has confirmed your payment.'),
          facts([v.purpose === 'method' ? null : ['Amount', money(v.amount_minor, v.currency)], a && ['Paid with', paidWith(a)], a && ['Date', day(a.at)], v.bill_number && ['Receipt', v.bill_number], a && a.refunded_minor ? ['Refunded', money(a.refunded_minor, v.currency)] : null]),
          el('p', { class: 'acct-actions' }, v.purpose === 'order' || v.purpose === 'group' ? link('purchases', 'Go to Purchases', { class: 'btn btn-primary' }) : link('billing', 'Go to Billing', { class: 'btn btn-primary' }),
            button('Print receipt', async () => print()))]);
      }
      if (v.state === 'tax_unavailable') return panel('This cannot be paid yet', [el('p', { role: 'status' }, 'The tax for this purchase cannot be determined yet. Nothing is charged.'), el('p', { class: 'hint' }, 'Questions: support@sercle.com'), el('p', { class: 'acct-actions' }, link('billing', 'Go to Billing', { class: 'btn btn-primary' }))]);
      if (v.state === 'closed') return panel('This payment is closed', [el('p', {}, 'It cannot be paid any more. Nothing is charged.'), el('p', { class: 'acct-actions' }, link('billing', 'Go to Billing', { class: 'btn btn-primary' }))]);
      if (v.state === 'action_needed') {
        const paypal = a.action && a.action.type === 'redirect', stripe = a.action && a.action.type === 'stripe_action';
        const to = address(a.action);
        return panel(paypal ? 'Approve in PayPal' : 'Your bank asks you to confirm', [el('p', {}, 'Nothing is complete until this step is done.'),
          el('p', { class: 'acct-actions' }, stripe ? button('Continue to your bank', async () => { try { await confirmWithBank(a.action); } catch { say('Your bank’s check could not be opened. Nothing was charged by this step.'); } await act('/refresh', {}); }, true)
            : to ? el('a', { class: 'btn btn-primary', href: to.href }, paypal ? 'Continue to PayPal' : 'Continue to your bank') : '',
          button('I have done this', async () => { await act('/refresh', {}); }),
          button('Cancel and choose another way', async () => { await act('/cancel', {}); }))]);
      }
      // confirming: money may or may not have moved; never offer to pay again
      const bank = a && a.method === 'ach_debit';
      return panel('Waiting for confirmation', [el('p', { role: 'status' }, bank
        ? 'A bank payment takes a few working days. What you bought is given when the bank confirms. You can close this page.'
        : 'Sercle is waiting for the processor to confirm. Please do not pay again: this payment is still open and you will not be charged twice.'),
      el('p', { class: 'acct-actions' }, button('Check again', async () => { polls = 0; await act('/refresh', {}); }), link('billing', 'Go to Billing', { class: 'btn btn-ghost' }))]);
    }

    // where the processor's page for this step is (a local test run has its stand-ins)
    function address(action) {
      if (!action || !action.url) return null;
      if (commerce.synthetic && action.url.startsWith('sandbox://') && config.sandboxPages) return safe(config.sandboxPages + '/' + action.url.slice(10) + '?return=' + encodeURIComponent(location.href));
      return safe(action.url);
    }
    let current = null;
    function leaveFor() {
      const a = current && current.attempt, to = a && a.status === 'requires_action' && a.action && a.action.type === 'redirect' ? address(a.action) : null;
      if (to) location.assign(to.href);
    }

    function draw(r) {
      clearTimeout(timer);
      cardForm && cardForm.close(); cardForm = null;
      if (r.status !== 'OK') { host.replaceChildren(panel('Checkout', [el('p', {}, r.status === 'NOT_AVAILABLE' ? 'Paying is not open yet. Nothing is charged.' : words(r))], { wide: true })); return; }
      const v = r.data, pay = v.state === 'ready' || v.state === 'failed';
      current = v;
      host.replaceChildren(el('div', { class: 'pay-side' }, summary(v)));
      const main = el('div', { class: 'pay-main' });
      host.append(main);
      main.append(pay ? choose(v) : status(v));   // the frame loads once it is in the page
      if (v.state === 'confirming' && !(v.attempt && v.attempt.method === 'ach_debit')) later();
      // back from the processor's page: ask once what happened there
      if (v.state === 'action_needed' && !asked) { asked = true; setTimeout(() => { if (host.isConnected) act('/refresh', {}); }, 0); }
    }

    // read first, draw when the page is in the document (the processor's frames need that): no empty page in between
    const first = await commerce.get('/pay/intents/' + id);
    host.shown = () => draw(first);
    return [...banner(), host];
  }

  // ---------- Billing: the membership, its payment method and its bills ----------
  async function billing(reload) {
    const r = await commerce.get('/pay/billing');
    if (r.status !== 'OK') return [];
    const b = r.data, m = b.membership, pm = b.payment_method, out = [];
    const act = async (path, done) => {
      const x = await commerce.post('/pay/billing/' + path, {});
      if (x.status !== 'OK') { say(words(x)); return null; }
      if (done) say(done);
      return x.data;
    };
    const toPay = (url, label, cls) => { const hit = /\/account\/billing\/(pi_[\w-]{20})$/.exec(url || ''); return hit ? link('billing', label, { class: cls }, hit[1]) : ''; };
    if (b.problem) {
      out.push(el('div', { class: 'error-box pay-problem', role: 'alert' }, el('p', {}, b.problem.needs_you ? 'Your renewal is waiting for you. Open the bill to confirm it, or pay it with another method.' : 'Your renewal payment did not go through.' + (b.problem.next_try_at ? ' We will try again on ' + day(b.problem.next_try_at) + '.' : '')),
        toPay(b.problem.pay_url, 'Pay now', 'btn btn-primary')));
    }
    if (m && m.status !== 'pending') {   // a first bill that nobody has paid is not a membership yet
      out.push(panel('Membership and renewal', [facts([['Plan', m.name], ['Price', money(m.amount_minor, m.currency) + ' per ' + (m.interval === 'year' ? 'year' : 'month')],
        ['Automatic renewal', m.auto_renew ? 'On' : 'Off'], [m.auto_renew ? 'Renews on' : 'Ends on', day(m.period_end)], ['Payment method', pm ? paidWith(pm) : 'None saved']]),
      el('p', { class: 'acct-actions' },
        m.auto_renew ? button('Cancel automatic renewal', async () => {
          if (await confirmDialog({ title: 'Cancel automatic renewal?', body: 'You keep what you have until ' + day(m.period_end) + '. After that nothing more is charged.', confirm: 'Cancel renewal' })
            && await act('cancel-renewal', 'Automatic renewal is off. Nothing more will be charged.')) reload();
        }) : pm && m.status === 'active' ? button('Turn renewal on again', async () => { if (await act('resume-renewal', 'Automatic renewal is on again.')) reload(); }) : '',
        button(pm ? 'Change payment method' : 'Add payment method', async () => {
          const x = await act('method');
          const hit = x && /\/account\/billing\/(pi_[\w-]{20})$/.exec(x.url);
          if (hit) go('billing', hit[1]);
        }))], { wide: true }));
    }
    if (b.bills.length) {
      out.push(panel('Membership bills and receipts', [el('ul', { class: 'list pay-bills' }, ...b.bills.map((x) => el('li', {},
        el('span', {}, el('strong', {}, x.title), el('small', { class: 'meta ms-block' }, [x.number, day(x.at), x.period_end ? 'covers until ' + day(x.period_end) : '', x.last4 ? paidWith(x) : ''].filter(Boolean).join(' · '))),
        el('span', { class: 'meta' }, money(x.amount_minor, x.currency) + ' · ' + ({ paid: 'Paid', open: 'Open', refunded: 'Refunded', failed: 'Not paid' }[x.status] || x.status), ' ', x.status === 'open' ? toPay(x.pay_url, 'Pay', 'btn btn-ghost') : ''))))], { wide: true }));
    }
    return out;
  }

  return { page, billing };
}
