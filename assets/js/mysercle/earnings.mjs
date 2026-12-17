// My Sercle ↔ earnings, fees and shared income of Sercle Commerce (SERCLE-COMMERCE-PROFITABILITY-001). For sellers (Seller Center) and creators (Creator Center).
// Commerce keeps the record of every sale and calculates every amount; the page only shows it. What stands here is what was earned: it is not a bank account at Sercle.
import { el, button, panel, facts, confirmDialog } from './ui.mjs';
import { formatMoney } from './commerce.mjs';
import { ask, chip, meta, date, input } from './fulfillment.mjs';
import { cents } from './quotes.mjs';

const WORDS = {
  UNKNOWN_CODE: 'This code is not valid. Ask the person who sent it for a new one.', SHARE_CHANGED: 'The share has changed. Please look at it again.', OWN_WORK: 'This is your own work. Send the code to your partner.', ALREADY_IN_IT: 'You already have a share in this work.',
  AGREEMENT_RUNNING: 'There is already an agreement for this work. End it first; everybody in it has to agree.', ONLY_DIGITAL_WORKS: 'Income can be shared for works that are sold as files.', INVALID_SHARE: 'Check the shares: each needs a name and a percentage, and something has to stay with you.',
  SHARES_TOO_HIGH: 'At least 1% has to stay with you.', AGREEMENT_NOT_RUNNING: 'This agreement has already ended.',
  NOT_YOUR_LISTING: 'This work is not on sale in your name.', UNKNOWN_SPLIT: 'This agreement was not found.', SIGN_IN_NOT_FRESH: 'For your safety, please sign out, sign in again, and then change the account.', NEW_ACCOUNT: 'The account was changed lately. Payouts to it open after 3 days.', NOT_VERIFIED: 'Your identity has to be confirmed by the payout provider first.', NO_ACCOUNT: 'Add a payout account first.', BELOW_MINIMUM: 'This is below the smallest payout. It stays yours and counts towards the next one.', AMOUNT_NOT_AVAILABLE: 'This amount is not ready to be paid out.', METHOD_NOT_AVAILABLE: 'This way of paying out is not available yet.', QUOTE_EXPIRED: 'These figures are old. Please start again.', TERMS_CHANGED: 'Something changed. Please look at the figures again.', SUSPENDED: 'Payouts are on hold for this account. Write to support@sercle.com.',
  INVALID_PERIOD: 'Check the dates.', INVALID_FILTER: 'This filter is not possible.', INVALID_AMOUNT: 'Check the price.', SESSION_INVALID: 'Your session has ended. Please reload the page and sign in again.'
};
const words = (r) => WORDS[r && r.code] || 'This did not work. Nothing was changed. Please try again.';
const pct = (bps) => Number((bps / 100).toFixed(2)) + '%', TONE = { disputed: 'ask', available: 'ok', settled: 'ok', closed: 'off' };
const minus = (m) => (m && m.amountMinor ? formatMoney({ ...m, amountMinor: -m.amountMinor }) : null), some = (m) => !!(m && m.amountMinor);
const METHOD_NAME = { card: 'Card', apple_pay: 'Apple Pay', google_pay: 'Google Pay', paypal: 'PayPal', ach_debit: 'Bank debit' };
const HOW = { asked: 'You asked', weekly: 'Weekly', monthly: 'Monthly', admin: 'Settlement run' };
/** Under a price field: what is likely to stay with the seller, for each way the buyer may pay. Estimates only. */
export function feeHint(commerce, read) {
  const node = el('div', { class: 'ea-hint', 'aria-live': 'polite' });
  let timer = 0, turn = 0;
  const update = () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const q = read(), mine = ++turn;
      if (!q || !q.price) { node.replaceChildren(); return; }
      const r = await commerce.get('/earnings/fees?' + new URLSearchParams({ kind: q.kind, platform: q.platform || 'sercle', price: q.price, delivery: q.delivery || 0 }));
      if (mine !== turn) return;
      const x = r.status === 'OK' && r.data.example;
      if (!x) { node.replaceChildren(); return; }
      node.replaceChildren(el('p', { class: 'meta' }, 'Estimated, before tax. Sercle commission ' + Number((x.commissionBps / 100).toFixed(2)) + '% (' + formatMoney(x.commission) + '). The payment fee depends on how the buyer pays:'),
        el('ul', { class: 'ff-mini' }, ...x.byMethod.map((m) => el('li', {}, m.label + ': fee about ' + formatMoney(m.fee) + ', you receive about ' + formatMoney(m.net)))),
        el('p', { class: 'meta' }, 'Tax is not calculated yet. A payout may carry a charge of its own; you see it before you say yes.'));
    }, 350);
  };
  return { node, update };
}
const SPLIT = { waiting: ['Waits for everybody to agree', 'ask'], active: ['Active', 'ok'], ended: ['Ended', 'off'] };

