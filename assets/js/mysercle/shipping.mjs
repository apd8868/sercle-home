// My Sercle ↔ Sercle Shipping Center (SERCLE-COMMERCE-FULFILLMENT-002): rates, labels, printing, drop-off, pickup and returns inside the
// Fulfillment Studio, and the parcel view that buyer and seller share. Every price, date, place and scan comes from Sercle Commerce.
// Rules of the screen: what a person says and what a carrier scanned never look the same; a missing position is said, never drawn.
import { el, button, panel, facts, confirmDialog } from './ui.mjs';
import { formatMoney } from './commerce.mjs';

export const SHIPPING_WORDS = {
  SENDER_ADDRESS_REQUIRED: 'First enter the address you send from, under Settings.', INVALID_PARCEL: 'Check the size and the weight of the parcel.', INVALID_ADDRESS: 'Check the address: name, street, town and a two-letter country code are needed.', QUOTE_EXPIRED: 'These prices are older than 30 minutes. Please compare again.', RATE_CHANGED: 'The price has changed. Please compare again.',
  PROVIDER_REFUSED: 'The shipping service said no. No label was bought and nothing was charged.', LABEL_IN_PROGRESS: 'A label for this item is being checked. It is never bought twice; look again in a minute.', LABEL_COSTS_MORE_THAN_SALE: 'This label costs more than you earn with this order.', LABEL_ABOVE_LIMIT: 'This label is above the limit for one label.',
  LABEL_NOT_AVAILABLE: 'This label was cancelled or is not ready.', LABEL_CLOSED: 'This parcel has arrived. Its label holds an address and cannot be opened any more.', CARRIER_HAS_IT: 'The carrier already has this parcel.', PROVIDER_NO_ANSWER: 'The shipping service has not answered yet. Sercle keeps asking. Do not use this label until then.', VOID_REFUSED: 'The carrier does not take this label back.', SHIPPING_NOT_OPEN: 'Buying labels is not open yet.', LABEL_CURRENCY_NOT_SUPPORTED: 'Labels can be bought here only for orders in US dollars. Enter your own label under Orders.',
  ALREADY_DELIVERED: 'This item has already been delivered.', BUYER_IS_DECIDING: 'The buyer is looking at it now. Please wait for the answer.', CARRIER_REPORTS_THIS_PARCEL: 'The carrier reports this parcel itself. Nothing can be entered by hand.', SELLER_NOT_ACTIVE: 'Your seller account is not active now.', TOO_MANY_FILES_TODAY: 'You have sent many files today. Please continue tomorrow.',
  ONE_CARRIER_PER_PICKUP: 'One pickup is for one carrier. Choose parcels of the same carrier.', SERVICE_HAS_NO_PICKUP: 'One of these services has no pickup. Bring that parcel to a drop-off point.', SLOT_GONE: 'This time is no longer offered. Please choose again.', PICKUP_HAS_STARTED: 'The pickup time has begun. It cannot be changed here any more.', PICKUP_ALREADY_BOOKED: 'A pickup is already booked for one of these parcels.',
  PLACE_DOES_NOT_TAKE_IT: 'This place does not take a parcel of this size.', CUSTOMS_INCOMPLETE: 'For another country, say what it is and where it was made.', INVALID_TARIFF_CODE: 'A tariff code has 6 to 10 digits. You can leave it empty.', NOTHING_TO_RETURN: 'This item has not been sent yet.', RETURN_ALREADY_OPEN: 'There is already a return label for this item.', CANNOT_SEND_AGAIN: 'Only a lost parcel, or one that came back, can be sent again.', BOX_NAME_REQUIRED: 'Give the box a name.', INVALID_PRINT: 'Choose at least one label.'
};
const IN = 25.4, LB = 453.592;
const r1 = (v) => Math.round(v * 10) / 10;
const key = () => 'ship-' + crypto.randomUUID();
const SVC = { usps: 'USPS', ups: 'UPS', fedex: 'FedEx', dhl: 'DHL' };

