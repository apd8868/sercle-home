// A quote link from Commerce must open the right page in both forms: /account/quotes/qrq_… (what Commerce gives now) and ?id=qrq_… (the older form).
import { readFileSync } from 'node:fs';
import { quoteFromSearch, sectionHref, slugFromPath, subFromPath } from '../assets/js/mysercle/routes.mjs';
const id = 'qrq_abcdefghij12', bad = [];
const must = (ok, what) => { if (!ok) bad.push(what); };
must(slugFromPath('/account/quotes/' + id) === 'quotes' && subFromPath('/account/quotes/' + id) === id, 'path form');
must(quoteFromSearch('?id=' + id) === id && slugFromPath('/account/quotes') === 'quotes', 'query form');
must(slugFromPath('/account/quotes/not-a-quote') === null && quoteFromSearch('?id=job_x') === null, 'bad ids refused');
must(sectionHref('quotes', null, id) === '/account/quotes/' + id, 'section link is the path form');
must(JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')).rewrites.some((r) => r.source === '/account/quotes/:item' && r.destination === '/account'), 'vercel rewrite');
if (bad.length) { console.error('quote links: FAIL ' + bad.join(', ')); process.exit(1); }
console.log('quote links ok (path and query forms)');
