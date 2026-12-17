// Refund request page of a digital order (GAP-045): stubbed Commerce, a very small fake DOM. No network, no browser.
import assert from 'node:assert/strict';
import test from 'node:test';

class Node_ {
  constructor(tag) { this.tag = tag; this.attrs = {}; this.children = []; this.listeners = {}; this._text = ''; this.value = ''; this.disabled = false; this.hidden = false; this.focused = false; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'hidden') this.hidden = true; }
  getAttribute(k) { return this.attrs[k] ?? null; }
  append(...k) { for (const x of k) this.children.push(typeof x === 'string' ? { text: x } : x); }
  replaceChildren(...k) { this.children = []; this.append(...k); }
  remove() { const i = document.body.children.indexOf(this); if (i >= 0) document.body.children.splice(i, 1); }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  set textContent(t) { this.children = []; this._text = String(t); this.hidden = false; }
  get textContent() { return this._text + this.children.map((c) => (c.text ?? c.textContent)).join(''); }
  focus() { this.focused = true; }
  showModal() {} close() {}
  all(out = []) { for (const c of this.children) if (!c.text) { out.push(c); c.all(out); } return out; }
  find(fn) { return this.all().find(fn); }
  querySelector(sel) { return this.find((n) => n.tag === sel); }
  async fire(t, ev = {}) { for (const f of this.listeners[t] || []) await f({ preventDefault() {}, ...ev }); }
}
globalThis.document = { createElement: (t) => new Node_(t), createElementNS: (_, t) => new Node_(t), body: new Node_('body') };

const { createRefunds, REASONS, APPEAL_TEXT } = await import('../assets/js/mysercle/refunds.mjs');

const ID = 'ord_abcdef123456';
const ORDER = { id: ID, at: '2026-12-01T10:00:00Z', title: 'Field recordings', kind: 'music', platform: 'audio', total: { amountMinor: 900, currency: 'USD' }, status: 'paid' };
const view = (o) => ({ state: 'open', outcome: null, reason_code: null, reason_label: null, note: null, rounds_left: 3, decided_at: null, can_answer: false, can_withdraw: true, can_appeal: false, appeal: null, ...o });
const DENIED = view({ state: 'denied', outcome: 'denied', reason_code: 'used_or_downloaded', reason_label: 'The item was used or downloaded as described', note: 'Checked the log', decided_at: '2026-12-10T09:00:00Z', can_withdraw: false, can_appeal: true, appeal: { channel: 'support_case', text_key: 'appeal_default' } });

// A stub of the Commerce client: `routes` maps "METHOD path" to a response or a function.
function setup(routes, orders = [ORDER]) {
  const calls = [], said = [], reads = [];
  const answer = (m, p, b) => { calls.push([m, p, b]); const r = routes[m + ' ' + p]; const x = typeof r === 'function' ? r(b) : r; if (x === undefined) throw new Error('unexpected ' + m + ' ' + p); return x; };
  const commerce = { read: async (a) => { reads.push(a); return { status: 'OK', data: { orders } }; }, get: async (p) => (p === '/orders/' + ID && !routes['GET ' + p] ? (orders.find((o) => o.id === ID) ? { status: 'OK', data: { order: orders.find((o) => o.id === ID) } } : { status: 'ERROR', code: 'UNKNOWN_ORDER' }) : answer('GET', p)), post: async (p, b) => answer('POST', p, b) };
  const refunds = createRefunds({ commerce, say: (t) => said.push(t), link: (slug, label) => { const a = new Node_('a'); a.append(label); return a; } });
  return { refunds, calls, said, reads };
}
const P = '/orders/' + ID + '/refund-request';
const root = async (s) => { const nodes = await s.refunds.page(ID); const h = new Node_('div'); h.append(...nodes); return h; };
const byText = (n, tag, t) => n.find((x) => x.tag === tag && x.textContent === t);
const NONE = { status: 'ERROR', code: 'UNKNOWN_REQUEST' };
const ok = (data) => ({ status: 'OK', data });

test('the refund panel is not shown for made or shipped goods', async () => {
  for (const kind of ['physical-good', 'handmade', 'custom-made', 'creative-service']) {
    const s = setup({}, [{ ...ORDER, kind }]); const n = await root(s);
    assert.ok(!n.textContent.includes('Request a refund'), kind); assert.equal(s.calls.length, 0, 'no refund request is read'); assert.ok(n.textContent.includes('Help, refund or dispute'));
  }
});

