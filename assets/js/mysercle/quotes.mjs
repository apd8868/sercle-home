// My Sercle ↔ custom requests and quotes of Sercle Commerce (SERCLE-COMMERCE-QUOTATION-001). One page for buyer and seller, for every platform.
// Commerce keeps each version of a quote as it was sent, adds up the amounts and decides what can be accepted; the page shows it and sends the
// number and the seal of exactly the version that was on the screen. Nothing is charged here: an accepted quote goes into the one cart.
import { el, button, panel, facts, confirmDialog } from './ui.mjs';
import { formatMoney } from './commerce.mjs';
import { ask, chip, meta, date, days, input, words as deliveryWords } from './fulfillment.mjs';
import { feeHint } from './earnings.mjs';

const WORDS = {
  QUOTE_CHANGED: 'There is something newer here. The latest version is shown now.', QUOTE_LOCKED: 'An accepted version is locked. The seller can only send a new version.', QUOTE_CLOSED: 'This request is closed.', QUOTE_EXPIRED: 'This quote is no longer valid. The seller can send a new version.',
  QUOTES_NOT_AVAILABLE: 'Custom requests are not open yet.', UNKNOWN_QUOTE: 'This request was not found.', PAYMENT_IN_PROGRESS: 'A payment for this is open in the cart. Finish it, or change the cart first.', INVALID_PRICE: 'Check the price, or the price of each part.',
  GROUP_ALREADY_ACCEPTED: 'You have accepted another workshop for this. Cancel that one first.', GROUP_ALREADY_ORDERED: 'You have already ordered this from another workshop.',
  COUNTRY_NEEDED: 'Enter the country this is delivered to.', TOO_MANY_REQUESTS_OPEN: 'You have many open requests. Close one before you send another.', SELLER_NOT_ACTIVE: 'This workshop takes no requests and no orders now.', OWN_LISTING: 'This is your own item.', UNKNOWN_LISTING: 'This item is no longer on sale.',
  INVALID_REQUEST: 'Check the fields: something is missing, too long or not possible.', INVALID_MEDIA: 'One of the files cannot be used here. Please add it again.', TOO_MANY_ENTRIES: 'This request has too many entries. Please start a new one.', INVALID_FULFILLMENT: 'Check the steps and the days.'
};
const words = (r) => WORDS[r && r.code] || deliveryWords(r);
const CLOSED = { declined: 'Declined', refused: 'The seller cannot do it', cancelled: 'Cancelled', account_deleted: 'Closed' };
const STATE = {
  buyer: { requested: ['Waiting for the quote'], quoted: ['You have a quote', 'ask'], changes: ['Waiting for a new version'], accepted: ['Accepted, not paid yet', 'ask'], expired: ['No longer valid', 'off'], ordered: ['Ordered', 'ok'] },
  seller: { requested: ['Send a quote', 'ask'], quoted: ['Waiting for the buyer'], changes: ['Buyer asks for changes', 'ask'], accepted: ['Accepted, not paid yet'], expired: ['No longer valid', 'off'], ordered: ['Ordered', 'ok'] }
};
const VERSION = { sent: ['Not answered', 'ask'], accepted: ['Accepted', 'ok'], changes: ['Changes asked'], declined: ['Declined', 'off'], replaced: ['Replaced', 'off'], expired: ['No longer valid', 'off'] };
const NOW = {
  buyer: { requested: () => 'The seller looks at your request and sends a quote.', quoted: () => 'Read the quote, then accept it, ask for changes or say no. You are not charged until you pay in the cart.', changes: () => 'The seller reads what you want and sends a new version.',
    accepted: (r) => 'You have accepted version ' + r.acceptedVersion + '. ' + (r.newer ? 'It stays as it is unless you accept the newer one.' : 'You are not charged until you pay in the cart.'), expired: () => 'The time to answer or to pay is over. The seller can send a new version.', ordered: () => 'Paid. The work follows exactly what you accepted.', closed: () => 'Nothing was charged.' },
  seller: { requested: () => 'Send a quote with your price and your time.', quoted: (r) => 'The buyer reads version ' + r.version + '. Nothing is ordered yet.', changes: () => 'The buyer wants something different. Send a new version.',
    accepted: (r) => 'The buyer accepted version ' + r.acceptedVersion + '. Begin only when it is paid.', expired: () => 'The time to answer or to pay is over. You can send a new version.', ordered: () => 'Paid. Make exactly what was accepted.', closed: () => 'There is nothing more to do.' }
};
const TYPES = [['custom', 'A custom piece that is sent'], ['handmade', 'A handmade piece without design steps'], ['service', 'A creative service, delivered as files']];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const span = (a, b) => (a === b ? days(a) : a + ' to ' + days(b));
const pieces = (n) => n + (n === 1 ? ' piece' : ' pieces');

