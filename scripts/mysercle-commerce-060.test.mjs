// Owner order SERCLE-ACCOUNT-COMMERCE-INTEGRATION-060, item 1: My Sercle ↔ https://commerce.sercle.com.
// Stubbed fetch only: no network, no browser. Checks the boundary the page keeps with Commerce.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

const { createCommerce } = await import('../assets/js/mysercle/commerce.mjs');
const BASE = 'https://commerce.sercle.com', PERSON = 'su_0123456789abcdefghijklmn', BINDING = 'b'.repeat(43);
const ACCOUNT = { baseUrl: 'https://accounts.sercle.com', clientId: 'sercle-web' };

function stub(routes) {
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url), m = init.method || 'GET';
    calls.push({ url: u, method: m, init, headers: init.headers || {} });
    const hit = routes[m + ' ' + u.replace(/\?.*$/, '')];
    if (!hit) throw new TypeError('network');
    const [status, body] = typeof hit === 'function' ? hit(init) : hit;
    return { ok: status >= 200 && status < 300, status, json: async () => body, headers: new Map() };
  };
  return calls;
}
const SIGN_IN = {
  [`GET ${BASE}/v1/session`]: [401, { status: 'ERROR', code: 'SESSION_INVALID' }],
  [`POST ${BASE}/v1/session/begin`]: [200, { status: 'OK', data: { binding: BINDING } }],
  ['GET https://accounts.sercle.com/v1/sercle-web/csrf']: [200, { csrf: 'acct-csrf' }],
  ['POST https://accounts.sercle.com/v1/sercle-web/platform-ticket']: [200, { ticket: 'one-time-ticket' }],
  [`POST ${BASE}/v1/session`]: [200, { status: 'OK', data: { csrf: 'commerce-csrf' } }]
};

test('the shipped config is exactly the real Commerce origin with the PayPal sandbox processor (A8)', () => {
  const cfg = readFileSync(new URL('../assets/js/commerce-config.js', import.meta.url), 'utf8');
  assert.match(cfg, /^window\.SERCLE_COMMERCE = \{ baseUrl: 'https:\/\/commerce\.sercle\.com', processors: \{ paypal: 'paypal_expanded' \} \};$/m);
  const acct = readFileSync(new URL('../account.html', import.meta.url), 'utf8'), vercel = readFileSync(new URL('../vercel.json', import.meta.url), 'utf8');
  assert.match(acct, /connect-src https:\/\/accounts\.sercle\.com https:\/\/commerce\.sercle\.com https:\/\/www\.sandbox\.paypal\.com https:\/\/google\.com;/);
  assert.match(vercel, /connect-src 'self' https:\/\/accounts\.sercle\.com https:\/\/commerce\.sercle\.com https:\/\/www\.sandbox\.paypal\.com https:\/\/google\.com;/);
  assert.match(vercel, /connect-src 'self' https:\/\/accounts\.sercle\.com; frame-ancestors/);   // every other path: Account only (A8)
  for (const d of ['default-src', 'script-src', 'style-src', 'img-src', 'frame-ancestors', 'form-action']) assert.ok(vercel.includes(d), d);
});

test('sign-in: begin → Account ticket for that binding → Commerce session; cookies only, no token kept or forwarded', async () => {
  const calls = stub(SIGN_IN), c = createCommerce({ baseUrl: BASE });
  assert.equal(await c.connect(ACCOUNT, PERSON), true);
  assert.deepEqual(calls.map((x) => x.method + ' ' + x.url), [
    `GET ${BASE}/v1/session`, `POST ${BASE}/v1/session/begin`, 'GET https://accounts.sercle.com/v1/sercle-web/csrf',
    'POST https://accounts.sercle.com/v1/sercle-web/platform-ticket', `POST ${BASE}/v1/session`]);
  assert.equal(calls[0].headers['x-sercle-person'], PERSON);
  assert.deepEqual(JSON.parse(calls[3].init.body), { binding: BINDING });
  assert.equal(calls[3].headers['x-sercle-csrf'], 'acct-csrf');
  assert.deepEqual(JSON.parse(calls[4].init.body), { ticket: 'one-time-ticket' });
  for (const x of calls) {
    assert.equal(x.init.credentials, 'include'); assert.equal(x.init.redirect, 'error');
    assert.ok(!Object.keys(x.headers).some((h) => /authorization/i.test(h)), 'no bearer tokens');
  }
});

test('every read and write names the person; writes carry the Commerce CSRF', async () => {
  const calls = stub({ ...SIGN_IN,
    [`GET ${BASE}/v1/me/credits`]: [200, { status: 'OK', data: { balance: 5, held: 0, entries: [] }, nextCursor: null }],
    [`POST ${BASE}/v1/me/orders/ord_abcdef123456/refund-request`]: [200, { status: 'OK', data: {} }] });
  const c = createCommerce({ baseUrl: BASE });
  await c.connect(ACCOUNT, PERSON);
  calls.length = 0;
  assert.equal((await c.read('credits', { cursor: 'abc' })).status, 'OK');
  await c.post('/orders/ord_abcdef123456/refund-request', { reason: 'other' });
  assert.match(calls[0].url, /\/v1\/me\/credits\?cursor=abc$/);
  for (const x of calls) { assert.equal(x.headers['x-sercle-person'], PERSON); assert.equal(x.init.credentials, 'include'); }
  assert.equal(calls[0].headers['x-sercle-csrf'], undefined);
  assert.equal(calls[1].headers['x-sercle-csrf'], 'commerce-csrf');
});

