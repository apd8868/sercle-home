// My Sercle ↔ the one cart of Sercle Commerce (SERCLE-COMMERCE-CART-001). Commerce keeps the cart, prices it and checks stock, capacity and
// dates; the page only shows it and sends what the person wants. The address stays in the memory of this page until it is sent with a purchase.
import { el, button, panel, confirmDialog } from './ui.mjs';
import { formatMoney } from './commerce.mjs';
import { ask, chip, meta, date, days, input, words as deliveryWords } from './fulfillment.mjs';
import { licenceFacts, licenceLine, licenceText } from './works.mjs';
import { ownLink } from './creator.mjs';

const PROBLEM = {
  unavailable: 'No longer on sale.', sold_out: 'Sold out.', not_enough_left: 'Fewer pieces are left than you want.', seller_full: 'The maker is full and takes no new orders now.', seller_paused: 'The seller takes no new orders now.',
  not_open: 'Buying this is not open yet.', too_many_at_once: 'This is more than the maker can make at the same time.', already_owned: 'You already own this. It is in your Library.', group_already_accepted: 'You have accepted another workshop for this. Cancel that one first.', group_already_ordered: 'You have already ordered this from another workshop.',
  quote_expired: 'This quote is no longer valid. The seller can send a new version.', payment_in_progress: 'There is already a payment for this. It is open, or the bank is confirming it.',
  terms_changed: 'The licence has changed since you put this in. Read it again before you buy.'
};
const WORDS = {
  ALREADY_OWNED: PROBLEM.already_owned, QUOTE_EXPIRED: PROBLEM.quote_expired, GROUP_ALREADY_ACCEPTED: PROBLEM.group_already_accepted, GROUP_ALREADY_ORDERED: PROBLEM.group_already_ordered, ADDRESS_NOT_QUOTED: 'One of your quotes includes the delivery to another country. Use an address there, or ask the seller for a new version.', PAYMENT_IN_PROGRESS: PROBLEM.payment_in_progress, ITEM_TWICE: 'The same item is in this order twice.',
  CART_CHANGED: 'Something in your cart has changed: a price, a date or what is left. Please look again, then continue.', PURCHASE_OPEN: 'A payment is still open. Finish it, or change the cart.', CART_EMPTY: 'Your cart is empty.', CART_FULL: 'Your cart is full. Please buy or remove something first.',
  TERMS_CHANGED: PROBLEM.terms_changed, TERMS_NOT_ACCEPTED: 'Please read the licences and agree to them first.',
  ADDRESS_REQUIRED: 'Please enter the address for the delivery.', INVALID_ADDRESS: 'Check the address: name, street, town and country are needed.', CART_HAS_PROBLEMS: 'Please change or remove the items that cannot be bought now.', CHECKOUT_NOT_OPEN: 'Buying is not open yet.', CHECKOUT_CLOSED: 'Buying is not open yet.',
  IDEMPOTENCY_CONFLICT: 'Your cart was changed in another window. Please look again, then continue.', INVALID_QUANTITY: 'This number of pieces is not possible.', OWN_LISTING: 'This is your own item.', UNKNOWN_LISTING: 'This item is no longer on sale.', UNKNOWN_LINE: 'This item is no longer in your cart.', INVALID_NOTE: 'This wish is too long.', MIXED_CURRENCY: 'The items have different currencies. Please buy them separately.',
  SOLD_OUT: PROBLEM.sold_out, NOT_ENOUGH_LEFT: PROBLEM.not_enough_left, SELLER_FULL: PROBLEM.seller_full, SELLER_PAUSED: PROBLEM.seller_paused, UNAVAILABLE: PROBLEM.unavailable, NOT_OPEN: PROBLEM.not_open, TOO_MANY_AT_ONCE: PROBLEM.too_many_at_once
};
const words = (r) => WORDS[r && r.code] || deliveryWords(r);
const pieces = (n) => n + (n === 1 ? ' item' : ' items');
const range = (a, b) => (!b ? null : a && a.slice(0, 10) !== b.slice(0, 10) ? date(a) + ' – ' + date(b) : 'by ' + date(b));
const FIELDS = [['name', 'Full name', 'name', 120, true], ['line1', 'Street and number', 'address-line1', 120, true], ['line2', 'Apartment, floor (optional)', 'address-line2', 120], ['city', 'Town or city', 'address-level2', 80, true], ['region', 'State or region', 'address-level1', 60], ['postal', 'Postcode', 'postal-code', 20], ['country', 'Country, two letters (for example US)', 'country', 2, true]];

