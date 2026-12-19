// CHECKOUT-CORRECTION: order states, the original order of credits taken back, and one key for a purchase whose answer was lost.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { orderState, ORDER_ID } from '../assets/js/mysercle/ui.mjs';
const app = readFileSync(new URL('../assets/js/mysercle/app.mjs', import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('every order state has its own words, and none is worked out here', () => {
  for (const [state, status, want] of [['awaiting-payment', 'pending', 'Awaiting payment'], ['processing', 'pending', 'Processing'], ['paid', 'paid', 'Paid'], ['partially-refunded', 'paid', 'Partially refunded'], ['refunded', 'refunded', 'Refunded'],
    ['expired', 'failed', 'Expired'], ['canceled', 'failed', 'Cancelled'], ['review', 'pending', 'Under review'], ['something-new', 'pending', 'something-new'], ['constructor', 'pending', 'constructor']]) assert.equal(orderState({ state, status }), want);
  // an older Commerce: only the coarse status; a time that is over is never turned into "Expired" by this browser's clock
  for (const [status, want] of [['paid', 'Paid'], ['pending', 'Pending'], ['failed', 'Failed'], ['refunded', 'Refunded'], [undefined, '—']]) assert.equal(orderState({ status, payBefore: '2020-01-01T00:00:00Z' }), want);
});

test('credits lead to an order only by a proper order id', () => {
  assert.ok(ORDER_ID.test('ord_rhZERH_z1VYb-Pc1'));
  for (const bad of ['', 'ord_', 'ord_abc', 'pi_aaaaaaaaaaaaaaaaaaaa', 'ord_abcdef/../x', 'ord_abcdef?x=1', 'x ord_abcdef12']) assert.equal(ORDER_ID.test(bad), false, bad);
  assert.match(app, /ORDER_ID\.test\(e\.orderId \|\| ''\) \? .*this\.link\('purchases', e\.kind === 'removed' \? 'View original order' : 'View order'/);
});

test('buying credits: the key outlives a lost answer and ends with an order', () => {
  assert.match(app, /say\(again && r\.status === 'OK' \? 'Your earlier purchase is already paid or closed\./);   // never called a failure without a charge
  assert.match(app, /const again = keys\.has\(x\.packId\);\n\s+if \(!again\) keys\.set\(x\.packId, 'credits-' \+ crypto\.randomUUID\(\)\);/);
  assert.match(app, /if \(r\.status === 'OK'\) keys\.delete\(x\.packId\);/);
  assert.equal((app.match(/'credits-' \+ crypto\.randomUUID\(\)/g) || []).length, 1);
});