export function createShipping({ commerce, say, link, tools }) {
  const { ask, chip, meta, date, when, days, words, send, input, source, choices } = tools;
  const S = { view: 'ship', forms: new Map(), picked: new Set(), format: null }; // what the seller is filling in; kept while the page is open
  const time = (v) => new Date(v).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
  const weekday = (v) => new Date(v).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  const slot = (a, b, exact) => weekday(a) + (exact === false ? ', during the day' : ', ' + time(a) + '–' + time(b));
  const sum = (list) => formatMoney({ amountMinor: list.reduce((n, m) => n + m.amountMinor, 0), currency: 'USD' });

  /** A dialog with cards to choose one from. options: [{ value, title, lines, right, off }]. `send(value, fields)` may return a text to show. */
  function pick({ title, body, options, fields = [], confirm, send: go, value }) {
    return new Promise((resolve) => {
      const id = 'k-' + Math.random().toString(36).slice(2, 8), err = el('p', { class: 'error-box', role: 'alert', hidden: '' }), ctl = {}, first = value || (options.find((o) => !o.off) || {}).value;
      const cards = options.map((o, n) => { const i = el('input', { type: 'radio', name: id, value: o.value, id: id + n, disabled: o.off ? '' : null }); i.checked = o.value === first; return el('label', { class: 'ff-card' + (o.off ? ' ff-off' : ''), for: id + n }, i, el('span', {}, el('strong', {}, o.title), ...(o.lines || []).filter(Boolean).map((l) => meta(l))), o.right ? el('span', { class: 'ff-card-r' }, o.right) : ''); });
      const ok = el('button', { type: 'submit', class: 'btn btn-primary' }, confirm), no = el('button', { type: 'button', class: 'btn btn-ghost' }, 'Cancel');
      const form = el('form', { novalidate: '' }, el('div', { class: 'ff-cards', role: 'radiogroup', 'aria-labelledby': id }, ...cards), ...fields.map((f) => { ctl[f.name] = input({ ...f, id: id + f.name }); return el('div', { class: 'field' }, el('label', { for: id + f.name }, f.label), ctl[f.name]); }), err, el('p', { class: 'acct-actions' }, no, ok));
      const d = el('dialog', { class: 'ms-dialog ff-dialog', 'aria-labelledby': id }, el('h2', { id }, title), ...[].concat(body || []).map((t) => (typeof t === 'string' ? el('p', {}, t) : t)), form), end = (v) => { d.close(); d.remove(); resolve(v); };
      form.addEventListener('submit', async (e) => { e.preventDefault(); const c = form.querySelector('input[type=radio]:checked'); if (!c) return; ok.disabled = true; const p = await go(c.value, Object.fromEntries(fields.map((f) => [f.name, ctl[f.name].value.trim()]))); ok.disabled = false; if (p) { err.textContent = p; err.hidden = false; } else end(c.value); });
      no.addEventListener('click', () => end(null)); d.addEventListener('cancel', (e) => { e.preventDefault(); end(null); });
      document.body.append(d); d.showModal(); (form.querySelector('input:checked') || ok).focus();
    });
  }
  // A paper from Commerce: shown from memory and saved by the browser, never by a public link
  async function paper(path, body) {
    const r = await commerce.file(path, body); if (r.status !== 'OK') { say(words(r)); return false; }
    const a = el('a', { href: r.url, download: r.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(r.url), 60000); return true;
  }
  async function preview(path, title, actions = []) {
    const r = await commerce.file(path); if (r.status !== 'OK') { say(words(r)); return; }
    const close = el('button', { type: 'button', class: 'btn btn-ghost' }, 'Close'), d = el('dialog', { class: 'ms-dialog ff-zoom ff-paper', 'aria-label': title }, el('img', { src: r.url, alt: title }), el('p', { class: 'acct-actions' }, close, ...actions)), end = () => { d.close(); d.remove(); URL.revokeObjectURL(r.url); };
    close.addEventListener('click', end); d.addEventListener('cancel', end); document.body.append(d); d.showModal();
  }

  // ---------- the parcel, the same for buyer and seller ----------
  const WAY = [['label', 'Label'], ['handed', 'Handed over'], ['accepted', 'Carrier has it'], ['in_transit', 'In transit'], ['out_for_delivery', 'Out for delivery'], ['delivered', 'Delivered']];
  const AT = { label_created: 0, waiting_drop_off: 0, pickup_booked: 0, waiting_carrier: 1, accepted: 2, in_transit: 3, out_for_delivery: 4, delivered: 5 };
  function way(s) {
    const seen = (c) => s.events.some((e) => e.source === 'carrier' && e.code === c), at = AT[s.step] ?? Math.max(1, ...['accepted', 'in_transit', 'out_for_delivery'].map((c, i) => (seen(c) ? i + 2 : 0)));
    const said = s.handover && s.handover.claimedAt && !s.handedOverAt;
    return el('ol', { class: 'ff-way' }, ...WAY.map(([k, t], i) => el('li', { class: i < at || (i === at && at === 5) ? 'ff-past' : i === at ? (said && i === 1 ? 'ff-said' : 'ff-here') : '', 'aria-current': i === at ? 'step' : null }, el('i', { 'aria-hidden': 'true' }), el('span', {}, k === 'delivered' && s.kind === 'return' ? 'Back at the seller' : t))));
  }
  function handText(s, seller) {
    const h = s.handover; if (!h || s.handedOverAt) return null; const who = s.kind === 'return' ? (seller ? 'The buyer says' : 'You said') : seller ? 'You said' : 'The seller says';
    if (h.claimedAt) return who + ': handed over on ' + when(h.claimedAt) + '. The carrier has not scanned it yet.';
    if (h.method === 'pickup') return 'Pickup booked: ' + slot(h.from, h.to, h.exact) + (s.step === 'waiting_carrier' ? '. The carrier has not scanned it yet.' : '');
    return h.place ? 'To be brought to ' + h.place.name + ', ' + h.place.address : 'To be brought to a drop-off point';
  }
  function parcel(s, { seller = false, note = null, closed = false, actions = [] } = {}) {
    const open = !s.deliveredAt && !s.replaced, bad = ['problem', 'back_at_sender'].includes(s.step), moves = s.etaHistory.filter((e, i, l) => i && e.eta.slice(0, 10) !== l[i - 1].eta.slice(0, 10));
    const eta = open && s.eta ? el('div', { class: 'ff-eta' }, el('span', { class: 'l' }, s.etaSource === 'carrier' ? 'The carrier expects' : 'Estimate of the service'), el('strong', {}, weekday(s.eta)), s.window ? el('strong', {}, time(s.window.from) + '–' + time(s.window.to)) : '', meta(s.window ? 'Time window from the carrier' : s.windowOffered ? 'A time window comes on the delivery day, if the carrier gives one' : 'This carrier gives a day, no time window')) : '';
    return panel(s.replaced ? 'Earlier parcel with ' + s.carrier : (s.kind === 'return' ? 'Return with ' : 'Parcel with ') + s.carrier, [
      el('p', { class: 'ff-state' }, chip(s.kind === 'return' && s.step === 'delivered' ? 'Back at the seller' : s.stepName, bad ? 'bad' : s.step === 'delivered' ? 'ok' : s.step === 'cancelled' ? 'off' : 'ask')),
      open && s.automatic && !bad ? way(s) : '', eta,
      handText(s, seller) && open ? el('p', { class: 'ff-why' }, handText(s, seller)) : '',
      facts([['Tracking number', s.tracking || 'None'], s.service && ['Service', s.service], s.lastPlace && ['Last scan', s.lastPlace.place + ', ' + when(s.lastPlace.at)], ['Last news', when(s.updatedAt)], ['Reported by', s.source === 'carrier' ? 'Carrier' : s.source === 'seller' ? (seller ? 'You' : 'Seller') : 'Sercle: no scan yet'], s.items > 1 && ['In this parcel', s.items + ' items of the order']]),
      s.contact && s.contact.failingSince ? el('p', { class: 'ff-why ff-nowhy' }, 'The carrier has not answered since ' + when(s.contact.failingSince) + '. This is the last known state. Missing scans are added when it answers again.') : '',
      s.sellerSaysDeliveredAt && !s.deliveredAt && !closed ? el('p', { class: 'hint' }, 'The seller says it was delivered. There is no scan from a carrier.') : '',
      moves.length ? el('details', {}, el('summary', {}, 'The expected day has changed ' + (moves.length === 1 ? 'once' : moves.length + ' times')), el('ul', { class: 'ff-mini' }, ...s.etaHistory.map((e) => el('li', {}, date(e.at) + ': ' + weekday(e.eta) + (e.source === 'carrier' ? ' · carrier' : ' · estimate when the label was made'))))) : '',
      el('ol', { class: 'ff-events' }, ...s.events.slice().reverse().map((e) => el('li', {}, el('span', {}, el('strong', {}, e.text), e.place ? ' · ' + e.place : '', e.detail ? meta(e.detail) : ''), el('span', { class: 'meta' }, source(e.source, seller), ' ' + when(e.at))))),
      open && s.automatic && s.handedOverAt && !s.livePosition ? el('p', { class: 'hint' }, 'No map: this carrier reports scans, not the position of the vehicle.') : '',
      actions.length || (note && !s.automatic && !closed) ? el('p', { class: 'acct-actions' }, ...actions, note && !s.automatic && !closed ? button('Add what you know', () => note(s)) : '') : ''
    ], { hint: s.replaced === 'voided' ? 'This label was cancelled.' : s.replaced ? 'The item was sent again. This parcel stays in the record.' : s.automatic ? (seller ? 'Buyer and seller see the same.' : 'The seller sees the same.') + ' From the carrier (simulated).' : 'Entered by the seller. Sercle does not follow this carrier.' });
  }

  // ---------- drop-off and pickup ----------
  async function dropOff(base, ids, done, title) {
    const r = base.buyer ? await commerce.get('/fulfillment/returns/' + ids[0] + '/places') : await commerce.get('/studio/shipping/shipments/' + ids[0] + '/places'); if (r.status !== 'OK') { say(words(r)); return; }
    await pick({ title: title || 'Where do you bring it?', body: 'These places take this service of ' + r.data.carrier + '.', confirm: 'Bring it here', options: r.data.places.map((p) => ({ value: p.id, title: p.name, lines: [p.kind + ' · ' + p.address, p.hours, p.takes ? p.needs : 'Does not take a parcel of this size'], right: p.km + ' km', off: !p.takes })),
      send: async (v) => { const x = await commerce.post(base.buyer ? '/fulfillment/returns/dropoff' : '/studio/shipping/dropoff', base.buyer ? { shipment: ids[0], place: v } : { shipments: ids, place: v }); if (x.status !== 'OK') return words(x); say('Saved. Print the label and fix it to the parcel.'); done(); return null; } });
  }
  async function pickup(ids, done, replaces) {
    const r = await commerce.post('/studio/shipping/pickup-options', { shipments: ids }); if (r.status !== 'OK') { say(words(r)); return; }
    const can = r.data.groups.filter((g) => g.shipments.length && g.slots.length), not = r.data.groups.flatMap((g) => g.without); if (!can.length) { say(not.length ? not[0].service + ': ' + not[0].text : 'No pickup times are offered now.'); return; }
    for (const g of can) { // one carrier after the other: each carrier comes for its own parcels
      const k = key(), a = r.data.address;
      await pick({ title: 'Pickup by ' + g.carrierName, confirm: 'Book this pickup', body: [g.text, el('p', {}, g.shipments.length + (g.shipments.length === 1 ? ' parcel' : ' parcels') + ' at ' + a.line1 + ', ' + a.city + '.'), g.without.length ? el('p', { class: 'ff-why ff-nowhy' }, g.without.length + ' not included: ' + g.without[0].service + ' has no pickup.') : ''].filter(Boolean),
        options: g.slots.map((s) => ({ value: s.id, title: slot(s.from, s.to, s.exact), lines: [s.exact ? null : 'The carrier gives no time of day'], right: s.fee ? formatMoney(s.fee) : 'Free' })), fields: [{ name: 'place', label: 'Where are the parcels? (optional)', max: '120' }],
        send: async (v, f) => { const x = await commerce.post('/studio/shipping/pickups', { shipments: g.shipments, slot: v, place: f.place || null, replaces: replaces || null, key: k }); if (x.status !== 'OK') return words(x); say(x.data.state === 'booked' ? 'Booked. Confirmation ' + x.data.confirmation + '.' : 'The answer is not here yet. Press again in a moment; it is not booked twice.'); if (x.data.state !== 'booked') return 'Not confirmed yet.'; done(); return null; } });
    }
  }

  // ---------- the center ----------
  function center(d, redraw, reload) {
    const us = d.prefs.units === 'us', L = us ? 'in' : 'cm', W = us ? 'lb' : 'kg', mm = (v) => Math.round(Number(v) * (us ? IN : 10)), g = (v) => Math.round(Number(v) * (us ? LB : 1000)), show = (v) => String(r1(v / (us ? IN : 10))), showG = (v) => String(Math.round((v / (us ? LB : 1000)) * 100) / 100);
    S.format ??= d.prefs.format;
    const labels = d.labels.filter((l) => !l.returning), open = labels.filter((l) => l.state === 'bought' && l.track && !l.track.handedOverAt && !l.track.deliveredAt), booked = d.pickups.filter((p) => ['booked', 'asking', 'no_scan'].includes(p.state));
    const views = [['ship', 'To ship', d.orders.length], ['labels', 'Labels and hand-over', open.length], ['pickups', 'Pickups', booked.length], ['settings', 'Settings', null]], bar = el('div', { class: 'ms-chips', role: 'group', 'aria-label': 'Shipping Center' }, ...views.map(([k, t, n]) => { const b = el('button', { type: 'button', class: 'pill', 'aria-pressed': String(S.view === k) }, t + (n ? ' ' + n : '')); b.addEventListener('click', () => { S.view = k; redraw(d); }); return b; }));
    const top = el('section', { class: 'panel wide' }, el('div', { class: 'panel-head' }, el('div', {}, el('h2', {}, 'Shipping Center'), el('p', { class: 'hint' }, 'Compare carriers, buy and print labels, hand over, follow.')), d.simulated ? chip('Test labels only', 'bad') : ''), bar,
      ...d.silent.map((s) => el('p', { class: 'ff-why ff-nowhy' }, s.carrier + ' has not answered since ' + when(s.since) + '. The last known states are shown.')),
      d.prefs.from ? '' : el('p', { class: 'ff-why ff-nowhy' }, 'First enter the address you send from. ', button('Go to settings', () => { S.view = 'settings'; redraw(d); })));
    return [top, ...{ ship: toShip, labels: handOver, pickups, settings }[S.view]()];

    // ----- to ship: size, rates, label -----
    function toShip() {
      if (!d.orders.length) return [panel('To ship', [el('p', { class: 'empty' }, 'Nothing to ship now. Orders appear here when they are being packed.')], { wide: true })];
      const forms = d.orders.map((o) => {
        let f = S.forms.get(o.orderId); if (!f) { const p = o.jobs.length === 1 ? o.jobs[0].lastParcel : null; f = { on: new Set(o.jobs.map((j) => j.id)), l: p ? show(p.l) : '', w: p ? show(p.w) : '', h: p ? show(p.h) : '', g: p ? showG(p.g) : '', known: !!p, cover: false, quote: null, rate: null, customs: null, error: null, key: null }; S.forms.set(o.orderId, f); }
        for (const k of [...f.on]) if (!o.jobs.some((j) => j.id === k)) f.on.delete(k); if (!f.on.size) o.jobs.forEach((j) => f.on.add(j.id)); return { o, f };
      });
      const ready = (x) => [x.f.l, x.f.w, x.f.h, x.f.g].every((v) => Number(v) > 0) && x.f.on.size, body = (x) => ({ jobs: [...x.f.on], parcel: { l: mm(x.f.l), w: mm(x.f.w), h: mm(x.f.h), g: g(x.f.g) }, insured: x.f.cover ? x.f.quote?.value.amountMinor ?? x.f.value ?? 0 : 0, customs: x.f.customs });
      async function rates(list) {
        const use = list.filter(ready); if (!use.length) { say('Enter size and weight for at least one parcel.'); return; }
        const r = await commerce.post('/studio/shipping/quotes', { rows: use.map(body) }); if (r.status !== 'OK') { say(words(r)); return; }
        for (const [i, x] of use.entries()) { const a = r.data.results[i]; x.f.error = a.ok ? null : a.error; if (a.ok) { x.f.quote = a.quote; x.f.value = a.quote.value.amountMinor; x.f.rate = a.quote.best?.key ?? null; x.f.key = key(); } else x.f.quote = null; }
        const c = use.find((x) => x.f.error === 'CUSTOMS_INCOMPLETE'); redraw(d); if (c) await customs(c, list);
      }
      async function customs(x, list) {
        const v = await ask({ title: 'Another country: what is in the parcel?', body: 'The papers for customs are printed with the label.', fields: [{ name: 'description', label: 'What it is, in English', required: true, max: '60', value: x.o.jobs[0].title }, { name: 'origin', label: 'Made in (two letters, for example US)', required: true, max: '2', value: 'US' }, { name: 'hs', label: 'Tariff code (optional)', max: '10' }], confirm: 'Continue' });
        if (v) { x.f.customs = { items: [...x.f.on].map(() => ({ description: v.description, origin: v.origin.toUpperCase(), hs: v.hs || null })) }; await rates(list); }
      }
      const chosen = (x) => x.f.quote && x.f.quote.rates.find((r) => r.key === x.f.rate), packed = (x) => x.o.jobs.filter((j) => x.f.on.has(j.id)).every((j) => j.packed);
      async function buy(list) {
        const use = list.filter((x) => chosen(x) && packed(x) && x.f.quote.address.usable); if (!use.length) { say('Nothing is ready to buy yet.'); return; }
        const late = use.filter((x) => chosen(x).late); let why = {};
        if (late.length) { why = await ask({ title: late.length === 1 ? 'This arrives later than expected' : late.length + ' parcels arrive later than expected', body: 'The buyer sees the new date and your reason. The original promise stays on the order.', fields: [{ name: 'reason', label: 'Why does the date move?', type: 'select', options: [['', 'Choose a reason'], ...Object.entries(choices().reasons)], required: true }, { name: 'reasonNote', label: 'A few words for the buyer (optional)', max: '300' }], confirm: 'Continue' }); if (!why) return; }
        if (!await confirmDialog({ title: use.length === 1 ? 'Buy this label?' : 'Buy ' + use.length + ' labels?', body: 'Total ' + sum(use.map((x) => chosen(x).price)) + '. It is taken from what you earn with ' + (use.length === 1 ? 'this order' : 'these orders') + '. Printing again costs nothing.' + (d.simulated ? ' This is a test: no postage is bought.' : ''), confirm: use.length === 1 ? 'Buy label' : 'Buy ' + use.length + ' labels' })) return;
        const r = await commerce.post('/studio/shipping/labels', { rows: use.map((x) => ({ quote: x.f.quote.id, rate: x.f.rate, last: x.o.jobs.every((j) => x.f.on.has(j.id)) && !x.f.more, key: x.f.key, ...(chosen(x).late ? why : {}) })) }); if (r.status !== 'OK') { say(words(r)); return; }
        let good = 0; S.picked.clear(); for (const [i, x] of use.entries()) { const a = r.data.results[i]; if (a.ok) { good++; S.forms.delete(x.o.orderId); if (a.label.state === 'bought') S.picked.add(a.label.id); } else { x.f.error = a.error; if (['QUOTE_EXPIRED', 'RATE_CHANGED', 'PROVIDER_REFUSED'].includes(a.error)) x.f.quote = null; } }
        say(good + (good === 1 ? ' label' : ' labels') + ' ready to print' + (good < use.length ? ', ' + (use.length - good) + ' not' : '') + '.'); if (good === use.length) S.view = 'labels'; await reload();
      }
      const n = forms.filter(ready).length, sel = forms.filter((x) => chosen(x) && packed(x) && x.f.quote.address.usable);
      const all = forms.length > 1 ? el('section', { class: 'panel wide ff-batch' }, el('div', {}, el('strong', {}, forms.length + ' parcels to send'), meta(sel.length ? sel.length + ' ready to buy, total ' + sum(sel.map((x) => chosen(x).price)) : n + ' with size and weight')), el('p', { class: 'acct-actions' }, button('Compare carriers for all', () => rates(forms), !sel.length), sel.length ? button('Buy ' + sel.length + (sel.length === 1 ? ' label' : ' labels'), () => buy(forms), true) : '')) : '';
      return [all, ...forms.map((x) => card(x))];

      function card(x) {
        const { o, f } = x, id = 'ss-' + o.orderId.slice(-6), num = (k, label, w) => { const i = el('input', { id: id + k, type: 'number', min: '0', step: 'any', inputmode: 'decimal', value: f[k] }); i.addEventListener('input', () => { f[k] = i.value; f.quote = null; f.error = null; }); return el('div', { class: 'field ff-n' }, el('label', { for: id + k }, label + ' (' + w + ')'), i); };
        const boxes = d.prefs.boxes.length ? el('div', { class: 'field ff-n ff-wide' }, el('label', { for: id + 'b' }, 'Box'), (() => { const s = el('select', { id: id + 'b' }, el('option', { value: '' }, 'Own size'), ...d.prefs.boxes.map((b) => { const p = el('option', { value: b.id }, b.name); if (show(b.l) === f.l && show(b.w) === f.w && show(b.h) === f.h) p.selected = true; return p; })); s.addEventListener('change', () => { const b = d.prefs.boxes.find((y) => y.id === s.value); if (b) { Object.assign(f, { l: show(b.l), w: show(b.w), h: show(b.h), quote: null }); redraw(d); } }); return s; })()) : '';
        const items = o.jobs.map((j) => { const c = el('input', { type: 'checkbox', value: j.id }); c.checked = f.on.has(j.id); c.disabled = o.jobs.length === 1; c.addEventListener('change', () => { if (c.checked) f.on.add(j.id); else f.on.delete(j.id); f.quote = null; redraw(d); }); return el('div', { class: 'ff-item' }, el('label', { class: 'ff-check' }, c, ' ' + j.title), j.packed ? chip('Packed', 'ok') : button('It is packed', async () => { const p = await send('/studio/jobs/' + j.id + '/finish', {}, () => reload(), 'Packed. You can buy the label now.'); if (p) say(p); }, false, 'btn btn-ghost ms-btn-s')); });
        const cover = el('input', { type: 'checkbox' }); cover.checked = f.cover; cover.addEventListener('change', async () => { f.cover = cover.checked; if (f.quote) await rates([x]); });
        const q = f.quote, due = o.jobs.map((j) => j.due).sort()[0], asking = o.jobs.some((j) => j.asking);
        return panel('Order ' + o.orderId.slice(-6) + ' · to ' + [o.city, o.region, o.country !== 'US' ? o.country : null].filter(Boolean).join(', '), [
          ...items, asking ? el('p', { class: 'ff-why' }, 'A label is being checked with the shipping service. It is never bought twice.') : '',
          el('div', { class: 'ff-size' }, boxes, num('l', 'Length', L), num('w', 'Width', L), num('h', 'Height', L), num('g', 'Weight', W)), f.known && !q ? el('p', { class: 'hint' }, 'Size and weight from the last parcel of this item.') : '',
          el('label', { class: 'ff-check' }, cover, ' Insure for the full value'), f.error ? el('p', { class: 'error-box', role: 'alert' }, words({ code: f.error })) : '',
          q ? quote(x, q) : el('p', { class: 'acct-actions' }, button('Compare carriers', () => rates([x]), forms.length === 1))], { wide: true, hint: 'Expected by the buyer: ' + date(due) });
      }
      function other(f, rows) { const d2 = el('details', {}, el('summary', {}, 'All other services (' + rows.length + ')'), el('div', { class: 'ff-cards' }, ...rows)); d2.open = !!f.open; d2.addEventListener('toggle', () => { f.open = d2.open; }); return d2; }
      function quote(x, q) {
        const f = x.f, r = chosen(x), a = q.address, t = q.to, many = forms.length > 1; // many parcels: the chosen service is open, the others are one tap away
        const rows = q.rates.map((v) => { const i = el('input', { type: 'radio', name: q.id, value: v.key }); i.checked = v.key === f.rate; i.addEventListener('change', () => { f.rate = v.key; f.key = key(); redraw(d); }); return el('label', { class: 'ff-card' }, i, el('span', {}, el('strong', {}, SVC[v.carrier] + ' ' + v.service), v.key === q.best?.key ? chip('Suggested', 'ok') : '', v.late ? chip('After the expected day', 'bad') : '', meta('Arrives ' + weekday(v.arrives) + ' · ' + days(v.days) + ' on the way'), meta(v.pickup ? 'Pickup: ' + v.pickupText + (v.pickupFee ? ' ' + formatMoney(v.pickupFee) : '') : 'Drop-off only: ' + v.dropOff.join(', ').toLowerCase()), meta('Covered up to ' + formatMoney(v.covered) + (v.insurance ? ', ' + formatMoney(v.insurance) + ' in the price' : ''))), el('span', { class: 'ff-card-r' }, formatMoney(v.price))); });
        return el('div', {}, el('div', { class: 'ff-addr' }, el('div', {}, el('strong', {}, 'Send to'), meta([t.name, t.line1, t.line2, [t.city, t.region, t.postal].filter(Boolean).join(' '), t.country].filter(Boolean).join(', '))), chip(a.state === 'ok' ? 'Address checked' : a.usable ? 'Postcode corrected' : 'Address problem', a.usable ? 'ok' : 'bad')),
          a.state === 'ok' ? '' : el('p', { class: 'ff-why' + (a.usable ? '' : ' ff-nowhy') }, a.message + (a.usable ? ' The label uses the carrier’s spelling; the order is not changed.' : ' Ask the buyer for the right address before you buy a label.'), a.usable ? '' : ' ', a.usable ? '' : link('seller', 'Write to the buyer', {}, [...f.on][0])),
          q.best ? el('p', { class: 'hint' }, 'Suggested: ' + q.best.why) : el('p', { class: 'empty' }, 'No service takes this parcel.'), el('div', { class: 'ff-cards', role: 'radiogroup', 'aria-label': 'Services' }, ...(many && r ? [rows[q.rates.indexOf(r)], rows.length > 1 ? other(f, rows.filter((_, i) => q.rates[i] !== r)) : ''] : rows)), meta('Prices are valid until ' + time(q.expiresAt) + '. All services that the shipping service returned are shown, the cheapest first.'),
          el('p', { class: 'acct-actions' }, packed(x) ? button('Buy label' + (r ? ' · ' + formatMoney(r.price) : ''), () => buy([x]), forms.length === 1) : el('span', { class: 'hint' }, 'You can buy the label when everything in it is packed.'), button('Compare again', () => rates([x]))));
      }
    }

    // ----- labels: print, hand over, cancel -----
    function handOver() {
      const now = labels.filter((l) => l.state === 'buying' || l.printable || (l.state === 'bought' && l.track && !l.track.deliveredAt)), past = labels.filter((l) => !now.includes(l)), usable = now.filter((l) => l.printable); for (const k of [...S.picked]) if (!usable.some((l) => l.id === k)) S.picked.delete(k);
      const sel = usable.filter((l) => S.picked.has(l.id)), hand = sel.filter((l) => !l.track.handedOverAt), ids = hand.map((l) => l.shipmentId), fmt = input({ id: 'ss-format', type: 'select', value: S.format, options: Object.entries(d.formats) }); fmt.addEventListener('change', () => { S.format = fmt.value; });
      const every = el('input', { type: 'checkbox' }); every.checked = usable.length > 0 && sel.length === usable.length; every.addEventListener('change', () => { S.picked = new Set(every.checked ? usable.map((l) => l.id) : []); redraw(d); });
      const one = new Set(hand.map((l) => l.carrier + l.service)).size === 1;
      const tools2 = usable.length ? el('section', { class: 'panel wide ff-batch' }, el('div', {}, el('label', { class: 'ff-check' }, every, ' ' + (sel.length ? sel.length + ' chosen' : 'Choose all')), el('div', { class: 'field' }, el('label', { for: 'ss-format' }, 'Paper'), fmt)),
        el('p', { class: 'acct-actions' }, button(sel.length > 1 ? 'Print ' + sel.length + ' labels' : 'Print label', async () => { if (!sel.length) { say('Choose at least one label.'); return; } if (await paper('/studio/shipping/print', { labels: sel.map((l) => l.id), format: S.format })) { say('The file is saved. Print it at 100 %. Nothing was bought.'); await reload(); } }, true), button('Packing slips', async () => { if (!sel.length) { say('Choose at least one label.'); return; } if (await paper('/studio/shipping/print', { labels: sel.map((l) => l.id), format: S.format, paper: 'slips' })) say('The packing slips are saved. They show no prices.'); }),
          hand.length ? button('Book a pickup', () => pickup(ids, reload)) : '', hand.length && one ? button('Choose a drop-off point', () => dropOff({}, ids, reload)) : '', hand.some((l) => !l.track.handover?.claimedAt) ? button('I handed them over', async () => { if (!await confirmDialog({ title: 'Handed over?', body: 'The buyer sees “the seller says”. The parcel counts as sent only when the carrier has scanned it.', confirm: 'Yes, handed over' })) return; const x = await commerce.post('/studio/shipping/handed', { shipments: ids }); if (x.status !== 'OK') { say(words(x)); return; } say('Saved. Waiting for the first scan of the carrier.'); await reload(); }) : '')) : '';
      return [tools2, panel('Labels', [now.length ? el('ul', { class: 'ff-rows' }, ...now.map(row)) : el('p', { class: 'empty' }, 'No open labels.')], { wide: true, hint: 'A printed label is not a sent parcel. “The carrier has it” comes from the first scan.' }), past.length ? panel('Earlier', [el('ul', { class: 'ff-rows' }, ...past.slice(0, 20).map(row))], { wide: true }) : ''];
    }
    function row(l) {
      const c = el('input', { type: 'checkbox', 'aria-label': 'Choose label ' + (l.tracking || '') }); c.checked = S.picked.has(l.id); c.addEventListener('change', () => { if (c.checked) S.picked.add(l.id); else S.picked.delete(l.id); redraw(d); });
      const t = l.track, m = l.money, step = l.state === 'buying' ? 'Being checked: not bought twice' : l.state === 'given_back' ? 'Given back: the order had changed' : l.void ? (l.void.state === 'refunded' ? 'Cancelled, money is back' : 'Cancelled, waiting for the money') : t ? t.stepName : '', bad = t && ['problem', 'back_at_sender'].includes(t.step);
      return el('li', { class: 'ff-row ff-label' }, l.printable ? c : '', el('div', { class: 'ff-row-t' }, link('seller', l.titles.join(' + '), { class: 'ff-link' }, l.jobs[0]), meta(l.carrierName + ' ' + l.service + (l.city ? ' · ' + l.city : '')), meta((l.tracking || '') + (l.prints ? ' · printed ' + (l.prints === 1 ? 'once' : l.prints + ' times') : l.printable ? ' · not printed yet' : '')), t && t.handover && !t.handedOverAt && !l.void ? meta(handText({ ...t }, true)) : '',
        el('details', {}, el('summary', {}, 'Cost ' + formatMoney(m.seller)), facts([['Label', formatMoney(m.postage)], m.insurance.amountMinor && ['Insurance', formatMoney(m.insurance)], ...m.reasons.map((x) => ['Corrected by the carrier', formatMoney(x.amount) + ' · ' + x.reason]), m.refunded.amountMinor && ['Given back', formatMoney(m.refunded)], ['The buyer paid for shipping', m.buyer], ['Sercle adds', formatMoney(m.sercle)], ['Taken from your earnings', formatMoney(m.seller)]]))),
        el('div', { class: 'ff-row-s' }, chip(step, bad ? 'bad' : t && t.step === 'delivered' ? 'ok' : l.void ? 'off' : 'ask'), t && t.eta && !t.deliveredAt && !l.void ? meta('Expected ' + date(t.eta)) : '', l.printable ? button('Preview', () => preview('/studio/shipping/labels/' + l.id + '/preview', 'Label ' + l.tracking), false, 'btn btn-ghost ms-btn-s') : '',
          l.canVoid ? button('Cancel label', async () => { if (!await confirmDialog({ title: 'Cancel this label?', body: 'Only if it is not used. The cost comes back to you when the carrier has agreed; with USPS that can take some days.', confirm: 'Cancel label', danger: true })) return; const x = await commerce.post('/studio/shipping/labels/' + l.id + '/void', {}); if (x.status !== 'OK') { say(words(x)); return; } say(x.data.void.state === 'refunded' ? 'Cancelled. The cost was given back.' : 'Cancelled. The refund is on its way.'); S.picked.delete(l.id); await reload(); }, false, 'btn btn-ghost ms-btn-s') : ''));
    }

    // ----- pickups -----
    function pickups() {
      const STATE = { booked: ['Booked', 'ok'], asking: ['Being checked', 'ask'], cancelled: ['Cancelled', 'off'], done: ['Picked up: scanned by the carrier', 'ok'], no_scan: ['No scan: did they come?', 'bad'] };
      return [panel('Pickups', [d.pickups.length ? el('ul', { class: 'ff-rows' }, ...d.pickups.map((p) => el('li', { class: 'ff-row' }, el('div', { class: 'ff-row-t' }, el('strong', {}, slot(p.from, p.to, p.exact)), meta(p.carrierName + ' · ' + p.parcels + (p.parcels === 1 ? ' parcel' : ' parcels') + ' · ' + (p.fee ? formatMoney(p.fee) : 'free')), meta((p.address || '') + (p.place ? ' · ' + p.place : '')), p.confirmation ? meta('Confirmation ' + p.confirmation) : ''),
        el('div', { class: 'ff-row-s' }, chip(...STATE[p.state]), p.state === 'booked' && p.from > d.asOf ? button('Change time', () => pickup(p.shipments, reload, p.id), false, 'btn btn-ghost ms-btn-s') : '', p.state === 'no_scan' ? button('Book again', () => pickup(p.shipments, reload), false, 'btn btn-ghost ms-btn-s') : '', p.state === 'booked' && p.from > d.asOf ? button('Cancel', async () => { if (!await confirmDialog({ title: 'Cancel this pickup?', body: 'The labels stay valid. You can bring the parcels to a drop-off point or book again.', confirm: 'Cancel pickup', danger: true })) return; const x = await commerce.post('/studio/shipping/pickups/' + p.id + '/cancel', {}); if (x.status !== 'OK') { say(words(x)); return; } say('The pickup is cancelled.' + (p.fee ? ' The fee was given back.' : '')); await reload(); }, false, 'btn btn-ghost ms-btn-s') : '')))) : el('p', { class: 'empty' }, 'No pickups. Choose labels and press “Book a pickup”.')], { wide: true, hint: 'Each carrier offers its own days and times. A pickup is done only when the parcels were scanned.' })];
    }

    // ----- settings -----
    function settings() {
      const p = d.prefs, save = async (b, t) => { const x = await commerce.post('/studio/shipping/prefs', b); if (x.status !== 'OK') { say(words(x)); return; } say(t); S.forms.clear(); if (b.format) S.format = b.format; await reload(); }, a = p.from || {}, ctl = {};
      const F = [['name', 'Name or shop', '80'], ['line1', 'Street and number', '120'], ['line2', 'More (optional)', '120'], ['city', 'Town', '60'], ['region', 'State', '60'], ['postal', 'Postcode', '16'], ['country', 'Country (two letters)', '2']], addr = el('form', { class: 'ms-form', novalidate: '' }, ...F.map(([k, l, max]) => { ctl[k] = input({ id: 'ss-a-' + k, value: a[k] || (k === 'country' ? 'US' : ''), max }); return el('div', { class: 'field' }, el('label', { for: 'ss-a-' + k }, l), ctl[k]); }), el('p', { class: 'acct-actions' }, el('button', { type: 'submit', class: 'btn btn-primary' }, 'Save address')));
      addr.addEventListener('submit', (e) => { e.preventDefault(); save({ from: Object.fromEntries(F.map(([k]) => [k, k === 'country' ? ctl[k].value.trim().toUpperCase() : ctl[k].value.trim() || null])) }, 'Saved.'); });
      const addBox = () => ask({ title: 'A box you use often', fields: [{ name: 'name', label: 'Name', required: true, max: '40' }, ...['Length', 'Width', 'Height'].map((t, i) => ({ name: 'lwh'[i], label: t + ' (' + L + ')', type: 'text', required: true, max: '6' })), { name: 'e', label: 'Weight of the empty box (' + W + ', optional)', max: '6' }], confirm: 'Add', send: async (v) => { const x = await commerce.post('/studio/shipping/prefs', { boxes: [...p.boxes, { name: v.name, l: mm(v.l), w: mm(v.w), h: mm(v.h), empty_g: v.e ? g(v.e) : 0 }] }); if (x.status !== 'OK') return words(x); say('Box added.'); await reload(); return null; } });
      const choice = (k, label, options) => { const s = input({ id: 'ss-p-' + k, type: 'select', value: p[k], options }); s.addEventListener('change', () => save({ [k]: s.value }, 'Saved.')); return el('div', { class: 'field' }, el('label', { for: 'ss-p-' + k }, label), s); };
      return [panel('You send from', [p.from_check ? el('p', {}, chip(p.from_check.state === 'ok' ? 'Address checked' : 'Please check this address', p.from_check.state === 'ok' ? 'ok' : 'bad'), p.from_check.message ? ' ' + p.from_check.message + (p.from_check.suggestion ? ' The carrier has ' + p.from_check.suggestion.postal + '.' : '') : '') : '', addr], { hint: 'Printed on labels and used for pickups. Buyers do not see it on their pages.' }),
        panel('Your boxes', [p.boxes.length ? el('ul', { class: 'list' }, ...p.boxes.map((b) => el('li', {}, el('span', {}, el('strong', {}, b.name), meta([b.l, b.w, b.h].map(show).join(' × ') + ' ' + L + (b.empty_g ? ' · empty ' + showG(b.empty_g) + ' ' + W : ''))), button('Remove', () => save({ boxes: p.boxes.filter((y) => y.id !== b.id) }, 'Removed.'), false, 'btn btn-ghost ms-btn-s')))) : el('p', { class: 'hint' }, 'Save the boxes you use, and choose them with one tap.'), el('p', { class: 'acct-actions' }, button('Add a box', addBox))]),
        panel('What you prefer', [el('div', { class: 'ms-form' }, choice('prefer', 'Suggest', Object.entries(d.prefer)), choice('format', 'Paper for labels', Object.entries(d.formats)), choice('units', 'Sizes and weights', [['us', 'Inches and pounds'], ['metric', 'Centimetres and kilograms']])),
          el('fieldset', { class: 'ff-only' }, el('legend', {}, 'Suggest only these carriers (none ticked: all)'), ...d.carriers.map((c) => { const i = el('input', { type: 'checkbox', value: c.id }); i.checked = p.only.includes(c.id); i.addEventListener('change', () => save({ only: i.checked ? [...p.only, c.id] : p.only.filter((y) => y !== c.id) }, 'Saved.')); return el('label', { class: 'ff-check' }, i, ' ' + c.name); }))], { hint: 'The suggestion looks at price and date only. You always see every service.' }),
        panel('Your real time on the way', [d.transit ? facts([['Parcels counted', String(d.transit.parcels)], ['Middle', days(d.transit.middle)], ['8 of 10 arrive within', days(d.transit.most)]]) : el('p', { class: 'hint' }, 'Shown after your first delivered parcels.')], { hint: 'From first scan to delivery. Sercle warns you when you promise less than this.' })];
    }
  }

  // ---------- returns and sending again (from the page of one order) ----------
  async function makeReturn(j, done) {
    const v = await ask({ title: 'Return label for the buyer', body: 'The buyer prints it or has it printed at a drop-off point. You pay for it only when it is used.', fields: [['l', 'Length (in)', '12'], ['w', 'Width (in)', '9'], ['h', 'Height (in)', '6'], ['g', 'Weight (lb)', '3']].map(([name, label, value]) => ({ name, label, value, required: true, max: '6' })), confirm: 'See prices' }); if (!v) return;
    const r = await commerce.post('/studio/shipping/quotes', { rows: [{ jobs: [j.id], returning: true, parcel: { l: Math.round(v.l * IN), w: Math.round(v.w * IN), h: Math.round(v.h * IN), g: Math.round(v.g * LB) } }] }), q = r.status === 'OK' ? r.data.results[0] : null; if (!q || !q.ok) { say(words(q ? { code: q.error } : r)); return; }
    const k = key(); await pick({ title: 'Which service brings it back?', body: 'From ' + q.quote.to.city + ' to you. Not charged until the first scan.', confirm: 'Send the label to the buyer', value: q.quote.best.key, options: q.quote.rates.map((x) => ({ value: x.key, title: SVC[x.carrier] + ' ' + x.service, lines: [days(x.days) + ' on the way · ' + x.dropOff.join(', ')], right: formatMoney(x.price) })),
      send: async (rate) => { const x = await commerce.post('/studio/shipping/labels', { rows: [{ quote: q.quote.id, rate, key: k }] }), a = x.status === 'OK' ? x.data.results[0] : null; if (!a || !a.ok) return words(a ? { code: a.error } : x); say('The buyer has the return label now.'); done(); return null; } });
  }
  const sendAgain = (s, done) => ask({ title: 'Send it again?', body: 'A new parcel goes out. The buyer sees the new date and your reason; the first parcel stays in the record.', fields: [{ name: 'reason', label: 'Why does the date move?', type: 'select', options: [['', 'Choose a reason'], ...Object.entries(choices().reasons)], value: 'carrier', required: true }, { name: 'reasonNote', label: 'A few words for the buyer (optional)', max: '300' }], confirm: 'Send again', send: async (v) => { const x = await commerce.post('/studio/shipping/shipments/' + s.id + '/again', v); if (x.status !== 'OK') return words(x); say('It is back under “To ship”.'); done(); return null; } });
  /** The return parcel on the buyer's page: the paper, the place, and their own word. */
  function returnActions(s, done) {
    if (!s.printable || s.handedOverAt) return [];
    return [button('Show the label', () => preview('/fulfillment/returns/' + s.labelId + '/preview', 'Return label ' + s.tracking, [button('Save to print', () => paper('/fulfillment/returns/print', { label: s.labelId, format: 'pdf_letter' }), true)]), true), button('Where can I bring it?', () => dropOff({ buyer: true }, [s.id], done)), s.handover && s.handover.claimedAt ? '' : button('I handed it over', async () => { const x = await commerce.post('/fulfillment/returns/handed', { shipment: s.id }); if (x.status !== 'OK') { say(words(x)); return; } say('Thank you. Waiting for the first scan of the carrier.'); done(); })];
  }

  // ---------- keeps an open page in step: a light question every few seconds, the full data only when something changed ----------
  function live(host, reload) {
    let version = null, at = null, busy = false; const word = el('span', { role: 'status' }, 'Updates by itself'), clock = el('span', { 'aria-hidden': 'true' }), line = el('p', { class: 'ff-live' }, el('i', { 'aria-hidden': 'true' }), word, clock); // only a change of the connection is read aloud, not every check
    const tell = (ok) => { const t = ok ? 'Updates by itself' : 'No connection. Trying again…'; line.classList.toggle('ff-lost', !ok); if (word.textContent !== t) word.textContent = t; clock.textContent = ok ? '· checked ' + new Date().toLocaleTimeString('en-GB') : ''; };
    const free = () => !document.querySelector('dialog[open]') && !host.querySelector(':active') && // never redrawn under a finger or an open window
      !(host.contains(document.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) && document.activeElement.type !== 'checkbox' && document.activeElement.type !== 'radio');
    const tick = async () => {
      if (!host.isConnected) { if (at) clearInterval(timer); return; } at = true; if (document.hidden || busy) return; busy = true;
      try { const r = await commerce.get('/fulfillment/pulse'); tell(r.status === 'OK'); if (r.status === 'OK') { if (version === null) version = r.data.version; else if (version !== r.data.version && free()) { if (await reload()) version = r.data.version; } } } finally { busy = false; }
    };
    const timer = setInterval(tick, commerce.synthetic ? 3000 : 15000); setTimeout(tick, 300); return line;
  }
  return { center, parcel, makeReturn, sendAgain, returnActions, live, show: (view) => { S.view = view; } };
}
