// CONSENT-001 UI: off when Account answers an error; the gate comes before any section; only the exact required versions are sent.
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../assets/js/mysercle/app.mjs', import.meta.url), 'utf8');
const c = fs.readFileSync(new URL('../assets/js/mysercle/consent.mjs', import.meta.url), 'utf8');
test('a failed or empty answer means nothing to accept', () => { assert.match(c, /if \(!r\.ok\) return null/); });
test('the gate is the first thing show() does', () => { assert.match(app, /async show\(slug, focus\) \{\s*\/\/ CONSENT-001[^\n]*\n\s*if \(this\.consent && this\.consent\.satisfied === false\)/); });
test('acceptance sends exactly the versions Account asked for, nothing typed by the person', () => { assert.match(c, /documents: docs/); assert.match(c, /status\.required\.map\(\(d\) => \(\{ document: d\.document, version: d\.version \}\)\)/); });
test('the texts are linked, not copied', () => { assert.match(c, /\/terms\.html/); assert.match(c, /\/privacy\.html/); });
