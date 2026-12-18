// A failed sign-in comes back to /account with account_error=<fixed code> (Account transport 1.1.0). Every fixed code must have its own
// plain words (never "Account is unavailable" for a refused sign-in), and the answer must stay on the sign-in page. No network, no browser.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../assets/js/mysercle/app.mjs', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const block = /const MESSAGES = (\{[\s\S]*?\n\});/.exec(src);
const MESSAGES = new Function(`return ${block[1]};`)();

test('every fixed account_error code has its own words', () => {
  for (const code of ['ACCOUNT_NOT_FOUND', 'TRANSACTION_EXPIRED', 'AUTHORITY_UNAVAILABLE', 'RATE_LIMIT', 'AUTHENTICATION_FAILED']) assert.ok(MESSAGES[code], code);
  assert.notEqual(MESSAGES.ACCOUNT_NOT_FOUND, MESSAGES.AUTHORITY_UNAVAILABLE);
  assert.notEqual(MESSAGES.TRANSACTION_EXPIRED, MESSAGES.AUTHORITY_UNAVAILABLE);
  assert.match(MESSAGES.ACCOUNT_NOT_FOUND, /no Sercle account/);
});

test('a returned code is kept on the sign-in page and an unknown code is a failed sign-in', () => {
  assert.match(src, /returnedError = MESSAGES\[returned\] && \/\^\[A-Z_\]\{3,40\}\$\/\.test\(returned\) \? MESSAGES\[returned === 'ACCOUNT_NOT_FOUND' && cfg\.createAccount === true \? 'ACCOUNT_NOT_FOUND_OPEN' : returned\] : MESSAGES\.AUTHENTICATION_FAILED/);
  assert.match(src, /returnedError \? el\('p', \{ class: 'acct-note', role: 'alert', id: 'acct-return-error' \}, returnedError\)/);
  assert.doesNotMatch(src, /say\(message\(\/\^\[A-Z_\]\{3,40\}\$\/\.test\(returned\)/);
});