test('a digital order with no request shows the form; submit sends a reason code and note, then shows the status', async () => {
  let sent = false;
  const s = setup({ ['GET ' + P]: () => (sent ? ok(view()) : NONE), ['POST ' + P]: (b) => { sent = true; return ok({ orderId: ID, requested: true, alreadyOpen: false, message: 'x' }); } });
  const n = await root(s); assert.ok(n.textContent.includes('Request a refund'));
  const sel = n.find((x) => x.tag === 'select'); assert.deepEqual(sel.children.slice(1).map((o) => o.attrs.value), Object.keys(REASONS));
  const note = n.find((x) => x.tag === 'textarea'); assert.equal(note.attrs.maxlength, '300');
  const form = n.find((x) => x.tag === 'form');
  await form.fire('submit'); assert.ok(n.textContent.includes('Please choose a reason'), 'no reason: nothing sent'); assert.equal(s.calls.filter((c) => c[0] === 'POST').length, 0);
  sel.value = 'not_as_described'; note.value = '  Wrong file  ';
  await form.fire('submit');
  assert.deepEqual(s.calls.find((c) => c[0] === 'POST').slice(1), [P, { reason: 'not_as_described', text: 'Wrong file' }]);
  assert.ok(n.textContent.includes('Your request is with Sercle')); assert.ok(s.said.includes('Your request was sent.'));
  assert.equal(n.find((x) => x.tag === 'h3' && x.focused)?.textContent, 'Your request is with Sercle', 'focus moves to the new status');
  assert.ok(n.find((x) => x.attrs['aria-live'] === 'polite'));
});

test('open: status and Withdraw; withdraw asks first, then shows withdrawn', async () => {
  let v = view();
  const s = setup({ ['GET ' + P]: () => ok(v), ['POST ' + P + '/withdraw']: () => { v = view({ state: 'withdrawn', outcome: 'withdrawn', can_withdraw: false }); return ok(v); } });
  const n = await root(s); assert.ok(n.textContent.includes('Nothing is refunded until Sercle has looked at it.'));
  assert.ok(!byText(n, 'button', 'Appeal this decision'));
  const clicked = byText(n, 'button', 'Withdraw request').fire('click');   // waits for the person's answer
  const dlg = document.body.children.find((c) => c.tag === 'dialog'); assert.ok(dlg, 'a confirmation is asked');
  await dlg.find((x) => x.tag === 'button' && x.textContent === 'Withdraw request').fire('click');
  await clicked;
  assert.ok(n.textContent.includes('You withdrew this request')); assert.ok(!byText(n, 'button', 'Withdraw request'));
});

test('information requested: the text, an answer box, rounds, and one answer per round', async () => {
  let v = view({ state: 'info_requested', round: 1, rounds_left: 2, info_requested_text: 'Which file does not open?', can_answer: true });
  const s = setup({ ['GET ' + P]: () => ok(v), ['POST ' + P + '/answer']: (b) => { assert.deepEqual(b, { text: 'track2.wav' }); v = view(); return ok(v); } });
  const n = await root(s);
  assert.ok(n.textContent.includes('Which file does not open?')); assert.ok(n.textContent.includes('Question 1 of 3.'));
  const form = n.find((x) => x.tag === 'form' && x.attrs['aria-label'] === 'Answer Sercle'), box = form.find((x) => x.tag === 'textarea');
  await form.fire('submit'); assert.ok(n.textContent.includes('Please write your answer first.'));
  box.value = 'track2.wav'; await form.fire('submit');
  assert.ok(!n.textContent.includes('Which file does not open?'), 'answered: the box is gone'); assert.ok(n.textContent.includes('Your request is with Sercle'));
});

test('a second answer for the same question is refused in plain words', async () => {
  const v = view({ state: 'info_requested', round: 1, rounds_left: 2, info_requested_text: 'Which?', can_answer: true });
  const s = setup({ ['GET ' + P]: () => ok(v), ['POST ' + P + '/answer']: () => ({ status: 'ERROR', code: 'ALREADY_ANSWERED' }) });
  const n = await root(s); const form = n.find((x) => x.tag === 'form' && x.attrs['aria-label'] === 'Answer Sercle'); form.find((x) => x.tag === 'textarea').value = 'again';
  await form.fire('submit'); assert.ok(s.said.includes('This question has already been answered.')); assert.ok(!s.said.join().includes('ALREADY_ANSWERED'));
});

test('approved shows the outcome and no buttons', async () => {
  const s = setup({ ['GET ' + P]: () => ok(view({ state: 'approved', outcome: 'approved', can_withdraw: false, decided_at: '2026-12-09T00:00:00Z' })) });
  const n = await root(s); assert.ok(n.textContent.includes('Your refund request was approved')); assert.ok(n.textContent.includes('2026-12-09'));
  assert.ok(!n.find((x) => x.tag === 'button' && /Withdraw|Appeal/.test(x.textContent)));
});

