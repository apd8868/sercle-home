// IDENTITY-LINKING-001 UI: off unless the config flag is true; shows kinds only; remove only when more than one; add goes to the provider.
import assert from 'node:assert/strict';
import test from 'node:test';
const src = await import('node:fs').then((fs) => fs.readFileSync(new URL('../assets/js/mysercle/methods.mjs', import.meta.url), 'utf8'));
test('feature is off unless signInMethods === true', () => { assert.match(src, /cfg\.signInMethods !== true\) return null/); });
test('only a kind label is shown, never an identifier or e-mail', () => { assert.doesNotMatch(src, /subject|e-mail address:|\.email/); assert.match(src, /KIND\[m\.provider\]/); });
test('the last method has no remove button', () => { assert.match(src, /list\.length > 1 \? button\('Remove'/); });
test('requests go only to the registered Account origin and client id', () => { assert.match(src, /\$\{cfg\.baseUrl\}\/v1\/\$\{cfg\.clientId\}/); assert.doesNotMatch(src, /https?:\/\//); });
