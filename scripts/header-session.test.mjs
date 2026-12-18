// HEADER-SESSION-001: the header changes only for an AUTHENTICATED answer; every page that has the shared header may reach Account and nothing else.
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
const rd = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const m = rd('assets/js/header-session.mjs'), comp = rd('assets/js/components.js');
test('only an AUTHENTICATED answer swaps the header', () => { assert.match(m, /if \(!s \|\| s\.state !== 'AUTHENTICATED'\) return;/); assert.match(m, /\.catch\(\(\) => \{\}\)/); });
test('the standard menu offers sign out and My Sercle through the shared component', () => { assert.match(m, /sercle-user-menu/); assert.match(m, /client\.signOut\(\)/); assert.ok(rd('assets/js/mysercle/user-menu.mjs').includes("'Account settings'")); });
test('Account off (null config) loads nothing', () => { assert.match(comp, /if \(window\.SERCLE_ACCOUNT\) import\(/); assert.match(m, /if \(cfg && cfg\.baseUrl && cfg\.clientId/); });
test('every page with the shared header allows exactly the Account origin', () => {
  for (const f of fs.readdirSync(new URL('..', import.meta.url)).filter((x) => x.endsWith('.html') && x !== 'account.html')) {
    const h = rd(f); if (!h.includes('id="chrome-top"')) continue;
    assert.match(h, /connect-src https:\/\/accounts\.sercle\.com;/, f);
  }
});
