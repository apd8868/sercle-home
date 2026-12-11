// Writes docs/my-sercle/links.json — the one list of My Sercle links every platform uses (generated from sections.mjs; checked in CI).
import { writeFileSync, readFileSync } from 'node:fs';
const S = await import(new URL('../assets/js/mysercle/sections.mjs', import.meta.url));
const R = await import(new URL('../assets/js/mysercle/routes.mjs', import.meta.url));
const out = {
  format: 'sercle.my-sercle.links.v1',
  base: S.ORIGIN + S.BASE_PATH,
  returnParameter: 'return_to',
  returnOrigins: Object.keys(R.RETURN_ORIGINS),
  sections: S.SECTIONS.map((s) => ({ id: s.slug, title: s.title, url: S.sectionUrl(s.slug), owner: s.source === 'commerce' ? 'Sercle Commerce' : s.source === 'account' ? 'Sercle Account' : s.source === 'reserved' ? 'reserved' : 'sercle.com', available: s.source === 'account' || s.source === 'site' })),
  reserved: S.EXTENSIONS.map((x) => ({ id: x.slug, title: x.title, url: S.sectionUrl(x.slug), available: false })),
  userMenu: ['overview', 'membership', 'purchases', 'usage-credits', 'personal-information', 'security', 'help']
};
const text = JSON.stringify(out, null, 2) + '\n';
const path = new URL('../docs/my-sercle/links.json', import.meta.url);
if (process.argv.includes('--check')) { if (readFileSync(path, 'utf8').replace(/\r\n/g, '\n') !== text) { console.error('docs/my-sercle/links.json is out of date: run node scripts/build-mysercle-links.mjs'); process.exit(1); } console.log('My Sercle links.json is current.'); }
else { writeFileSync(path, text); console.log('wrote docs/my-sercle/links.json'); }