test('denied shows the reason and the note, the fixed appeal text, and one appeal', async () => {
  let v = DENIED;
  const s = setup({ ['GET ' + P]: () => ok(v), ['POST ' + P + '/appeal']: (b) => { assert.deepEqual(b, { text: 'I never opened it' }); v = view({ state: 'appeal', can_withdraw: true }); return ok(v); } });
  const n = await root(s);
  assert.ok(n.textContent.includes('Your refund request was not approved')); assert.ok(n.textContent.includes('The item was used or downloaded as described')); assert.ok(n.textContent.includes('Checked the log'));
  assert.equal(APPEAL_TEXT, 'Use the appeal button in this order, or write to support@sercle.com.'); assert.ok(n.textContent.includes(APPEAL_TEXT));
  await byText(n, 'button', 'Appeal this decision').fire('click');
  const form = n.find((x) => x.tag === 'form' && x.attrs['aria-label'] === 'Appeal'); form.find((x) => x.tag === 'textarea').value = 'I never opened it';
  await form.fire('submit');
  assert.ok(n.textContent.includes('Your appeal is with Sercle')); assert.ok(!byText(n, 'button', 'Appeal this decision'), 'appealed once only');
});

test('a denied case that cannot be appealed has no appeal button', async () => {
  const s = setup({ ['GET ' + P]: () => ok({ ...DENIED, can_appeal: false }) });
  const n = await root(s); assert.ok(!byText(n, 'button', 'Appeal this decision')); assert.ok(n.textContent.includes('support@sercle.com'));
});

test('404 order, refused kinds and 503 are shown in plain words, never as codes', async () => {
  const none = setup({}, []); assert.ok((await root(none)).textContent.includes('This order was not found.'));
  const gone = setup({ ['GET ' + P]: () => ({ status: 'ERROR', code: 'UNKNOWN_ORDER' }) }); assert.ok((await root(gone)).textContent.includes('This order was not found.'));
  const down = setup({ ['GET ' + P]: () => ({ status: 'ERROR', code: 'ACCOUNT_UNAVAILABLE' }) }); const d = await root(down);
  assert.ok(d.textContent.includes('Nothing was changed')); assert.ok(!/ACCOUNT_UNAVAILABLE|UNKNOWN_/.test(d.textContent)); assert.ok(byText(d, 'button', 'Try again'));
  const post = setup({ ['GET ' + P]: () => NONE, ['POST ' + P]: () => ({ status: 'ERROR', code: 'NOT_DIGITAL' }) }); const p = await root(post);
  p.find((x) => x.tag === 'select').value = 'other'; await p.find((x) => x.tag === 'form').fire('submit');
  assert.ok(p.textContent.includes('has its own help and refund path')); assert.ok(!p.textContent.includes('NOT_DIGITAL'));
  const lost = setup({ ['GET ' + P]: () => NONE, ['POST ' + P]: () => ({ status: 'ERROR', code: 'COMMERCE_UNAVAILABLE' }) }); const l = await root(lost);
  l.find((x) => x.tag === 'select').value = 'other'; await l.find((x) => x.tag === 'form').fire('submit');
  assert.ok(l.textContent.includes('Nothing was changed')); assert.ok(l.find((x) => x.tag === 'select'), 'the form stays so the person can try again');
});

test('the order is read directly: one request, no scan of the purchases list', async () => {
  const s = setup({ ['GET ' + P]: () => NONE }); const n = await root(s);
  assert.deepEqual(s.reads, [], 'purchases are not read'); assert.ok(n.textContent.includes('Request a refund'));
  const seen = []; const d = createRefunds({ commerce: { read: async () => { throw new Error('no scan'); }, get: async (p) => { seen.push(p); return p === '/orders/' + ID ? { status: 'OK', data: { order: ORDER } } : NONE; }, post: async () => NONE }, say() {}, link: () => new Node_('a') });
  const h = new Node_('div'); h.append(...await d.page(ID)); assert.equal(seen.filter((p) => p === '/orders/' + ID).length, 1); assert.ok(h.textContent.includes('Field recordings'));
});

test('direct read: unknown order, offline and an unreadable answer', async () => {
  const mk = (get, read) => createRefunds({ commerce: { read: read || (async () => { throw new Error('no scan'); }), get, post: async () => NONE }, say() {}, link: () => new Node_('a') });
  const text = async (r) => { const h = new Node_('div'); h.append(...await r.page(ID)); return h.textContent; };
  assert.ok((await text(mk(async () => ({ status: 'ERROR', code: 'UNKNOWN_ORDER' })))).includes('This order was not found.'));
  const down = await text(mk(async () => ({ status: 'ERROR', code: 'COMMERCE_UNAVAILABLE' }))); assert.ok(down.includes('Nothing was changed')); assert.ok(!down.includes('not found'));
  assert.ok((await text(mk(async () => ({ status: 'ERROR', code: 'SESSION_INVALID' })))).includes('Nothing was changed'));
  assert.ok((await text(mk(async () => ({ status: 'OK', data: { order: { ...ORDER, id: 'ord_otherother99' } } })))).includes('This order was not found.'), 'an answer for another id is not used');
});