/** What the seller typed as a price ("1,250.50", "120") in cents, or null. Commerce checks it and adds up again. */
export function cents(v) {
  const m = /^(\d{1,3}(?:,\d{3})+|\d{1,7})(?:\.(\d{1,2}))?$/.exec(String(v).trim());
  return m ? Number(m[1].replace(/,/g, '')) * 100 + Number((m[2] || '').padEnd(2, '0')) : null;
}
/** One line each, "Size: 30 cm" → { name, value }. */
export const specsOf = (text) => text.split('\n').map((x) => x.trim()).filter(Boolean).map((x) => { const i = x.indexOf(':'); return i > 0 ? { name: x.slice(0, i).trim(), value: x.slice(i + 1).trim() } : { name: 'Detail', value: x }; }).filter((x) => x.value);
const specsText = (list) => (list || []).map((x) => x.name + ': ' + x.value).join('\n');

/** What is different in version b, as [what, before, now]. */
export function changes(a, b) {
  const out = [], put = (label, x, y) => { if (!same(x, y)) out.push([label, x || 'nothing', y || 'nothing']); }, fee = (v) => (v.delivery.amountMinor ? formatMoney(v.delivery) : 'included');
  put('Total', formatMoney(a.total), formatMoney(b.total)); put('Delivery price', fee(a), fee(b));
  put('Arrives after the payment', span(...a.deliverDays), span(...b.deliverDays)); put('Work', days(a.makeDays), days(b.makeDays));
  put('Included', a.includes, b.includes); put('Materials', a.materials, b.materials);
  for (const n of new Set([...a.specs, ...b.specs].map((s) => s.name))) put(n, a.specs.find((s) => s.name === n)?.value, b.specs.find((s) => s.name === n)?.value);
  put('Delivered to', a.country, b.country);
  if (!out.some((x) => x[0] === 'Total') && !same(a.lines, b.lines)) out.push(['Price', 'other parts', 'same total']);
  if (!out.some((x) => x[0] === 'Work') && !same(a.stages, b.stages)) out.push(['Steps of the work', 'other steps', 'see the list']);
  return out;
}