export function createCart({ commerce, say, payPage, placeName, link }) {
  let count = null, address = {}, review = null, agreed = null, onCount = () => {}; const keys = { body: null, key: null };
  const seen = (d) => { count = d.count; onCount(count); return d; };
  const sum = (rows) => el('dl', { class: 'ct-sum' }, ...rows.filter(Boolean).flatMap(([k, v, strong]) => [el('dt', strong ? { class: 'ct-strong' } : {}, k), el('dd', strong ? { class: 'ct-strong' } : {}, v)]));
  const banner = () => (commerce.synthetic ? [el('p', { class: 'ms-synthetic', role: 'note' }, 'Synthetic test cart. Not real: no real people, goods or payments.')] : []);
  const addressLine = (a) => [a.name, a.line1, a.line2, [a.postal, a.city].filter(Boolean).join(' '), a.region, a.country].filter(Boolean).join(', ');

  /** Reads the number of items for the sign in the page header; null = there is no cart (Commerce is off or does not sell yet). */
  async function load() { const r = await commerce.get('/cart'); if (r.status === 'OK') seen(r.data); else { count = null; onCount(null); } return count; }

  async function page() {
    const r = await commerce.get('/cart');
    const calm = r.status === 'NOT_AVAILABLE' || r.code === 'COMMERCE_UNAVAILABLE';   // ORDER 060: unreachable or not for this person → no error
    if (r.status !== 'OK') return [panel('Cart', [el('p', calm ? {} : { class: 'error-box', role: 'alert' }, calm ? 'The cart is not available yet.' : 'Your cart is not available right now. Nothing was changed. Please try again later.')], { wide: true })];
    const host = el('div', { class: 'ff-page ct-page' }); let busy = false, data = null;
    const fill = (d) => { data = seen(d); if (!d.open) review = null; host.replaceChildren(...banner(), ...draw(d).flat().filter(Boolean)); };
    const reload = async () => { const n = await commerce.get('/cart'); if (n.status === 'OK') fill(n.data); return n.status === 'OK'; };
    // one change at a time: each answer is the whole cart, so an older answer can never hide a newer one
    const change = async (path, body, message) => {
      if (busy) return false; busy = true; host.setAttribute('aria-busy', 'true'); keys.body = null;
      try { const x = await commerce.post('/cart' + path, body); if (x.status === 'OK') { fill(x.data); if (message) say(message); return true; } say(words(x)); await reload(); return false; } finally { busy = false; host.removeAttribute('aria-busy'); }
    };
    // a change made on another device is shown when the person comes back to this page
    const back = async () => { if (!host.isConnected) { document.removeEventListener('visibilitychange', back); return; } if (document.visibilityState === 'visible' && !busy && !host.contains(document.activeElement?.closest?.('input,textarea')) && !document.querySelector('dialog[open]')) await reload(); };
    document.addEventListener('visibilitychange', back);

    function line(x, saved) {
      const at = '/lines/' + x.id;
      const step = (n, sign, label) => { const b = button(sign, async () => { if (await change(at, { quantity: n })) host.querySelector('[data-line="' + x.id + '"] .ct-n')?.focus(); }, false, 'ct-step'); b.setAttribute('aria-label', label + ': ' + x.title); return b; };
      const less = step(x.quantity - 1, '−', 'One less'), more = step(x.quantity + 1, '+', 'One more'); less.disabled = x.quantity <= 1; more.disabled = x.maxQuantity !== null && x.maxQuantity !== undefined && x.quantity >= x.maxQuantity;
      const when = range(x.deliverFrom, x.deliverBy), small = (t, f) => { const b = button(t, f, false, 'ct-text'); b.setAttribute('aria-label', t + ': ' + x.title); return b; };
      return el('li', { class: 'ct-line' + (x.problem ? ' ct-bad' : ''), 'data-line': x.id },
        el('div', { class: 'ct-main' }, el('div', { class: 'ct-t' }, el('strong', {}, x.title), meta([x.typeName, 'on ' + placeName(x.platform), saved ? x.seller : null].filter(Boolean).join(' · ')),
          x.note ? meta('Your wish: “' + x.note + '”') : ''), el('div', { class: 'ct-p' }, el('strong', {}, formatMoney(x.amount)), x.quantity > 1 ? meta(formatMoney(x.unitPrice) + ' each') : '')),
        x.problem ? el('p', { class: 'ff-why ff-nowhy' }, PROBLEM[x.problem] || 'This cannot be bought now.', x.problem === 'not_enough_left' && x.maxQuantity ? ' ' : '', x.problem === 'not_enough_left' && x.maxQuantity ? button('Take ' + x.maxQuantity, () => change(at, { quantity: x.maxQuantity }), false, 'ct-text') : '', x.payUrl && payPage(x.payUrl) ? el('a', { class: 'ct-text', href: payPage(x.payUrl) }, ' Continue to payment') : '') : '',
        x.was ? el('p', { class: 'ct-info' }, 'The price has changed: it was ' + formatMoney(x.was) + '.') : '',
        !x.problem && x.left ? el('p', { class: 'ct-info' }, 'Only ' + x.left + ' left.') : '',
        x.licence && !x.madeToOrder ? el('details', { class: 'qt-old lw-inline' }, el('summary', {}, licenceLine(x.licence)), licenceFacts(x.licence, ownLink(x.licence.termsPage, x.platform)), licenceText(commerce, x.licence.baseText)) : '', x.problem === 'terms_changed' && !saved ? el('p', { class: 'acct-actions' }, button('I have read the new licence', () => change(at, { terms: x.licence.hash }, 'Saved.'))) : '',
        saved || x.problem ? '' : x.madeToOrder ? el('p', { class: 'ct-info' }, 'Made for you: about ' + days(x.makeDays) + ' of work' + (x.queueDays ? ', after ' + days(x.queueDays) + ' of waiting for a free place' : '') + '.') : '',
        saved || x.problem ? '' : when ? el('p', { class: 'ct-info' }, 'Expected ', el('strong', {}, when), x.delivery && x.delivery.amountMinor ? ' · delivery ' + formatMoney(x.delivery) : x.delivery ? ' · delivery included' : '') : el('p', { class: 'ct-info' }, 'In your Library right after the payment.'),
        el('div', { class: 'ct-do' }, saved || x.maxQuantity === 1 && x.quantity === 1 ? '' : el('div', { class: 'ct-q', role: 'group', 'aria-label': 'Quantity of ' + x.title }, less, el('span', { class: 'ct-n', tabindex: '-1', 'aria-live': 'polite' }, String(x.quantity)), more),
          x.quoteId ? link('quotes', 'See the quote', { class: 'ct-text ct-link' }, x.quoteId) : !saved && x.madeToOrder ? small(x.note ? 'Change your wish' : 'Add a wish', async () => { const v = await ask({ title: 'Your wish for the maker', body: 'For example a colour, a size or a name. The maker reads it with the order.', fields: [{ name: 'note', label: 'Your wish', type: 'textarea', value: x.note || '', max: '500' }], confirm: 'Save' }); if (v) await change(at, { note: v.note || null }, 'Saved.'); }) : '',
          small(saved ? 'Move to cart' : 'Save for later', () => change(at, { saved: !saved }, saved ? 'Moved to your cart.' : 'Saved for later.')), small('Remove', () => change(at + '/remove', {}, 'Removed.'))));
    }
    const group = (g) => panel(g.seller, [el('ul', { class: 'ct-lines' }, ...g.lines.map((x) => line(x))), sum([['Goods', formatMoney(g.goods)], g.deliverBy ? ['Delivery', g.delivery.amountMinor ? formatMoney(g.delivery) : 'included'] : null, ['From this seller', formatMoney(g.total), true]])], { wide: true, hint: g.deliverBy ? 'Expected ' + range(g.deliverFrom, g.deliverBy) : 'Digital' });
    const savedPanel = (d) => (d.saved.length ? panel('Saved for later', [el('ul', { class: 'ct-lines' }, ...d.saved.map((x) => line(x, true)))], { wide: true, hint: 'Not part of this purchase. Prices and pieces are not held.' }) : '');

    function addressPanel(known) {
      if (known && !Object.values(address).some(Boolean)) address = { ...known };   // where the last order of this person goes; it can be changed here
      const ctl = {}, form = el('div', { class: 'ct-address' }, ...FIELDS.map(([k, label, auto, max, need]) => { const i = input({ id: 'ct-' + k, value: address[k] || '', max: String(max) }); i.setAttribute('autocomplete', 'shipping ' + auto); if (need) i.setAttribute('aria-required', 'true'); i.addEventListener('input', () => { address[k] = i.value; }); ctl[k] = i; return el('div', { class: 'field ct-f-' + k }, el('label', { for: 'ct-' + k }, label), i); }));
      return { node: panel('Where should it go?', [form], { wide: true, hint: 'One address for this purchase. Only the sellers of these items see it, until they have delivered.' }),
        value: () => { const a = Object.fromEntries(FIELDS.map(([k]) => [k, (address[k] || '').trim()]).filter(([, v]) => v)); if (a.country) a.country = a.country.toUpperCase(); const miss = FIELDS.find(([k, , , , need]) => need && !a[k]); if (miss) { say('Please fill in: ' + miss[1] + '.'); ctl[miss[0]].focus(); return null; } if (!/^[A-Z]{2}$/.test(a.country)) { say('The country is two letters, for example US or DE.'); ctl.country.focus(); return null; } return a; } };
    }

    // what is asked for exactly once has one key; the key changes when the cart or the address changes
    const licences = (d) => [...new Set(d.groups.flatMap((g) => g.lines).filter((x) => x.licence).map((x) => x.licence.hash))];
    async function next(form) {
      if (licences(data).length && agreed !== licences(data).join()) { say(WORDS.TERMS_NOT_ACCEPTED); host.querySelector('#ct-terms')?.focus(); return; }
      const shipTo = form ? form.value() : null; if (form && !shipTo) return; if (busy) return; busy = true;
      try {
        const body = { shipTo, expect: data.totals.total.amountMinor, terms: licences(data) }, same = JSON.stringify([body, data.groups.map((g) => g.lines.map((x) => [x.id, x.quantity, x.note]))]);
        if (keys.body !== same) { keys.body = same; keys.key = 'cart-' + crypto.randomUUID(); }
        const r = await commerce.post('/cart/checkout', { ...body, idempotencyKey: keys.key });
        if (r.status !== 'OK') { say(words(r)); if (r.code !== 'COMMERCE_UNAVAILABLE') { keys.body = null; await reload(); } return; }
        review = { id: r.data.id, shipTo }; say(''); await reload(); if (data.open) { window.scrollTo(0, 0); host.querySelector('h2')?.setAttribute('tabindex', '-1'); host.querySelector('h2')?.focus(); }
      } finally { busy = false; }
    }

    // the last look before the payment: the exact tax and the final total, one line per seller
    function summary(p) {
      const url = payPage(p.payUrl), mine = review && review.id === p.id ? review.shipTo : null, many = p.orders.length > 1;
      return [panel('Check and pay', [el('ul', { class: 'ct-orders' }, ...p.orders.map((o) => el('li', {}, el('div', {}, el('strong', {}, o.seller), meta(o.deliverBy ? 'Expected ' + range(o.deliverFrom, o.deliverBy) : 'In your Library right after the payment')), el('div', { class: 'ct-p' }, el('strong', {}, formatMoney(o.total)), o.delivery && o.delivery.amountMinor ? meta('with ' + formatMoney(o.delivery) + ' delivery') : '')))),
        mine ? el('p', { class: 'ct-info' }, 'Goes to ' + addressLine(mine)) : '',
        sum([['Goods', formatMoney(p.goods)], ['Delivery', p.delivery.amountMinor ? formatMoney(p.delivery) : 'included'], p.discount && p.discount.amountMinor ? ['Discount', '− ' + formatMoney(p.discount)] : null, ['Tax', p.tax ? formatMoney(p.tax) : 'shown on the payment page'], ['Total', formatMoney(p.total), true]]),
        el('p', { class: 'acct-actions' }, url ? el('a', { class: 'btn btn-primary', href: url }, 'Pay ' + formatMoney(p.total)) : el('span', { class: 'hint' }, { canceling: 'The payment page is being closed…', processing: 'Your payment is being confirmed. There is nothing more to do.' }[p.status] || 'The payment page is being prepared…'),
          p.status !== 'awaiting-payment' ? '' : button('Change the cart', async () => { const x = await commerce.post('/cart/purchases/' + p.id + '/cancel', {}); keys.body = null; if (x.status !== 'OK') say(words(x)); await reload(); })),
        el('p', { class: 'hint' }, 'You pay once' + (many ? ', also when ' + p.orders.length + ' sellers send separately' : '') + '. Nothing is ordered before the payment is confirmed.')], { wide: true })];
    }
    // the licences of the digital things: agreed to here, for exactly these terms
    function agree(d) { const all = licences(d), i = el('input', { type: 'checkbox', id: 'ct-terms' }); i.checked = agreed === all.join(); i.addEventListener('change', () => { agreed = i.checked ? all.join() : null; }); return el('label', { class: 'ff-check lw-check', for: 'ct-terms' }, i, ' ', all.length === 1 ? 'I have read the licence and its licence text, and I agree.' : 'I have read the ' + all.length + ' licences and their licence text, and I agree.'); }
    let poll = 0;
    function draw(d) {
      clearTimeout(poll);
      if (d.open) { if (!d.open.payUrl) poll = setTimeout(() => { if (host.isConnected) reload(); }, 1500); return [...summary(d.open), savedPanel(d)]; }
      if (!d.groups.length) return [panel('Your cart is empty', [el('p', {}, 'Put things from any Sercle platform in here and pay for all of them at once.')], { wide: true }), savedPanel(d)];
      const form = d.needsAddress ? addressPanel(d.address) : null, t = d.totals, bad = d.problems.length > 0 || d.groups.some((g) => g.lines.some((x) => x.problem)), sellers = d.groups.length, go = button('Continue', () => next(form), true); if (bad) go.disabled = true;
      return [...d.groups.map(group), form && !bad ? form.node : '', panel('Total', [sum([['Goods', formatMoney(t.goods)], ['Delivery', t.delivery.amountMinor ? formatMoney(t.delivery) : 'included'], t.discount && t.discount.amountMinor ? ['Discount', '− ' + formatMoney(t.discount)] : null, ['Tax', t.tax ? formatMoney(t.tax) : 'at the next step'], [t.tax ? 'Total' : 'Total before tax', formatMoney(t.total), true]]),
        bad ? el('p', { class: 'ff-why ff-nowhy' }, WORDS[(d.problems.find((c) => !PROBLEM[String(c).toLowerCase()]) || '').toString().toUpperCase()] || WORDS.CART_HAS_PROBLEMS) : '', bad || !licences(d).length ? '' : agree(d), el('p', { class: 'acct-actions' }, go), el('p', { class: 'hint' }, 'Next you see the final total. Nothing is ordered yet.')], { wide: true, hint: pieces(d.count) + (sellers > 1 ? ' from ' + sellers + ' sellers, one payment' : '') }), savedPanel(d)];
    }
    fill(r.data); return [host];
  }
  return { load, page, get count() { return count; }, set onCount(f) { onCount = f; f(count); } };
}
