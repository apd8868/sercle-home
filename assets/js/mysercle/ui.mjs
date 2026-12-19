// My Sercle UI helpers. Text is always added as text nodes (never parsed as markup).
const P = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  badge: 'M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  gauge: 'M4 18a8 8 0 1 1 16 0M12 18l4-6',
  cart: 'M3 4h2l2.4 11h10.4L20 7H6M9 20h.01M17 20h.01',
  quote: 'M4 4h16v12H9l-5 4zM8 8h8M8 12h5',
  bag: 'M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2',
  card: 'M3 6h18v12H3zM3 10h18M7 15h4',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5',
  store: 'M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16M9 20v-6h6v6',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  lock: 'M6 11h12v10H6zM8 11V8a4 4 0 0 1 8 0v3',
  sliders: 'M4 7h10M18 7h2M4 17h4M12 17h8M14 5v4M8 15v4',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0',
  spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6',
  help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4M12 17h.01'
};
export function ICONS(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'i'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
  const p = document.createElementNS(ns, 'path'); p.setAttribute('d', P[name] || P.grid); s.append(p); return s;
}

export function el(tag, attrs, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) if (v !== undefined && v !== null && v !== false) n.setAttribute(k, v);
  for (const k of kids.flat()) if (k !== '' && k !== null && k !== undefined) n.append(k);
  return n;
}

export function button(label, onClick, primary, cls) {
  const b = el('button', { type: 'button', class: cls || (primary ? 'btn btn-primary' : 'btn btn-ghost') }, label);
  b.addEventListener('click', async () => { b.disabled = true; try { await onClick(); } finally { b.disabled = false; } });
  return b;
}

export function panel(title, nodes, { wide, hint } = {}) {
  const id = 'p-' + Math.random().toString(36).slice(2, 8);
  return el('section', { class: 'panel' + (wide ? ' wide' : ''), 'aria-labelledby': id },
    el('div', { class: 'panel-head' }, el('div', {}, el('h2', { id }, title), hint ? el('p', { class: 'hint' }, hint) : '')), ...nodes);
}

export function notAvailable(title, summary, text, opts = {}) {
  return panel(title, [el('div', { class: 'empty ms-na' }, el('span', { class: 'pill ms-pill-na' }, 'Not available yet'), el('p', {}, summary), el('p', { class: 'hint' }, text))], opts);
}

export function facts(rows) {
  const dl = el('dl', { class: 'acct-facts ms-facts' });
  for (const r of rows.filter(Boolean)) dl.append(el('dt', {}, r[0]), el('dd', {}, r[1] ?? '—'));
  return dl;
}

/**
 * MASTER-030: the way back to a payment that was started and not finished. Commerce gives an order a payUrl only while this person can still
 * pay it; without one (null, or an older Commerce without the field) there is nothing to show. payPage checks the address.
 */
export function continuePayment(order, payPage, cls) {
  const url = order && order.payUrl ? payPage(order.payUrl) : null;
  if (!url) return '';
  const end = order.payBefore ? new Date(order.payBefore) : null;
  const until = end && !Number.isNaN(end.getTime()) ? 'Pay before ' + end.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }) : '';
  const a = el('a', { href: url, class: cls, 'aria-label': 'Continue payment: ' + order.title }, 'Continue payment');
  return el('span', { class: 'ms-continue' }, a, until ? el('small', { class: 'meta ms-block' }, until) : '');
}

/**
 * CHECKOUT-CORRECTION: an order's state in words, exactly as Commerce names it in `state`; nothing is worked out here. An older Commerce
 * sends only the coarse `status` (paid, refunded, pending, failed).
 */
export const ORDER_STATES = Object.freeze({ 'awaiting-payment': 'Awaiting payment', processing: 'Processing', paid: 'Paid', 'partially-refunded': 'Partially refunded', refunded: 'Refunded', expired: 'Expired', canceled: 'Cancelled', review: 'Under review', pending: 'Pending', failed: 'Failed' });
export const orderState = (o) => { const s = o.state || o.status; return Object.hasOwn(ORDER_STATES, s) ? ORDER_STATES[s] : s ? String(s) : '—'; };
export const ORDER_ID = /^ord_[\w-]{6,40}$/;

export function initials(profile) {
  const n = (profile && (profile.displayName || profile.handle)) || '';
  const parts = n.trim().split(/\s+/).filter(Boolean);
  const s = parts.length > 1 ? parts[0][0] + parts[1][0] : n.slice(0, 2);
  return (s || 'S').toUpperCase();
}

/** Accessible confirmation (native <dialog>). typed: the exact word the person must type. Resolves true/false. */
export function confirmDialog({ title, body, confirm, danger, typed }) {
  return new Promise((resolve) => {
    const id = 'd-' + Math.random().toString(36).slice(2, 8);
    const input = typed ? el('input', { id: id + '-i', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'characters' }) : null;
    const ok = el('button', { type: 'button', class: danger ? 'btn btn-danger' : 'btn btn-primary' }, confirm);
    const cancel = el('button', { type: 'button', class: 'btn btn-ghost' }, 'Cancel');
    const d = el('dialog', { class: 'ms-dialog', 'aria-labelledby': id },
      el('h2', { id }, title), el('p', {}, body),
      typed ? el('div', { class: 'field' }, el('label', { for: id + '-i' }, 'Type ' + typed + ' to confirm'), input) : '',
      el('p', { class: 'acct-actions' }, cancel, ok));
    if (typed) { ok.disabled = true; input.addEventListener('input', () => { ok.disabled = input.value.trim() !== typed; }); }
    const finish = (v) => { d.close(); d.remove(); resolve(v); };
    ok.addEventListener('click', () => finish(true));
    cancel.addEventListener('click', () => finish(false));
    d.addEventListener('cancel', (e) => { e.preventDefault(); finish(false); });
    document.body.append(d); d.showModal(); (input || cancel).focus();
  });
}
