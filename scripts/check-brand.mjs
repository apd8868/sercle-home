// Release check: vendored brand files match the registry hashes, and no retired logo drawing remains in shipped sources.
//   node brand/check-brand.mjs            -> run in a repo that has brand-lock.json (consumer) or brand/sercle-brand/registry.json (source)
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'; import { createHash } from 'node:crypto'; import { join, extname } from 'node:path';
const sha = p => createHash('sha256').update(readFileSync(p)).digest('hex'); let bad = 0; const fail = m => { bad++; console.error('BRAND FAIL:', m); };
let version;
if (existsSync('brand/sercle-brand/registry.json')) {
  const reg = JSON.parse(readFileSync('brand/sercle-brand/registry.json', 'utf8')); version = reg.version;
  for (const a of [...reg.assets, ...reg.reference, reg.master.symbol, reg.master.wordmark]) { if (!existsSync(a.file) || sha(a.file) !== a.sha256) fail(a.file); }
}
let forbidden = ['M69.837 32.572A32 32 0 1 0 69.837 67.428', 'M22 11a8 8 0 1 0 0 10', 'Sercle Symbol Master', 'sercle-favicon-official', 'class="brand-mark"'];
if (existsSync('brand-lock.json')) {
  const lock = JSON.parse(readFileSync('brand-lock.json', 'utf8')); version = lock.version; forbidden = lock.forbidden || forbidden;
  for (const f of lock.files) { if (!existsSync(f.path) || sha(f.path) !== f.sha256) fail(f.path); }
}
if (!version) fail('no registry or brand-lock.json found');
const skip = new Set(['node_modules', '.git', 'brand', 'docs', 'evidence', 'test', 'tests', 'dist', '_worktrees', 'coverage']); const exts = new Set(['.html', '.css', '.js', '.mjs', '.cjs', '.ts', '.tsx', '.svg', '.json', '.swift', '.kt', '.xml']);
function walk(d) { for (const n of readdirSync(d)) { if (skip.has(n)) continue; const p = join(d, n); const s = statSync(p);
  if (s.isDirectory()) walk(p); else if (exts.has(extname(n)) && n !== 'brand-lock.json' && n !== 'check-brand.mjs' && s.size < 2e6) { const t = readFileSync(p, 'utf8'); for (const f of forbidden) if (t.includes(f)) fail(`${p} contains retired mark "${f}"`); } } }
walk('.'); console.log(bad ? 'brand check FAILED' : `brand check ok (registry v${version})`); process.exit(bad ? 1 : 0);
