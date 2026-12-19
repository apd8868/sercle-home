// A buyer's refund request for a DIGITAL order (SERCLE-GAP-045). Commerce decides everything: this page only asks, shows what Commerce
// answers, and moves no money. Made or shipped goods keep their own "Help, refund or dispute" path in the order tracking.
// Routes (Commerce docs/v1/PAYMENTS.md): GET|POST /v1/me/orders/ORDER/refund-request, POST .../answer, .../withdraw, .../appeal.
import { el, button, panel, facts, confirmDialog, continuePayment, orderState, ORDER_ID } from './ui.mjs';

export const TEXT_MAX = 300;   // the same limit Commerce keeps for a note, an answer and an appeal
export const REASONS = Object.freeze({ not_as_described: 'Not as described', cannot_open_or_use: 'Cannot open or use it', duplicate_purchase: 'Bought twice by mistake', not_received: 'Not delivered', other: 'Something else' });
const MADE_OR_SHIPPED = new Set(['physical-good', 'handmade', 'custom-made', 'creative-service']);
export const isDigitalKind = (kind) => !MADE_OR_SHIPPED.has(kind);
// Fixed by the Owner. No time to answer is named or promised anywhere on this page.
export const APPEAL_TEXT = 'Use the appeal button in this order, or write to support@sercle.com.';
const DOWN = 'This is not available right now. Nothing was changed. Please try again later.';
const WORDS = {
  UNKNOWN_ORDER: 'This order was not found.', NOT_REFUNDABLE: 'This order cannot be refunded in its current state.', NOT_DIGITAL: 'This order has its own help and refund path in Purchases.',
  INVALID_REASON: 'Please choose a reason from the list.', INVALID_TEXT: 'Please keep the text to ' + TEXT_MAX + ' characters or fewer.', TEXT_REQUIRED: 'Please write your answer first.',
  NOTHING_ASKED: 'Sercle is not asking for anything right now.', ALREADY_ANSWERED: 'This question has already been answered.', CASE_CLOSED: 'This request is already closed.',
  NO_APPEAL_POSSIBLE: 'This decision cannot be appealed.', UNKNOWN_REQUEST: 'There is no refund request for this order yet.',
  ACCOUNT_UNAVAILABLE: DOWN, COMMERCE_UNAVAILABLE: DOWN, CATALOG_UNAVAILABLE: DOWN, SESSION_INVALID: 'Your session has ended. Please reload the page and sign in again.', TOO_MANY_REQUESTS: 'Too many tries. Please wait a little and try again.'
};
const offline = () => typeof navigator !== 'undefined' && navigator.onLine === false;
/** A short plain sentence for a Commerce answer. Raw codes are never shown. */
export const words = (r) => (offline() ? 'You seem to be offline. Nothing was sent.' : (r && WORDS[r.code]) || 'This did not work. Nothing was changed. Please try again.');
const day = (v) => (v ? String(v).slice(0, 10) : '');
const ID = ORDER_ID;