test('an older Commerce without the direct route: fall back to the bounded purchases scan', async () => {
  for (const old of [{ status: 'ERROR', code: 'NOT_FOUND' }, { status: 'NOT_AVAILABLE' }]) {
    const asked = [];
    const r = createRefunds({ commerce: { read: async (a, o = {}) => { asked.push(o.cursor || null); return o.cursor === 'c1' ? { status: 'OK', data: { orders: [ORDER] } } : { status: 'OK', data: { orders: [] }, nextCursor: 'c1' }; }, get: async (p) => (p === '/orders/' + ID ? old : NONE), post: async () => NONE }, say() {}, link: () => new Node_('a') });
    const h = new Node_('div'); h.append(...await r.page(ID)); assert.deepEqual(asked, [null, 'c1']); assert.ok(h.textContent.includes('Request a refund'));
  }
  let n = 0; const endless = createRefunds({ commerce: { read: async () => { n++; return { status: 'OK', data: { orders: [] }, nextCursor: 'again' }; }, get: async () => ({ status: 'ERROR', code: 'NOT_FOUND' }), post: async () => NONE }, say() {}, link: () => new Node_('a') });
  const h = new Node_('div'); h.append(...await endless.page(ID)); assert.equal(n, 25); assert.ok(h.textContent.includes('This order was not found.'));
});

test('purchases that cannot be read fail closed', async () => {
  const s = setup({}); s.refunds = createRefunds({ commerce: { read: async () => ({ status: 'ERROR', code: 'COMMERCE_UNAVAILABLE' }), get: async () => ({ status: 'ERROR', code: 'NOT_FOUND' }) }, say() {}, link: () => new Node_('a') });
  const n = await root(s); assert.ok(n.textContent.includes('Nothing was changed')); assert.ok(!n.textContent.includes('Request a refund'));
});

test('an order on a later page of the purchases list is still found', async () => {
  const s = setup({ ['GET ' + P]: () => NONE }); const asked = [];
  s.refunds = createRefunds({ commerce: { read: async (area, o = {}) => { asked.push(o.cursor || null); return o.cursor === 'c2' ? { status: 'OK', data: { orders: [ORDER] } } : { status: 'OK', data: { orders: [] }, nextCursor: o.cursor === 'c1' ? 'c2' : 'c1' }; },
    get: async (p) => (p === '/orders/' + ID ? { status: 'ERROR', code: 'NOT_FOUND' } : NONE), post: async () => NONE }, say() {}, link: () => new Node_('a') });
  const n = await root(s); assert.deepEqual(asked, [null, 'c1', 'c2']); assert.ok(!n.textContent.includes('This order was not found.')); assert.ok(n.textContent.includes('Request a refund'));
  const none = createRefunds({ commerce: { read: async () => ({ status: 'OK', data: { orders: [] }, nextCursor: 'again' }), get: async () => ({ status: 'ERROR', code: 'NOT_FOUND' }), post: async () => NONE }, say() {}, link: () => new Node_('a') });
  const h = new Node_('div'); h.append(...await none.page(ID)); assert.ok(h.textContent.includes('This order was not found.'), 'a list that never ends stops after a bounded number of pages');
});

test('no response time is promised anywhere, in any state', async () => {
  const states = [view(), view({ state: 'info_requested', round: 1, info_requested_text: 'Which?', can_answer: true }), view({ state: 'approved', outcome: 'approved', can_withdraw: false }), DENIED, view({ state: 'appeal' }), view({ state: 'withdrawn', can_withdraw: false })];
  const re = /\b(\d+|one|two|three|few|several)\s*(business\s+)?(hours?|days?|weeks?|minutes?)\b|\bwithin\b|\bsoon\b|\bshortly\b|\bquickly\b|\b24\/7\b|\bas soon as\b|\bpromptly\b/i;
  for (const v of states) { const s = setup({ ['GET ' + P]: () => ok(v) }); const n = await root(s); assert.ok(!re.test(n.textContent), v.state + ': ' + (n.textContent.match(re) || [])[0]); }
  const s = setup({ ['GET ' + P]: () => NONE }); assert.ok(!re.test((await root(s)).textContent));
});
