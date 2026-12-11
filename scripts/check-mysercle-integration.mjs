#!/usr/bin/env node
// Minimal My Sercle integration check for a Sercle platform (SERCLE-MY-ACCOUNT-002 §5). Run it in the platform's repository:
//   node check-mysercle-integration.mjs <platform web root> [--config my-sercle.config.json]
// It checks the platform's files only (no network, no account): the standard user menu is present and unmodified, it is given the
// platform's own Sercle Account client, every My Sercle link is a standard one, return links point back to an allowed Sercle origin,
// and nothing grants commercial rights or shows synthetic commerce data on the client.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { createHash } from 'node:crypto';

const here = new URL('.', import.meta.url);
const root = process.argv[2];
if (!root || !existsSync(root)) { console.error('usage: node check-mysercle-integration.mjs <platform web root> [--config file]'); process.exit(2); }
const ci = process.argv.indexOf('--config');
const cfgPath = ci > 0 ? process.argv[ci + 1] : join(root, 'my-sercle.config.json');
const links = JSON.parse(readFileSync(new URL('../docs/my-sercle/links.json', here), 'utf8'));
const problems = []; const fail = (m) => problems.push(m);

if (!existsSync(cfgPath)) fail(`missing ${cfgPath} (copy docs/my-sercle/my-sercle.config.template.json)`);
const cfg = existsSync(cfgPath) ? JSON.parse(readFileSync(cfgPath, 'utf8')) : {};
if (cfg.format !== 'sercle.my-sercle.integration.v1') fail('config format must be sercle.my-sercle.integration.v1');
if (!/^[A-Z][A-Za-z0-9 ]{1,30}$/.test(cfg.platformName || '')) fail('platformName: the name users know, e.g. "Loop"');
if (!links.returnOrigins.includes(cfg.platformOrigin)) fail(`platformOrigin ${cfg.platformOrigin} is not an allowed My Sercle return origin (ask for it to be added to routes.mjs RETURN_ORIGINS)`);
if (cfg.account?.baseUrl !== 'https://accounts.sercle.com' || !/^[a-z][a-z0-9-]{2,40}$/.test(cfg.account?.clientId || '')) fail('account: { baseUrl: "https://accounts.sercle.com", clientId: "<this platform\'s registered browser client>" }');
if (cfg.account?.clientId === 'sercle-web' && cfg.platformOrigin !== 'https://sercle.com') fail('use the platform\'s own Account client, not sercle-web');
if (cfg.commerce !== null) fail('commerce must be null until Sercle Commerce is authorized');

const files = [];
(function walk(d) { for (const n of readdirSync(d)) { if (n === 'node_modules' || n.startsWith('.')) continue; const p = join(d, n); const st = statSync(p); if (st.isDirectory()) walk(p); else if (['.html', '.js', '.mjs', '.jsx', '.tsx', '.ts', '.vue', '.svelte'].includes(extname(n))) files.push(p); } })(root);
const text = files.map((f) => [f, readFileSync(f, 'utf8')]);
const kit = /(user-menu|sections|routes)\.mjs$/;
const own = text.filter(([f]) => !kit.test(f));   // the platform's own files (the vendored kit is checked by hash)

const menuCopies = text.filter(([f]) => f.endsWith('user-menu.mjs'));
const official = createHash('sha256').update(readFileSync(new URL('../assets/js/mysercle/user-menu.mjs', here), 'utf8').replace(/\r\n/g, '\n')).digest('hex');
if (!menuCopies.length) fail('the standard user menu (user-menu.mjs + sections.mjs + routes.mjs) is not vendored');
for (const [f, s] of menuCopies) if (createHash('sha256').update(s.replace(/\r\n/g, '\n')).digest('hex') !== official) fail(`${f} differs from the official user-menu.mjs`);
if (!own.some(([, s]) => /<sercle-user-menu\b|createElement\(['"]sercle-user-menu['"]\)/.test(s))) fail('no <sercle-user-menu> element is used');
if (!own.some(([, s]) => /\.client\s*=/.test(s) && /sercle-user-menu/.test(s))) fail('the menu must be given the platform\'s Sercle Account client (menu.client = createBrowserClient(...))');
if (!own.some(([, s]) => /sercle-signout/.test(s))) fail('handle the "sercle-signout" event with the platform\'s own sign-out');

const allowed = new Set([links.base, ...links.sections.map((x) => x.url), ...links.reserved.map((x) => x.url)]);
for (const [f, s] of own) {
  for (const m of s.matchAll(/https:\/\/sercle\.com\/account[^\s'"`)<>?#]*/g)) if (!allowed.has(m[0].replace(/\/$/, ''))) fail(`${f}: non-standard My Sercle link ${m[0]}`);
  if (/\/account(\.html)?#(sign-in|create-account|join)/.test(s)) fail(`${f}: old account.html# links; use links.json`);
  if (/return_to=(['"`]\s*\+\s*|\$\{)(?!\s*encodeURIComponent)/.test(s) || /return_to=https?:/.test(s)) fail(`${f}: build return_to with encodeURIComponent(location.href) or let the menu do it`);
  if (/(entitlement|right|membership|plan|tier)s?\s*[:=]\s*['"](pro|plus|premium|paid|active|granted)['"]/i.test(s)) fail(`${f}: commercial rights must come from Sercle Commerce, never from client code`);
  if (/synthetic/i.test(s) && /amountMinor|balance|last4/.test(s)) fail(`${f}: synthetic commerce data in shipped files`);
}
if (problems.length) { console.error('My Sercle integration: FAIL\n- ' + problems.join('\n- ')); process.exit(1); }
console.log(`My Sercle integration: PASS (${cfg.platformName}, ${files.length} files)`);