export function createQuotes({ commerce, say, link, go: openPage, placeName, tools, cartChanged }) {
  const { send, form, upload, gallery, live } = tools;
  let count = null;
  const banner = () => (commerce.synthetic ? [el('p', { class: 'ms-synthetic', role: 'note' }, 'Synthetic test requests. Not real: no real people, goods or payments.')] : []);
  const stateOf = (r) => (r.status === 'closed' ? [CLOSED[r.reason] || 'Closed', 'off'] : STATE[r.role][r.status] || [r.status]);
  const failed = (r) => [panel('Quotes', [el('p', r.status === 'NOT_AVAILABLE' ? {} : { class: 'error-box', role: 'alert' }, r.code === 'UNKNOWN_QUOTE' ? WORDS.UNKNOWN_QUOTE : r.status === 'NOT_AVAILABLE' ? WORDS.QUOTES_NOT_AVAILABLE : 'This information is not available right now. Please try again later.')], { wide: true })];
  const PRIVATE = (v) => 'Only you and the seller see this: no platform, and nobody at Sercle. ' + (v ? 'It is deleted ' + days(v.private_days_unsold) + ' after the last step if you do not buy, or ' + days(v.private_days_after_delivery) + ' after the delivery.' : 'It is deleted when it is no longer needed.');

  /** How many requests wait for this person; null = there is nothing to show, and then the section stays out of sight. */
  async function load() {
    const r = await commerce.get('/quotes'), l = r.status === 'OK' ? r.data.buying.concat(r.data.selling) : [];
    count = r.status === 'OK' && (r.data.open || l.length) ? l.filter((x) => x.waitingFor === x.role).length : null; return count;
  }

  // ---------- the list ----------
  const row = (r) => el('li', { class: 'ff-row' },
    el('div', { class: 'ff-row-t' }, link('quotes', r.title, { class: 'ff-link' }, r.id), meta([r.role === 'buyer' ? r.seller : null, 'on ' + placeName(r.platform), r.version ? 'version ' + (r.status === 'quoted' || r.status === 'changes' || !r.acceptedVersion ? r.version : r.acceptedVersion) : null].filter(Boolean).join(' · ')), r.newer ? meta(r.role === 'buyer' ? 'The seller sent a newer version.' : 'Your newer version waits for the buyer.') : ''),
    el('div', { class: 'ff-row-s' }, chip(...stateOf(r)), r.total ? el('strong', {}, formatMoney(r.total)) : '', r.validUntil ? meta('Valid until ' + date(r.validUntil)) : ''));
  async function page() {
    const listing = new URLSearchParams(location.search).get('listing'); if (listing) return request(listing);
    const r = await commerce.get('/quotes'); if (r.status !== 'OK') return failed(r);
    const host = el('div', { class: 'ff-page' }), list = (title, rows, hint) => (rows.length ? panel(title, [el('ul', { class: 'ff-rows' }, ...rows.map(row))], { wide: true, hint }) : '');
    const draw = (d) => host.replaceChildren(...[...banner(), list('Requests to you', d.selling, 'A request is not an order. Begin only when it is paid.'), list('Your requests', d.buying, 'You are not charged until you pay in the cart.'),
      d.selling.length || d.buying.length ? '' : panel('No requests yet', [el('p', {}, 'On the page of an item, ask its seller for a custom version. The quote comes here.')], { wide: true })].filter(Boolean));
    draw(r.data); return [live(host, async () => { const n = await commerce.get('/quotes'); if (n.status === 'OK') draw(n.data); return n.status === 'OK'; }), host];
  }

  // ---------- a new request ----------
  // One labelled field; its control is kept in `ctl` under the name.
  function field(ctl, name, label, f = {}) {
    const id = 'qt-' + name, i = input({ ...f, id }); ctl[name] = i; if (f.required) i.setAttribute('aria-required', 'true');
    return el('div', { class: 'field' }, el('label', { for: id }, label), f.help ? el('span', { class: 'help' }, f.help) : '', i);
  }
  const problem = () => { const n = el('p', { class: 'error-box', role: 'alert', hidden: '' }); return { n, clear: () => { n.hidden = true; }, show: (text, control) => { n.textContent = text; n.hidden = false; control?.focus(); } }; };
  const badCountry = (c) => !/^[A-Z]{2}$/.test(c), COUNTRY = 'The country is two letters, for example US or DE.';
  function request(listingId) {
    const ctl = {}, key = 'ask-' + crypto.randomUUID(), err = problem(), ok = el('button', { type: 'submit', class: 'btn btn-primary' }, 'Send the request');
    const f = el('form', { class: 'qt-form', novalidate: '' },
      field(ctl, 'title', 'What do you want?', { required: true, max: '120' }), field(ctl, 'brief', 'Describe it', { type: 'textarea', required: true, max: '4000' }),
      field(ctl, 'specs', 'Size, colour and the like, one per line (optional)', { type: 'textarea', help: 'For example “Size: 30 cm”' }), field(ctl, 'materials', 'Materials (optional)', { max: '500' }),
      el('div', { class: 'qt-grid' }, field(ctl, 'quantity', 'How many?', { type: 'number', value: '1', min: '1', max: '1000' }), field(ctl, 'neededBy', 'Needed by (optional)', { type: 'date' })),
      field(ctl, 'country', 'Delivered to: country, two letters (for example US)', { max: '2' }), field(ctl, 'files', 'Pictures (optional)', { type: 'files' }),
      field(ctl, 'private', 'Private: measurements and the like (optional)', { type: 'textarea', max: '2000', help: PRIVATE(null) }), err.n, el('p', { class: 'acct-actions' }, ok));
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); err.clear(); const v = (k) => ctl[k].value.trim(), country = v('country').toUpperCase();
      if (!v('title')) return err.show('Please say what you want.', ctl.title); if (!v('brief')) return err.show('Please describe it.', ctl.brief); if (country && badCountry(country)) return err.show(COUNTRY, ctl.country);
      ok.disabled = true;
      try {
        const u = await upload([...ctl.files.files]); if (u.problem) return err.show(u.problem, ctl.files);
        const r = await commerce.post('/quotes', { listingId, idempotencyKey: key, title: v('title'), brief: v('brief'), specs: specsOf(v('specs')), materials: v('materials') || null, quantity: Number(v('quantity')), neededBy: v('neededBy') || null, country: country || null, media: u.ids, private: v('private') || null });
        if (r.status !== 'OK') return err.show(words(r), ok);
        say('Your request was sent to the seller.'); openPage('quotes', r.data.id);
      } finally { ok.disabled = false; }
    });
    return [el('div', { class: 'ff-page' }, ...banner(), panel('Ask for a custom version', [f], { wide: true, hint: 'This is a question, not an order. The seller answers with a price and a time.' }))];
  }

  // ---------- one request ----------
  const sum = (rows) => el('dl', { class: 'ct-sum' }, ...rows.filter(Boolean).flatMap(([k, v, strong]) => [el('dt', strong ? { class: 'ct-strong' } : {}, k), el('dd', strong ? { class: 'ct-strong' } : {}, v)]));
  const time = (v) => 'About ' + days(v.makeDays) + ' of work. ' + (v.country ? 'Arrives ' : 'Delivered ') + span(...v.deliverDays) + ' after the payment.';
  /** What the seller promises in one version: the same block on the quote, on older versions and on the order. */
  const terms = (v) => [
    sum([...(v.lines ? v.lines.map((l) => [l.label, formatMoney(l.amount)]) : [['Price', formatMoney(v.goods)]]), v.country && ['Delivery', v.delivery.amountMinor ? formatMoney(v.delivery) : 'included'], ['Total before tax', formatMoney(v.total), true]]),
    facts([['Included', v.includes], v.quantity > 1 && ['Quantity', pieces(v.quantity)], v.materials && ['Materials', v.materials], ...v.specs.map((s) => [s.name, s.value]), ['Time', time(v)], v.country && ['Delivered to', v.country]]),
    el('details', { class: 'qt-steps' }, el('summary', {}, v.stages.length + ' steps of the work'), el('ol', {}, ...v.stages.map((s) => el('li', {}, s.name + ' · ' + days(s.days) + (s.by === 'buyer' ? ' · the buyer decides' : '')))))];
  const diff = (a, b) => { const l = changes(a, b); return el('div', { class: 'qt-diff' }, el('strong', {}, 'Changed since version ' + a.version), l.length ? el('ul', {}, ...l.map(([k, x, y]) => el('li', {}, k + ': ', el('s', {}, x), ' → ', el('strong', {}, y)))) : el('p', { class: 'hint' }, 'The terms are the same.')); };
  const said = (v) => [v.message ? el('p', { class: 'ff-quote' }, '“' + v.message + '”') : '', gallery(v.media)];

  function draw(r, fill, host) {
    const buyer = r.role === 'buyer', at = '/quotes/' + r.id, v = r.versions[r.versions.length - 1], open = !['ordered', 'closed'].includes(r.status), out = [];
    const waits = v && v.state === 'sent' && (r.status === 'quoted' || r.newer), kept = r.status === 'accepted' ? r.versions[r.acceptedVersion - 1] : null, before = waits && r.versions.length > 1 ? kept || r.versions[r.versions.length - 2] : null;
    // after a refusal the page shows what is true now, also behind an open dialog
    const go = async (action, body, message) => { const p = await send(at + '/' + action, body, fill, message, words); if (p) { const n = await commerce.get(at); if (n.status === 'OK') fill(n.data); } else if (['accept', 'cart', 'cancel'].includes(action)) cartChanged(); return p; };
    const act = async (...a) => { const p = await go(...a); if (p) say(p); };
    const talk = (name, label, required) => ({ name, label, type: 'textarea', required, max: '2000' });

    out.push(el('section', { class: 'panel wide ff-head' }, el('div', { class: 'ff-title' }, el('div', {}, el('h2', {}, r.title), meta([buyer ? r.seller : 'From a buyer', 'on ' + placeName(r.platform), 'asked ' + date(r.createdAt, true)].join(' · '))), chip(...stateOf(r))),
      el('p', { class: 'qt-now' }, (NOW[r.role][r.status] || (() => ''))(r)), r.closed && r.closed.text ? el('p', { class: 'ff-quote' }, '“' + r.closed.text + '”') : '', r.paymentOpen && buyer ? el('p', { class: 'ff-why' }, 'A payment for this is open in your cart.') : '',
      r.status === 'ordered' && r.jobId ? el('p', { class: 'acct-actions' }, link(buyer ? 'purchases' : 'seller', buyer ? 'Follow the order' : 'Open the work', { class: 'btn btn-primary' }, r.jobId)) : ''));

    if (kept && buyer) out.push(el('section', { class: 'panel wide ff-ask' }, el('h2', {}, 'Version ' + kept.version + ' is accepted'), el('p', {}, formatMoney(kept.total) + ' before tax. Pay by ' + date(r.validUntil, true) + '; until then this price stays.'),
      el('p', { class: 'acct-actions' }, r.inCart ? link('cart', 'Open the cart', { class: 'btn btn-primary' }) : button('Put it into the cart', () => act('cart', {}, 'It is in your cart.'), true))));

    if (waits) out.push(panel('Quote, version ' + v.version, [...said(v), before ? diff(before, v) : '', ...terms(v), buyer && r.other ? el('p', { class: 'ff-why' }, WORDS[r.other.status === 'ordered' ? 'GROUP_ALREADY_ORDERED' : 'GROUP_ALREADY_ACCEPTED'], el('span', { class: 'ms-block' }, link('quotes', 'Open the other request', { class: 'ct-text ct-link' }, r.other.id))) : '', buyer ? el('p', { class: 'acct-actions' },
      r.other ? '' : button('Accept version ' + v.version, async () => { if (await confirmDialog({ title: 'Accept version ' + v.version + '?', body: formatMoney(v.total) + ' before tax. ' + time(v) + ' This version goes into your cart. You are not charged until you pay there.', confirm: 'Accept' })) await act('accept', { version: v.version, seal: v.seal }, 'Accepted. It is in your cart.'); }, true),
      button('Ask for changes', () => form(go, 'ask', 'Sent to the seller.', { title: 'What should be different?', body: 'The seller answers with a new version. This one can then no longer be accepted.', fields: [talk('text', 'What should be different', true), { name: 'files', label: 'Pictures (optional)', type: 'files' }], confirm: 'Send' }, { version: v.version })),
      button('No, thank you', () => form(go, 'decline', 'The seller was told.', { title: 'Say no to version ' + v.version + '?', body: kept ? 'Version ' + kept.version + ', which you accepted, stays.' : 'This closes the request. Nothing is charged.', fields: [talk('text', 'A few words for the seller (optional)')], confirm: 'Say no' }, { version: v.version }))) : ''],
    { wide: true, hint: 'Valid until ' + date(v.validUntil, true) + '. It cannot be changed, only followed by a new version.' }));

    if (v && r.status === 'changes' && v.answer) out.push(panel(buyer ? 'You asked for changes' : 'What should be different', [v.answer.text ? el('p', { class: 'ff-quote' }, '“' + v.answer.text + '”') : '', gallery(v.answer.media)], { wide: true, hint: 'About version ' + v.version }));

    if (!buyer && open) {
      const spot = el('div'), close = async () => { const n = await commerce.get(at); host.writing = false; if (n.status === 'OK') fill(n.data); else spot.replaceChildren(bar); };
      const write = async () => { const f = await offer(r, v, close, (body) => send(at + '/send', body, (d) => { host.writing = false; fill(d); window.scrollTo(0, 0); }, 'Sent to the buyer.', words)); host.writing = true; spot.replaceChildren(f); f.querySelector('textarea').focus(); };
      const bar = el('p', { class: 'acct-actions' }, button(v ? 'Write version ' + (v.version + 1) : 'Write the quote', write, r.waitingFor === 'seller'),
        r.status === 'accepted' ? '' : button('I cannot do this', () => form(go, 'refuse', 'The buyer was told.', { title: 'Say no to this request?', body: 'This closes the request.', fields: [talk('text', 'A few words for the buyer (optional)')], confirm: 'Say no', danger: true })));
      spot.append(bar); out.push(panel(v ? 'A new version' : 'Your quote', [spot], { wide: true, hint: r.status === 'accepted' ? 'The accepted version stays until the buyer accepts a new one.' : 'What you send cannot be changed, only followed by a new version.' }));
    }

    const there = placeName(r.platform);
    out.push(panel(buyer ? 'Your request' : 'The request', [r.brief ? el('p', { class: 'qt-text' }, r.brief) : '', facts([r.quantity > 1 && ['Quantity', pieces(r.quantity)], r.materials && ['Materials', r.materials], ...r.specs.map((s) => [s.name, s.value]), r.neededBy && ['Needed by', date(r.neededBy, true)], ['Delivered to', r.country || 'Not said yet'],
      r.ref && ['Number on ' + there, r.ref], r.attachments.length > 0 && ['Files kept on ' + there, r.attachments.map((x) => x.name).join(', ')]]), gallery(r.media)], { wide: true }));

    if (buyer || r.private || r.privateDeletedAt) out.push(panel('Private details', [r.private ? el('p', { class: 'qt-text' }, r.private) : el('p', { class: 'hint' }, r.privateDeletedAt ? 'Deleted on ' + date(r.privateDeletedAt, true) + '.' : 'Nothing entered. If the seller needs measurements, write them here and not in a message.'),
      buyer && open ? el('p', { class: 'acct-actions' }, button(r.private ? 'Change or delete' : 'Add private details', () => form(go, 'details', 'Saved.', { title: 'Private details', body: PRIVATE(r.values), fields: [{ ...talk('private', 'Measurements and the like. Empty means: delete.'), value: r.private || '' }], confirm: 'Save' }))) : ''], { wide: true, hint: buyer ? PRIVATE(r.values) : 'For this piece only. It is deleted later by itself.' }));

    const old = r.versions.filter((x) => !(waits && x === v)).reverse();
    if (old.length) out.push(panel(waits ? 'Earlier versions' : 'All versions', old.map((x) => el('details', { class: 'qt-old' }, el('summary', {}, 'Version ' + x.version + ' · ' + formatMoney(x.total) + ' ', chip(...(VERSION[x.state] || [x.state]))), meta('Sent ' + date(x.sentAt, true) + (x.answeredAt ? ', answered ' + date(x.answeredAt, true) : '')), ...said(x), ...terms(x),
      x.answer && x.answer.text ? el('div', {}, meta(buyer ? 'You answered' : 'The buyer answered'), el('p', { class: 'ff-quote' }, '“' + x.answer.text + '”'), gallery(x.answer.media)) : '')), { wide: true, hint: 'Every version is kept as it was sent.' }));

    if (buyer && open) out.push(el('p', { class: 'acct-actions' }, button('Cancel the request', () => form(go, 'cancel', 'The request is cancelled.', { title: 'Cancel this request?', body: 'It is closed for both of you, also an accepted version. Nothing is charged.', fields: [talk('text', 'A few words for the seller (optional)')], confirm: 'Cancel the request', danger: true }))));
    return out;
  }

  // ---------- the seller writes a version ----------
  // It starts from the version before, or from the listing the buyer came from, so that steps and days are not typed twice.
  async function startFrom(r, last) {
    if (last && last.choice) return last.choice;
    const s = r.listingId ? await commerce.get('/studio') : null, l = s && s.status === 'OK' ? s.data.listings.find((x) => x.id === r.listingId) : null;
    return l && TYPES.some((t) => t[0] === l.choice?.type) ? l.choice : { type: 'custom' };
  }
  async function offer(r, last, close, sendIt) {
    const base = await startFrom(r, last), d = base.days || {}, way = base.ship_days || [2, 5], own = (base.extra || []).map((x) => ({ ...x })), ctl = {}, err = problem(), usd = (m) => (m.amountMinor / 100).toFixed(2);
    const num = (name, label, value, min = '0', max = '365') => field(ctl, name, label, { type: 'number', value: String(value), min, max });
    // the price: one amount, or named parts
    const one = { value: last && !last.lines ? usd(last.goods) : '' }, total = el('p', { class: 'qt-total', 'aria-live': 'polite' }), price = el('div');
    let parts = last && last.lines ? last.lines.map((l) => ({ label: l.label, value: usd(l.amount) })) : null;
    const box = (label, o, k, attrs) => { const i = el('input', { type: 'text', value: o[k], 'aria-label': label, ...attrs }); i.addEventListener('input', () => { o[k] = i.value; add(); }); return i; }, amount = { inputmode: 'decimal', maxlength: '12', placeholder: '0.00' };
    let hint = null;
    const goods = () => { const l = (parts ? parts.map((p) => cents(p.value)) : [cents(one.value)]); return l.includes(null) ? null : l.reduce((a, b) => a + b, 0); };
    const feeNow = () => (ctl.type.value === 'service' ? 0 : cents(ctl.fee.value || '0'));
    const add = () => { hint?.update(); const l = [...(parts ? parts.map((p) => cents(p.value)) : [cents(one.value)]), feeNow()]; total.textContent = l.includes(null) ? 'Enter prices like 120.00.' : 'The buyer sees ' + formatMoney({ amountMinor: l.reduce((a, b) => a + b, 0), currency: 'USD' }) + ' before tax.'; };
    const drawPrice = () => {
      price.replaceChildren(...(parts ? [
        ...parts.map((p, i) => el('div', { class: 'qt-part' }, box('Part ' + (i + 1), p, 'label', { maxlength: '120', placeholder: 'What' }), box('Price of part ' + (i + 1) + ' in US dollars', p, 'value', amount), button('Remove', () => { parts.splice(i, 1); if (!parts.length) parts = null; drawPrice(); }, false, 'ct-text'))),
        el('p', { class: 'acct-actions' }, button('Add a part', () => { parts.push({ label: '', value: '' }); drawPrice(); }), button('One price instead', () => { parts = null; drawPrice(); }))]
        : [el('div', { class: 'field' }, el('label', { for: 'qt-one' }, 'Price in US dollars'), box('Price in US dollars', one, 'value', { ...amount, id: 'qt-one' })), el('p', { class: 'acct-actions' }, button('Show it in parts', () => { parts = [{ label: '', value: one.value }, { label: '', value: '' }]; drawPrice(); }))]));
      add();
    };
    const extra = el('ul', { class: 'ff-mini' }), drawOwn = () => extra.replaceChildren(...own.map((x, i) => el('li', {}, x.name + ', ' + days(x.days) + ' ', button('Remove', () => { own.splice(i, 1); drawOwn(); }, false, 'ct-text'))));
    const check = (name, label, on) => { const i = el('input', { type: 'checkbox' }); i.checked = on; ctl[name] = i; return el('label', { class: 'ff-check' }, i, ' ' + label); };
    const ok = el('button', { type: 'submit', class: 'btn btn-primary' }, 'Send version ' + (r.versions.length + 1));

    const what = [field(ctl, 'includes', 'What the buyer gets', { type: 'textarea', required: true, value: last ? last.includes : '', max: '4000' }), field(ctl, 'specs', 'Size, colour and the like, one per line', { type: 'textarea', value: specsText(last ? last.specs : r.specs) }), field(ctl, 'materials', 'Materials (optional)', { value: (last ? last.materials : r.materials) || '', max: '500' })];
    const work = [field(ctl, 'type', 'What kind of work is it?', { type: 'select', options: TYPES, value: base.type }), el('div', { class: 'qt-grid' }, num('materialDays', 'Days for the materials', d.materials ?? 4), num('makingDays', 'Days for making it', d.making ?? 6)),
      check('design', 'The buyer confirms a design before I begin', base.design ?? base.type !== 'handmade'), check('acceptance', 'The buyer sees the finished work before it is sent', base.acceptance ?? base.type !== 'handmade'), extra,
      el('p', { class: 'acct-actions' }, button('Add your own step', async () => { const x = await ask({ title: 'Your own step', body: 'It comes after the making.', fields: [{ name: 'name', label: 'Name, for example Glazing', required: true, max: '40' }, { name: 'days', label: 'Days', type: 'number', value: '2', min: '0' }], confirm: 'Add' }); if (x) { own.push({ after: 'making', weight: 10, ...x }); drawOwn(); } })),
      el('p', { class: 'hint' }, 'Confirming, planning, checking and packing get their usual days on top.')];
    const parcel = el('div', { class: 'qt-grid' }, field(ctl, 'fee', 'Delivery price in US dollars (0 = included)', { value: last ? usd(last.delivery) : '0.00', max: '12' }), field(ctl, 'country', 'To which country, two letters', { value: last?.country || r.country || '', max: '2' }), num('from', 'Days on the way, from', way[0], '0', '60'), num('to', 'Days on the way, to', way[1], '0', '60'));
    const end = [num('validDays', 'Valid for how many days?', r.values.valid_days, '1', String(r.values.max_valid_days)), field(ctl, 'message', 'A few words for the buyer (optional)', { type: 'textarea', max: '2000' }), field(ctl, 'files', 'Pictures (optional)', { type: 'files' })];
    const kind = () => { parcel.hidden = ctl.type.value === 'service'; add(); }; ctl.type.addEventListener('change', kind); ctl.fee.addEventListener('input', add); drawOwn(); drawPrice(); kind();
    // what is likely to stay with the seller, before the quote is sent
    hint = feeHint(commerce, () => ({ kind: ctl.type.value === 'service' ? 'creative-service' : 'custom-made', platform: r.platform, price: goods(), delivery: feeNow() || 0 }));
    hintHost.append(hint.node); hint.update();

    const hintHost = el('div');
    const f = el('form', { class: 'qt-form', novalidate: '' }, ...what, el('h3', { class: 'ms-h3' }, 'Work and delivery'), ...work, parcel, el('h3', { class: 'ms-h3' }, 'Price'), price, total, hintHost, ...end, err.n, el('p', { class: 'acct-actions' }, ok, button('Close', close)));
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); err.clear(); const v = (k) => ctl[k].value.trim(), n = (k) => Number(ctl[k].value), files = ctl.type.value === 'service', country = v('country').toUpperCase(), fee = feeNow();
      if (!v('includes')) return err.show('Please say what the buyer gets.', ctl.includes);
      if (!files && badCountry(country)) return err.show(COUNTRY, ctl.country); if (fee === null) return err.show('Enter the delivery price like 6.90.', ctl.fee);
      const lines = parts && parts.map((p) => ({ label: p.label.trim(), amountMinor: cents(p.value) })), single = parts ? null : cents(one.value);
      if (lines ? lines.some((x) => !x.label || !x.amountMinor) : !single) return err.show(lines ? 'Each part needs a name and a price like 120.00.' : 'Enter the price like 120.00.', price.querySelector('input'));
      const was = base.type === ctl.type.value ? base : {}, choice = { ...was, type: ctl.type.value, days: { ...(was.days || {}), materials: n('materialDays'), making: n('makingDays') }, design: ctl.design.checked, acceptance: ctl.acceptance.checked, extra: own };
      if (files) delete choice.ship_days; else choice.ship_days = [n('from'), n('to')];
      ok.disabled = true;
      try {
        const u = await upload([...ctl.files.files]); if (u.problem) return err.show(u.problem, ctl.files);
        const p = await sendIt({ after: r.versions.length, request: r.revision, includes: v('includes'), specs: specsOf(v('specs')), materials: v('materials') || null, ...(lines ? { lines } : { priceMinor: single }), currency: 'USD', deliveryFeeMinor: fee, country: files ? null : country, choice, validDays: n('validDays'), message: v('message') || null, media: u.ids });
        if (p) err.show(p === WORDS.QUOTE_CHANGED ? 'The buyer did something in the meantime. Press “Close” and read it before you send.' : p, ok);
      } finally { ok.disabled = false; }
    });
    return f;
  }

  async function one(id) {
    const host = el('div', { class: 'ff-page' }), r = await commerce.get('/quotes/' + id); if (r.status !== 'OK') return failed(r);
    const fill = (d) => host.replaceChildren(...[...banner(), ...draw(d, fill, host)].filter(Boolean)); fill(r.data);
    // a version that is being written is never taken away by a refresh; Commerce refuses it when something newer has come
    return [live(host, async () => { if (host.writing) return false; const n = await commerce.get('/quotes/' + id); if (n.status === 'OK') fill(n.data); return n.status === 'OK'; }), host];
  }
  /** On an order that came from a quote: what was agreed, for buyer and seller alike. */
  const agreed = (a) => (a ? panel('What was agreed', [...terms(a), el('p', { class: 'acct-actions' }, link('quotes', 'Open the quote', { class: 'btn btn-ghost' }, a.id))], { wide: true, hint: 'Version ' + a.version + ', accepted on ' + date(a.acceptedAt, true) }) : '');
  return { load, page, one, agreed, get count() { return count; } };
}