export function createRefunds({ commerce, say, link, payPage = () => null }) {
  const path = (id, act) => '/orders/' + id + '/refund-request' + (act ? '/' + act : '');
  const heading = (text) => el('h3', { class: 'ms-h3', tabindex: '-1' }, text);

  function textField(id, label, help, required) {
    const area = el('textarea', { id, rows: '3', maxlength: String(TEXT_MAX), 'aria-describedby': id + '-h' });
    const count = el('span', { class: 'help', id: id + '-h' }, help + ' ' + TEXT_MAX + ' characters at most.');
    area.addEventListener('input', () => { count.textContent = help + ' ' + area.value.length + ' of ' + TEXT_MAX + ' characters.'; });
    return { area, node: el('div', { class: 'field' }, el('label', { for: id }, label), count, area), required };
  }

  // the form, or what became of the request: one host that is drawn again after every answer from Commerce
  function request(host, order, first) {
    const draw = (v, focus) => {
      const nodes = v ? status(v) : form();
      host.replaceChildren(...nodes);
      if (focus) { const h = host.querySelector('h3'); if (h) h.focus(); }
    };
    const reload = async (message) => {
      const g = await commerce.get(path(order.id));
      if (g.status === 'OK') { draw(g.data, true); if (message) say(message); return true; }
      return false;
    };
    const run = async (act, body, done) => {
      const r = await commerce.post(path(order.id, act), body);
      if (r.status !== 'OK') { say(words(r)); return r; }
      if (!(await reload(done))) say(done + ' ' + 'Reload the page to see the latest state.');
      return r;
    };

    function form() {
      const err = el('p', { class: 'error-box', role: 'alert', hidden: '' });
      const reason = el('select', { id: 'rf-reason', required: '' }, el('option', { value: '' }, 'Choose a reason'), ...Object.entries(REASONS).map(([k, t]) => el('option', { value: k }, t)));
      const note = textField('rf-note', 'Anything we should know? (optional)', 'Tell us what went wrong.');
      const send = el('button', { type: 'submit', class: 'btn btn-primary' }, 'Send request');
      const f = el('form', { novalidate: '', 'aria-label': 'Request a refund' },
        el('div', { class: 'field' }, el('label', { for: 'rf-reason' }, 'Why do you want a refund?'), reason), note.node, err,
        el('p', { class: 'hint' }, 'Nothing is refunded by sending this. Sercle looks at your request first.'), el('p', { class: 'acct-actions' }, send));
      f.addEventListener('submit', async (e) => {
        e.preventDefault(); err.hidden = true;
        if (!reason.value || !Object.hasOwn(REASONS, reason.value)) { err.textContent = WORDS.INVALID_REASON; err.hidden = false; reason.focus(); return; }
        send.disabled = true;
        const r = await commerce.post(path(order.id), { reason: reason.value, ...(note.area.value.trim() ? { text: note.area.value.trim() } : {}) });
        send.disabled = false;
        if (r.status !== 'OK') { err.textContent = words(r); err.hidden = false; say(words(r)); err.focus?.(); return; }
        if (!(await reload(r.data && r.data.alreadyOpen ? 'You already had a request open for this order.' : 'Your request was sent.'))) { err.textContent = 'Your request was sent, but its status cannot be shown right now. Please reload the page.'; err.hidden = false; }
      });
      return [heading('Request a refund'), f];
    }

    function status(v) {
      const out = [];
      const title = { open: 'Your request is with Sercle', info_requested: 'Sercle needs more from you', approved: 'Your refund request was approved', denied: 'Your refund request was not approved', appeal: 'Your appeal is with Sercle', withdrawn: 'You withdrew this request' }[v.state] || 'Your refund request';
      out.push(heading(title));
      const line = { open: 'Nothing is refunded until Sercle has looked at it.', info_requested: 'Please answer below so Sercle can go on.', approved: 'The refund is recorded under this order.', denied: 'You can appeal once.', appeal: 'Nothing is refunded until Sercle has looked at it again.', withdrawn: 'No refund will be made for this request.' }[v.state];
      if (line) out.push(el('p', {}, line));
      const rows = [['Status', title], v.decided_at && ['Decided', day(v.decided_at)]];
      if (v.state === 'denied' && v.reason_label) rows.push(['Reason', v.reason_label]);
      if (v.state === 'denied' && v.note) rows.push(['Note from Sercle', '“' + v.note + '”']);
      out.push(facts(rows));
      if (v.can_answer) {
        const err = el('p', { class: 'error-box', role: 'alert', hidden: '' });
        const answer = textField('rf-answer', 'Your answer', 'You can answer once for each question.', true);
        const send = el('button', { type: 'submit', class: 'btn btn-primary' }, 'Send answer');
        const left = Number.isInteger(v.rounds_left) && Number.isInteger(v.round) ? 'Question ' + v.round + ' of ' + (v.round + v.rounds_left) + '.' : '';
        const f = el('form', { novalidate: '', 'aria-label': 'Answer Sercle' }, el('blockquote', { class: 'ms-quote' }, v.info_requested_text || ''), left ? el('p', { class: 'hint' }, left) : '', answer.node, err, el('p', { class: 'acct-actions' }, send));
        f.addEventListener('submit', async (e) => {
          e.preventDefault(); err.hidden = true;
          const text = answer.area.value.trim();
          if (!text) { err.textContent = WORDS.TEXT_REQUIRED; err.hidden = false; answer.area.focus(); return; }
          send.disabled = true;
          const r = await commerce.post(path(order.id, 'answer'), { text });
          if (r.status !== 'OK') { send.disabled = r.code === 'ALREADY_ANSWERED'; err.textContent = words(r); err.hidden = false; say(words(r)); if (r.code === 'ALREADY_ANSWERED' || r.code === 'NOTHING_ASKED') await reload(); return; }
          if (!(await reload('Your answer was sent.'))) say('Your answer was sent. Reload the page to see the latest state.');
        });
        out.push(f);
      }
      const acts = [];
      if (v.can_appeal) acts.push(button('Appeal this decision', () => appeal()));
      if (v.can_withdraw) acts.push(button('Withdraw request', async () => {
        if (await confirmDialog({ title: 'Withdraw this request?', body: 'Nothing will be refunded for it. You cannot send another request for this order afterwards.', confirm: 'Withdraw request', danger: true })) await run('withdraw', {}, 'Your request was withdrawn.');
      }));
      if (acts.length) out.push(el('p', { class: 'acct-actions' }, ...acts));
      return out;
    }

    function appeal() {
      const err = el('p', { class: 'error-box', role: 'alert', hidden: '' });
      const note = textField('rf-appeal', 'What should Sercle look at again? (optional)', 'Write only what you want added.');
      const send = el('button', { type: 'submit', class: 'btn btn-primary' }, 'Send appeal');
      const f = el('form', { novalidate: '', 'aria-label': 'Appeal' }, note.node, err, el('p', { class: 'acct-actions' }, send));
      f.addEventListener('submit', async (e) => {
        e.preventDefault(); err.hidden = true; send.disabled = true;
        const text = note.area.value.trim(), r = await commerce.post(path(order.id, 'appeal'), text ? { text } : {});
        if (r.status !== 'OK') { send.disabled = false; err.textContent = words(r); err.hidden = false; say(words(r)); if (r.code === 'NO_APPEAL_POSSIBLE') await reload(); return; }
        if (!(await reload('Your appeal was sent.'))) say('Your appeal was sent. Reload the page to see the latest state.');
      });
      host.append(f); note.area.focus();
    }
    return { draw };
  }

  /** The page of one order: its facts and, for a digital order, the refund panel. */
  async function page(id) {
    const back = el('p', { class: 'acct-actions' }, link('purchases', 'Back to Purchases', { class: 'btn btn-ghost' }));
    const fail = (text) => [panel('Order', [el('p', { class: 'error-box', role: 'alert' }, text), back], { wide: true })];
    if (!ID.test(id || '')) return fail(WORDS.UNKNOWN_ORDER);
    // One direct read of this order (Commerce GET /v1/me/orders/ORDER). Only an older Commerce without that route (route-level NOT_FOUND, or NOT_AVAILABLE) falls back to the purchases list.
    const direct = await commerce.get('/orders/' + id);
    let order = null;
    if (direct.status === 'OK') order = direct.data && direct.data.order && direct.data.order.id === id ? direct.data.order : null;
    else if (direct.code === 'UNKNOWN_ORDER') order = null;
    else if (direct.status === 'NOT_AVAILABLE' || direct.code === 'NOT_FOUND') {
      // Fallback only. The list is newest first and comes in pages: an older order is on a later page, so follow the pages (at most 25) until it is found.
      let r = await commerce.read('purchases');
      for (let n = 0; ; n++) {
        if (r.status !== 'OK') return fail(offline() ? words() : DOWN);
        order = ((r.data && r.data.orders) || []).find((o) => o.id === id) || null;
        if (order || !r.nextCursor || n >= 24) break;
        r = await commerce.read('purchases', { cursor: r.nextCursor });
      }
    } else return fail(offline() ? words() : DOWN);
    if (!order) return fail(WORDS.UNKNOWN_ORDER);
    const unpaid = continuePayment(order, payPage, 'btn btn-primary');
    const details = panel('Order details', [facts([['Item', order.title], ['Date', day(order.at)], ['Status', orderState(order)], ['Order', order.id]]), unpaid ? el('p', { class: 'acct-actions' }, unpaid) : ''], { wide: true });
    if (!isDigitalKind(order.kind)) return [details, panel('Help, refund or dispute', [el('p', {}, 'This is made or shipped goods. Its help, refund and dispute steps are in the order tracking. Open the order from Purchases.'), back], { wide: true })];
    const host = el('div', { class: 'ms-refund', 'aria-live': 'polite' });
    const ui = request(host, order);
    const g = await commerce.get(path(id));
    if (g.status === 'OK') ui.draw(g.data);
    else if (g.code === 'UNKNOWN_REQUEST') {
      if (order.status === 'paid') ui.draw(null);
      else host.replaceChildren(el('p', {}, order.status === 'refunded' ? 'This order was refunded.' : ['expired', 'canceled'].includes(order.state) ? 'This order was not paid, so there is nothing to refund.' : 'A refund can be requested once the order is paid.'));
    } else host.replaceChildren(el('p', { class: 'error-box', role: 'alert' }, words(g)), el('p', { class: 'acct-actions' }, button('Try again', async () => { host.replaceChildren(); await retry(); })));
    async function retry() { const n = await commerce.get(path(id)); if (n.status === 'OK') ui.draw(n.data); else if (n.code === 'UNKNOWN_REQUEST' && order.status === 'paid') ui.draw(null); else host.replaceChildren(el('p', { class: 'error-box', role: 'alert' }, words(n))); }
    return [details, panel('Refund', [host, el('p', { class: 'hint' }, 'Digital items only. ' + APPEAL_TEXT)], { wide: true }), back];
  }
  return { page };
}