export function createEarnings({ commerce, say, link, placeName }) {
  const banner = () => (commerce.synthetic ? [el('p', { class: 'ms-synthetic', role: 'note' }, 'Synthetic test sales. Not real: no real people, payments or settlements.')] : []);
  const failed = (title, r) => [panel(title, [el('p', r.status === 'NOT_AVAILABLE' ? {} : { class: 'error-box', role: 'alert' }, r.status === 'NOT_AVAILABLE' ? 'Not available yet.' : 'This information is not available right now. Please try again later.')], { wide: true })];
  const sum = (rows) => el('dl', { class: 'ct-sum ea-sum' }, ...rows.filter(Boolean).flatMap(([k, v, strong]) => [el('dt', strong ? { class: 'ct-strong' } : {}, k), el('dd', strong ? { class: 'ct-strong' } : {}, v)]));
  const tile = (label, value, note) => el('li', { class: 'ea-tile' }, el('span', { class: 'meta' }, label), el('strong', {}, value), note ? meta(note) : '');
  function save(name, text) { const u = URL.createObjectURL(new Blob(['﻿', text], { type: 'text/csv' })), a = el('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); }

  // ---------- what one sale brought ----------
  const made = (r) => sum([[r.type === 'share' ? 'Your share of the sale, ' + pct(r.shareBps) : r.type === 'delivery' ? 'Delivery paid by the buyer' : r.quantity > 1 ? 'Sale, ' + r.quantity + ' pieces' : 'Sale', formatMoney(r.gross)],
    r.type === 'item' && ['Sercle commission, ' + pct(r.commissionBps) + (r.commissionBps < r.standardBps ? ' instead of ' + pct(r.standardBps) : ''), minus(r.commission) || formatMoney(r.commission)], some(r.fee) && ['Payment fee', minus(r.fee)], some(r.shipping) && ['Labels and pickups', minus(r.shipping)], some(r.refunded) && ['Refunded to the buyer', minus(r.refunded)], some(r.disputed) && ['Lost in a dispute', minus(r.disputed)], some(r.partners) && ['To partners', minus(r.partners)], ['You earn', formatMoney(r.net), true]]);
  const sale = (r) => el('li', {}, el('details', { class: 'qt-old ea-sale' }, el('summary', {}, el('span', { class: 'ea-t' }, el('strong', {}, r.title), meta([date(r.at, true), r.type === 'delivery' ? 'delivery' : r.className, placeName(r.platform)].filter(Boolean).join(' · '))), el('span', { class: 'ea-v' }, el('strong', {}, formatMoney(r.net)), chip(r.stateName, TONE[r.state]))),
    made(r),
    r.charges && r.charges.length ? el('ul', { class: 'ff-mini ea-charges' }, ...r.charges.map((c) => el('li', {}, c.what + ': ' + (c.state === 'pending' ? 'pending' : formatMoney(c.amount)) + ' · to ' + c.paidTo + ' · paid by ' + c.borneBy + ' · ' + c.reason))) : '',
    r.payment ? meta('Buyer paid by ' + (METHOD_NAME[r.payment.method] || r.payment.method) + ' · processed by ' + r.payment.processor + ' · fee ' + (r.payment.feeState === 'pending' ? 'not yet confirmed' : 'confirmed')) : '',
    meta(['Order ' + r.orderId, r.state === 'waiting' ? 'ready from ' + date(r.readyAt, true) : null, r.rateVersion ? 'rate version ' + r.rateVersion : null].filter(Boolean).join(' · ')), r.type === 'item' ? meta('The commission was fixed when the order was made. Nothing is taken from delivery and sales tax.') : ''));

  async function earnings() {
    const at = new URLSearchParams(location.search), f = { order: at.get('order') || '' }, po = await commerce.get('/earnings/payouts'), [r, st, mo] = await Promise.all([commerce.get('/earnings' + (f.order ? '?order=' + encodeURIComponent(f.order) : '')), commerce.get('/earnings/settlements'), commerce.get('/earnings/months')]); if (r.status !== 'OK') return failed('Earnings', r);
    const first = r.data, query = (more = {}) => new URLSearchParams(Object.entries({ ...f, ...more }).filter(([, v]) => v !== '' && v !== null && v !== undefined)).toString(), now = (id) => first.states.find((s) => s.id === id).amount;
    const standing = panel('Where your earnings stand', [el('ul', { class: 'ea-tiles' }, tile('Ready to settle', formatMoney(now('available'))), tile('In the waiting time', formatMoney(now('waiting')), first.terms.waitDays + ' days after the sale'), tile('Not delivered yet', formatMoney(now('confirm'))), tile('In dispute', formatMoney(now('disputed'))), some(now('sending')) ? tile('Settlement on its way', formatMoney(now('sending'))) : '', tile('Settled', formatMoney(first.settled), 'test, no money moved')),
      el('p', { class: 'hint' }, 'This is what you have earned, not a bank account at Sercle. Payouts are not open yet: they will go through a licensed payment provider.')], { wide: true });
    const list = el('div'), more = el('p', { class: 'acct-actions' }), total = el('div');
    const draw = (d, add) => {
      const s = d.sums; if (!add) total.replaceChildren(sum([some(s.goods) && ['Sales', formatMoney(s.goods)], some(s.delivery) && ['Delivery paid by buyers', formatMoney(s.delivery)], some(s.shares) && ['Shares in works of others', formatMoney(s.shares)], some(s.commission) && ['Sercle commission', minus(s.commission)], some(s.fees) && ['Payment fees', minus(s.fees)], some(s.shipping) && ['Labels and pickups', minus(s.shipping)], some(s.refunds) && ['Refunds', minus(s.refunds)], some(s.disputes) && ['Lost in disputes', minus(s.disputes)], some(s.partners) && ['To partners', minus(s.partners)], ['You earn', formatMoney(s.net), true]]));
      const ul = add ? list.querySelector('ul') : el('ul', { class: 'ff-rows' }); ul.append(...d.rows.map(sale)); if (!add) list.replaceChildren(d.rows.length ? ul : el('p', { class: 'empty' }, 'No sales for this choice.'));
      more.replaceChildren(d.next === null ? '' : button('Show more', async () => { const n = await commerce.get('/earnings?' + query({ cursor: d.next })); if (n.status === 'OK') draw(n.data, true); else say(words(n)); }));
    };
    const again = async () => { const n = await commerce.get('/earnings?' + query()); if (n.status !== 'OK') { say(words(n)); return; } draw(n.data); };
    const ctl = (id, label, type, options) => { const c = input({ id: 'ea-' + id, type, options, value: f[id] || '' }); c.addEventListener('change', () => { f[id] = c.value.trim(); again(); }); return el('div', { class: 'field' }, el('label', { for: 'ea-' + id }, label), c); };
    const filters = el('details', { class: 'qt-old' }, el('summary', {}, 'Choose time, kind or order'), el('div', { class: 'qt-form qt-grid' }, ctl('from', 'From', 'date'), ctl('to', 'To', 'date'), ctl('class', 'Kind of goods', 'select', [['', 'All'], ...first.classes.map((c) => [c.id, c.name])]), ctl('state', 'State', 'select', [['', 'All'], ...first.states.map((s) => [s.id, s.name])]), ctl('order', 'Order number', 'text'))); if (f.order) filters.open = true;
    draw(first);
    const settled = st.status === 'OK' && st.data.settlements.length ? panel('Settlements', [el('ul', { class: 'ff-rows' }, ...st.data.settlements.map((s) => el('li', { class: 'ff-row' }, el('div', { class: 'ff-row-t' }, el('strong', {}, formatMoney(s.amount)), meta(date(s.at, true) + ' · ' + s.sales + (s.sales === 1 ? ' entry' : ' entries')), s.reason ? meta(s.reason + ' The amount is ready again.') : ''), el('div', { class: 'ff-row-s' }, chip({ sending: 'On its way', sent: 'On its way', settled: 'Done', failed: 'Failed' }[s.state] || s.state, { settled: 'ok', failed: 'ask' }[s.state])))))], { wide: true, hint: 'Test only. No money was moved.' }) : '';
    const months = mo.status === 'OK' && mo.data.months.length ? panel('Month by month', [el('div', { class: 'ms-table-wrap' }, el('table', { class: 'ms-table' }, el('thead', {}, el('tr', {}, ...['Month', 'Sales', 'Refunds, disputes', 'Commission', 'Payment fees', 'You earn'].map((h) => el('th', { scope: 'col' }, h)))), el('tbody', {}, ...mo.data.months.map((m) => el('tr', {}, ...[['Month', m.month], ['Sales', formatMoney({ ...m.goods, amountMinor: m.goods.amountMinor + m.delivery.amountMinor + m.shares.amountMinor })], ['Refunds, disputes', formatMoney({ ...m.refunds, amountMinor: m.refunds.amountMinor + m.disputes.amountMinor })], ['Commission', formatMoney(m.commission)], ['Payment fees', formatMoney(m.fees)], ['You earn', formatMoney(m.net)]].map(([h, v]) => el('td', { 'data-label': h }, v)))))))], { wide: true, hint: 'By the month of the sale. A later refund changes the month of its sale.' }) : '';
    return [...banner(), standing, po.status === 'OK' ? payouts(po.data) : '', panel('Sales', [total, filters, list, more, el('p', { class: 'acct-actions' }, button('Save as file (CSV)', async () => { const x = await commerce.get('/earnings/export?' + query()); if (x.status !== 'OK') { say(words(x)); return; } save(x.data.name, x.data.csv); say('Saved.'); }), link('seller', 'Fees before a sale', { class: 'btn btn-ghost' }, 'fees'))], { wide: true, hint: 'Tap a sale to see how its amount was made.' }), settled, months].filter(Boolean);
  }

  // ---------- payouts: the person's own, and only on their yes ----------
  function payouts(first) {
    const host = el('div');
    const fill = (d) => {
      const why = d.blocked && words({ code: d.blocked.toUpperCase() });
      const act = async (path, body, done) => { const x = await commerce.post('/earnings/payouts' + path, body); if (x.status !== 'OK') return words(x); fill(x.data); if (done) say(done); return null; };
      const change = async () => {
        if (!(await confirmDialog({ title: d.account ? 'Change the payout account?' : 'Add a payout account?', body: 'Here a fictitious test account is made. With a real payout provider you would type your bank details into their own form; Sercle never receives them. Nothing is paid to a new account for 3 days.', confirm: 'Continue' }))) return;
        const p = await act('/account', { token: 'test_bank_' + crypto.randomUUID().slice(0, 8) }, 'Saved.'); if (p) say(p);
      };
      const payNow = () => ask({ title: 'Pay out', body: 'Ready: ' + formatMoney(d.available) + '. The next step shows the charges before anything is sent.', fields: [{ name: 'amount', label: 'Amount in US dollars', value: (d.available.amountMinor / 100).toFixed(2), required: true, max: '12' }], confirm: 'Show the figures', send: async (v) => {
        const n = cents(v.amount); if (!n) return WORDS.INVALID_AMOUNT;
        const x = await commerce.post('/earnings/payouts/quote', { amountMinor: n }); if (x.status !== 'OK') return words(x);
        const q = x.data;
        setTimeout(async () => {
          const yes = await confirmDialog({ title: 'Send this payout?', body: 'Amount ' + formatMoney(q.amount) + '. Method: standard bank transfer to ' + q.account.bank + ' ····' + q.account.last4 + '. Payout charge ' + formatMoney(q.fee) + '. Currency conversion ' + formatMoney(q.conversionFee) + '. You receive ' + formatMoney(q.receive) + '. Arrives: ' + q.arrives + '. Test only: no money moves.', confirm: 'Yes, send it' });
          if (yes) { const p = await act('/confirm', { quoteId: q.quoteId }, 'Asked for. This is a test: no money moves.'); if (p) say(p); }
        }, 0);
        return null;
      } });
      const mode = input({ id: 'ea-schedule', type: 'select', options: [['manual', 'Only when I ask'], ['weekly', 'Every week, automatically'], ['monthly', 'Every month, automatically']], value: d.schedule });
      mode.addEventListener('change', async () => {
        const m = mode.value;
        if (m !== 'manual' && !(await confirmDialog({ title: 'Pay out automatically?', body: 'Everything that is ready, when it is at least ' + formatMoney(d.minimum) + ', is sent ' + (m === 'weekly' ? 'every week' : 'every month') + ' to your payout account by standard bank transfer. You can change this at any time.', confirm: 'Yes' }))) { mode.value = d.schedule; return; }
        const p = await act('/schedule', { mode: m, accept: true }, 'Saved.'); if (p) say(p);
      });
      host.replaceChildren(panel('Payouts', [
        el('ul', { class: 'ea-tiles' }, tile('Ready to pay out', formatMoney(d.available), 'at least ' + formatMoney(d.minimum) + ' a time; less stays yours'), tile('Payout account', d.account ? '····' + d.account.last4 : 'None', d.account ? d.account.bank + (d.account.waiting ? ', usable from ' + date(d.account.usableFrom, true) : '') : 'Sercle never stores bank account numbers')),
        why && d.available.amountMinor ? el('p', { class: 'hint' }, why) : '',
        el('div', { class: 'field' }, el('label', { for: 'ea-schedule' }, 'When to pay out'), mode),
        el('p', { class: 'acct-actions' }, !d.blocked && d.available.amountMinor >= d.minimum.amountMinor ? button('Pay out…', payNow, true) : '', button(d.account ? 'Change payout account' : 'Add a payout account', change)),
        el('p', { class: 'hint' }, 'Standard bank transfer only for now. PayPal, instant and international payouts are not available yet. Test build: no money moves.'),
        d.history.length ? el('ul', { class: 'ff-rows' }, ...d.history.map((h) => el('li', { class: 'ff-row' }, el('div', { class: 'ff-row-t' }, el('strong', {}, formatMoney(h.amount)), meta([date(h.at, true), HOW[h.asked], h.last4 ? '····' + h.last4 : null, 'charge ' + formatMoney(h.fee), h.reason].filter(Boolean).join(' · '))), chip(h.state === 'settled' ? 'Done (test)' : h.state === 'failed' ? 'Failed' : 'On its way', h.state === 'settled' ? 'ok' : h.state === 'failed' ? 'ask' : 'off')))) : '',
        el('p', { class: 'hint' }, 'Tax documents: none yet. The payout provider issues them once real payouts exist.')], { wide: true }));
    };
    fill(first);
    return host;
  }

  // ---------- before a sale ----------
  const example = (x) => sum([['Price', formatMoney(x.price)], some(x.delivery) && ['Delivery paid by the buyer', formatMoney(x.delivery)], ['Sercle commission, ' + pct(x.commissionBps), minus(x.commission) || formatMoney(x.commission)], ['Payment fee, about', minus(x.paymentFee)], ['You earn, about', formatMoney(x.net), true]]);
  const later = (x) => (x.next ? meta('From ' + date(x.next.from, true) + ': ' + pct(x.next.bps) + '. Orders made before keep today’s rate.') : ''), special = (x) => (x.reason ? meta(x.reason + ': ' + pct(x.bps ?? x.commissionBps) + ' instead of ' + pct(x.standardBps) + (x.until ? ', until ' + date(x.until, true) : '')) : '');
  async function fees() {
    const r = await commerce.get('/earnings/fees'); if (r.status !== 'OK') return failed('Fees', r); const d = r.data, out = el('div', { class: 'ea-out', 'aria-live': 'polite' }), err = el('p', { class: 'error-box', role: 'alert', hidden: '' });
    const kind = input({ id: 'ea-kind', type: 'select', options: d.rates.map((x) => [x.kinds[0], x.name]) }), price = input({ id: 'ea-price', value: '40.00' }), delivery = input({ id: 'ea-delivery', value: '0.00' }), F = (c, t) => el('div', { class: 'field' }, el('label', { for: c.id }, t), c);
    const ways = (x) => (x.byMethod ? el('div', {}, el('p', { class: 'meta' }, 'The buyer chooses how to pay. Estimated, before tax:'), el('ul', { class: 'ff-mini' }, ...x.byMethod.map((m) => el('li', {}, m.label + ': fee about ' + formatMoney(m.fee) + ', you receive about ' + formatMoney(m.net))))) : '');
    const calc = async () => { const p = cents(price.value), v = cents(delivery.value || '0'); err.hidden = p !== null && p > 0 && v !== null; if (!err.hidden) { err.textContent = WORDS.INVALID_AMOUNT; out.replaceChildren(); return; } const x = await commerce.get('/earnings/fees?' + new URLSearchParams({ kind: kind.value, price: p, delivery: v })); if (x.status !== 'OK') { err.textContent = words(x); err.hidden = false; return; } out.replaceChildren(example(x.data.example), ways(x.data.example), special(x.data.example), later(x.data.example)); };
    const form = el('form', { class: 'qt-form ea-fees', novalidate: '' }, el('div', { class: 'qt-grid' }, F(kind, 'What you sell'), F(price, 'Price ($)'), F(delivery, 'Delivery paid by the buyer ($)')), el('p', { class: 'acct-actions' }, el('button', { type: 'submit', class: 'btn btn-primary' }, 'Calculate')), err, out); form.addEventListener('submit', (e) => { e.preventDefault(); calc(); });
    return [...banner(), panel('What would I earn?', [form], { wide: true }),
      panel('Sercle commission', [el('ul', { class: 'ff-rows' }, ...d.rates.map((x) => el('li', { class: 'ff-row ea-rate' }, el('div', { class: 'ff-row-t' }, el('strong', {}, x.name), special(x), later(x)), el('strong', { class: 'ea-pct' }, pct(x.bps))))), el('p', { class: 'hint' }, (d.status === 'approved' ? '' : 'Test rates, not a final offer. ') + 'Opening a shop and listing goods cost nothing, and no membership is needed. Nothing is taken from delivery and sales tax. A higher rate is announced ' + d.noticeDays + ' days before.')], { wide: true }),
      panel('Payment fee', [el('p', {}, pct(d.paymentFee.bps) + ' + ' + formatMoney(d.paymentFee.fixed) + ' for each payment, taken by the payment provider' + (d.paymentFee.paidBy === 'seller' ? ' from the seller.' : '.')), el('p', { class: 'hint' }, 'It is calculated on everything the buyer pays, sales tax included, so it can be a little higher than in the example. Sellers in one cart share one payment fee. The provider does not give it back after a refund.')], { wide: true }),
      d.items.length ? panel('Your goods on sale', [el('ul', { class: 'ff-rows' }, ...d.items.map((x) => el('li', {}, el('details', { class: 'qt-old ea-sale' }, el('summary', {}, el('span', { class: 'ea-t' }, el('strong', {}, x.title), meta(x.className + ' · ' + pct(x.commissionBps))), el('span', { class: 'ea-v' }, el('strong', {}, formatMoney(x.net)), meta('of ' + formatMoney(x.price)))), example(x), ways(x), special(x), later(x)))))], { wide: true, hint: 'What one piece would bring today.' }) : ''].filter(Boolean);
  }

  // ---------- creators ----------
  async function income() {
    const r = await commerce.get('/income'); if (r.status !== 'OK') return failed('Earnings', r); const d = r.data, s = d.sums;
    const work = (w) => el('li', {}, el('details', { class: 'qt-old ea-sale' }, el('summary', {}, el('span', { class: 'ea-t' }, el('strong', {}, w.title), meta([w.role ? w.role + ', ' + pct(w.shareBps) : w.className, placeName(w.platform), w.sales + (w.sales === 1 ? ' sale' : ' sales')].join(' · '))), el('span', { class: 'ea-v' }, el('strong', {}, formatMoney(w.net)))),
      sum([[w.role ? 'Your share of the sales' : 'Sold', formatMoney(w.gross)], some(w.licences) && ['of it licences', formatMoney(w.licences)], some(w.commission) && ['Sercle commission', minus(w.commission)], some(w.fees) && ['Payment fees', minus(w.fees)], some(w.refunds) && ['Refunds and disputes', minus(w.refunds)], some(w.partners) && ['To partners', minus(w.partners)], ['You earn', formatMoney(w.net), true], some(w.settled) && ['Settled (test)', formatMoney(w.settled)]])));
    return [...banner(), panel('Your works', [el('ul', { class: 'ea-tiles' }, tile('You earn', formatMoney(s.net)), tile('Sold', formatMoney(s.goods)), tile('of it licences', formatMoney(s.licences)), some(s.shares) ? tile('Shares in works of others', formatMoney(s.shares)) : '', some(s.partners) ? tile('To partners', formatMoney(s.partners)) : ''), d.works.length ? el('ul', { class: 'ff-rows' }, ...d.works.map(work)) : el('p', { class: 'empty' }, 'No work has been sold yet.'),
      el('p', { class: 'acct-actions' }, link('creator', 'Share income with partners', { class: 'btn btn-ghost' }, 'royalties'), link('seller', 'Every sale and settlement', { class: 'btn btn-ghost' }, 'earnings'))], { wide: true, hint: 'From every Sercle platform, calculated by Sercle Commerce. Income says nothing about who owns the copyright.' })];
  }
  async function shared() {
    const r = await commerce.get('/income'); if (r.status !== 'OK') return failed('Shared income', r);
    const host = el('div', { class: 'ff-page' }), again = async () => { const n = await commerce.get('/income'); if (n.status === 'OK') fill(n.data); };
    const act = async (path, body, text) => { const x = await commerce.post('/income' + path, body); if (x.status !== 'OK') return words(x); say(text(x.data)); await again(); return null; };
    const take = async () => {
      const got = await ask({ title: 'Enter a code', body: 'Your partner has sent you a code for a share in a work.', fields: [{ name: 'code', label: 'Code', max: '20', required: true }], confirm: 'Show the share', send: async (v) => { const x = await commerce.get('/income/code?code=' + encodeURIComponent(v.code)); if (x.status !== 'OK') return words(x); v.found = x.data; return null; } }); if (!got) return; const s = got.found;
      if (await confirmDialog({ title: 'Your share in “' + s.title + '”', body: s.shop + ' offers you ' + pct(s.bps) + ' as ' + s.role + '. ' + s.shares.map((y) => y.role + ' ' + pct(y.bps)).join(', ') + '; ' + s.shop + ' keeps ' + pct(s.keepsBps) + '. It is calculated after Sercle’s commission and the payment fee, and begins when everybody has agreed, for later sales only. It ends only when everybody agrees. Refunds are shared in the same way.', confirm: 'Agree' })) { const p = await act('/accept', { code: got.code, bps: s.bps }, (n) => (n.state === 'active' ? 'Agreed. It counts from now on.' : 'Agreed. It begins when everybody has agreed.')); if (p) say(p); }
    };
    const offer = async (d) => {
      const rows = [1, 2, 3].flatMap((n) => [{ name: 'role' + n, label: 'Partner ' + n + (n > 1 ? ' (optional)' : '') + ': what they did', max: '60', required: n === 1, help: n === 1 ? 'For example Illustrator. Do not write a name.' : null }, { name: 'share' + n, label: 'Partner ' + n + ': share in %', max: '6', required: n === 1 }]);
      await ask({ title: 'Share the income of a work', body: 'You and your partners decide the shares. Sercle only divides what is left after its commission and the payment fee. This is no statement about copyright.', fields: [{ name: 'listingId', label: 'Work', type: 'select', options: d.shareable.map((x) => [x.id, x.title]) }, ...rows], confirm: 'Make the codes', send: async (v) => {
        const shares = [1, 2, 3].filter((n) => v['role' + n] || v['share' + n]).map((n) => ({ role: v['role' + n], bps: /^\d{1,2}([.,]\d{1,2})?$/.test(v['share' + n]) ? Math.round(Number(v['share' + n].replace(',', '.')) * 100) : 0 })); if (shares.some((x) => !x.role || !x.bps)) return WORDS.INVALID_SHARE; return act('/splits', { listingId: v.listingId, shares }, () => 'Ready. Send each partner their code.'); } });
    };
    const one = (s) => panel('“' + s.title + '”', [el('p', {}, chip(...(SPLIT[s.state] || [s.state])), ' ', meta(s.mine ? 'Your work' : 'From ' + s.shop)), el('ul', { class: 'ff-rows' }, el('li', { class: 'ff-row ea-rate' }, el('div', { class: 'ff-row-t' }, s.mine ? 'You' : s.shop), el('strong', { class: 'ea-pct' }, pct(s.keepsBps))), ...s.shares.map((x) => el('li', { class: 'ff-row ea-rate' }, el('div', { class: 'ff-row-t' }, x.role + (x.you ? ' (you)' : ''), x.accepted ? meta('agreed on ' + date(x.acceptedAt, true)) : x.code ? meta('Code to send: ', el('strong', { class: 'ea-code' }, x.code)) : meta('not agreed yet')), el('strong', { class: 'ea-pct' }, pct(x.bps))))),
      s.state === 'active' ? el('p', { class: 'hint' }, 'Counts for sales since ' + date(s.activeAt, true) + '.' + (s.othersWantEnd ? ' A partner wants to end it.' : s.endAsked ? ' You asked to end it; the others have not agreed yet.' : '')) : '',
      s.state === 'waiting' && s.mine ? el('p', { class: 'acct-actions' }, button('Take back', async () => { const p = await act('/splits/' + s.id + '/withdraw', {}, () => 'Taken back. The codes no longer work.'); if (p) say(p); })) : s.state === 'active' && !s.endAsked ? el('p', { class: 'acct-actions' }, button(s.othersWantEnd ? 'Agree to end it' : 'Ask to end it', async () => { if (await confirmDialog({ title: 'End this agreement?', body: 'It ends when everybody has agreed. Sales until then stay shared, and their refunds too.', confirm: 'Yes' })) { const p = await act('/splits/' + s.id + '/end', {}, (n) => (n.state === 'ended' ? 'Ended.' : 'Asked. The others have to agree.')); if (p) say(p); } })) : ''], { wide: true });
    const fill = (d) => host.replaceChildren(...banner(), panel('Share the income of a work', [el('p', {}, 'For works that several people made. Each partner agrees with their own Sercle Account; every sale and every refund is then divided to the cent.'), el('p', { class: 'acct-actions' }, d.shareable.length ? button('Share a work', () => offer(d), true) : '', button('Enter a code', take, !d.shareable.length)), el('p', { class: 'hint' }, 'Sercle does not decide shares and does not check who holds the copyright.')], { wide: true }), ...d.splits.map(one));
    fill(r.data); return [host];
  }
  return { earnings, fees, income, shared };
}