test('Commerce unreachable: no session, and every area answers without throwing', async () => {
  stub({});
  const c = createCommerce({ baseUrl: BASE });
  assert.equal(await c.connect(ACCOUNT, PERSON), false);
  for (const a of ['membership', 'entitlements', 'usage', 'credits', 'purchases']) assert.notEqual((await c.read(a)).status, 'OK');
  assert.notEqual((await c.pub('/works?limit=1')).status, 'OK');
});

test('a person not on the test list gets NOT_AVAILABLE for prices, and the page sends its session to ask', async () => {
  const calls = stub({ ...SIGN_IN, [`GET ${BASE}/v1/works`]: [200, { status: 'NOT_AVAILABLE' }] });
  const c = createCommerce({ baseUrl: BASE });
  await c.connect(ACCOUNT, PERSON); calls.length = 0;
  assert.equal((await c.pub('/works?limit=1')).status, 'NOT_AVAILABLE');
  assert.equal(calls[0].init.credentials, 'include'); assert.equal(calls[0].headers['x-sercle-person'], PERSON);
  const anon = createCommerce({ baseUrl: BASE }); calls.length = 0;
  await anon.pub('/works?limit=1');
  assert.equal(calls[0].init.credentials, 'omit');
});

test('not configured: nothing is reached at all', async () => {
  const calls = stub({}), c = createCommerce(null);
  assert.equal(c.connected, false);
  assert.equal(await c.connect(ACCOUNT, PERSON), false);
  assert.equal((await c.read('credits')).status, 'NOT_AVAILABLE');
  assert.equal(calls.length, 0);
});

test('a cover is read with the session when there is one, and a JSON answer is never shown as a picture', async () => {
  const calls = stub({ ...SIGN_IN, [`GET ${BASE}/v1/works/lst_abcdefghij12/cover`]: [200, { status: 'NOT_AVAILABLE' }] });
  const c = createCommerce({ baseUrl: BASE });
  await c.connect(ACCOUNT, PERSON); calls.length = 0;
  assert.equal(await c.cover('lst_abcdefghij12'), null);
  assert.equal(calls[0].init.credentials, 'include'); assert.equal(calls[0].headers['x-sercle-person'], PERSON);
  const anon = createCommerce({ baseUrl: BASE }); calls.length = 0;
  assert.equal(await anon.cover('lst_abcdefghij12'), null);
  assert.equal(calls[0].init.credentials, 'omit');
});

test('G2 fix: every answer the page does not read is closed (signed-out DELETE, refused session, failed ticket)', async () => {
  const closed = [];
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url), m = init.method || 'GET';
    const status = m === 'DELETE' ? 200 : u.endsWith('/v1/session') && m === 'GET' ? 401 : u.endsWith('/platform-ticket') ? 403 : 200;
    const body = u.endsWith('/v1/session/begin') ? { status: 'OK', data: { binding: BINDING } } : u.endsWith('/csrf') ? { csrf: 'x' } : { status: 'OK', data: {} };
    let read = false;
    return { ok: status < 300, status, headers: new Map(), json: async () => { read = true; return body; },
      body: { cancel: async () => { if (!read) closed.push(m + ' ' + u); } } };
  };
  const c = createCommerce({ baseUrl: BASE });
  assert.equal(await c.connect(ACCOUNT, PERSON), false);
  await c.disconnect();
  assert.ok(closed.includes(`GET ${BASE}/v1/session`), 'the refused session check is closed');
  assert.ok(closed.includes('POST https://accounts.sercle.com/v1/sercle-web/platform-ticket'), 'the refused ticket is closed');
  assert.ok(closed.includes(`DELETE ${BASE}/v1/session`), 'the sign-out answer is closed');
});

test('MASTER-029: AI Credits are bought through the one Commerce checkout, sending only the pack id, and only when Commerce lists packs', async () => {
  const app = readFileSync(new URL('../assets/js/mysercle/app.mjs', import.meta.url), 'utf8');
  const body = app.slice(app.indexOf('  creditPacks(p) {'), app.indexOf('\n  }\n', app.indexOf('  creditPacks(p) {')));
  assert.match(app, /this\.commerceArea\('plans'\)\]\);\n.*\n    return \[\.\.\.this\.usageAreas\(r\), \.\.\.\(r\.status === 'OK' \? this\.creditPacks\(p\) : \[\]\)/);
  assert.match(body, /p\.status === 'OK' && p\.data && Array\.isArray\(p\.data\.packs\)/);          // NOT_AVAILABLE or closed checkout: no panel
  assert.match(body, /if \(!packs\.length\) return \[\];/);
  assert.match(body, /commerce\.post\('\/checkout', \{ items: \[\{ packId: x\.packId \}\], idempotencyKey: 'credits-' \+ crypto\.randomUUID\(\) \}\)/);
  assert.match(body, /payPage\(r\.data\.payUrl\)/);                                                 // only an https payment page is followed
  assert.doesNotMatch(body, /amountMinor|credits: x|price: x/);                                      // no price or amount is sent
  assert.match(body, /confirmDialog\(/);                                                             // the person confirms what is shown
});
