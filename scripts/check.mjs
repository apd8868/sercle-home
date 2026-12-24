import { access, readFile } from 'node:fs/promises';

const required = ['index.html', 'worlds.html', 'about.html', 'status.html', 'support.html', 'privacy.html', 'terms.html', 'aeon/privacy.html', 'aeon/terms.html', 'public/styles.css', 'public/site.js', 'robots.txt', 'sitemap.xml', 'brand/README.md', 'vercel.json', 'README.md', 'LICENSE', '.gitignore'];
for (const file of required) await access(new URL(`../${file}`, import.meta.url));

const home = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const styles = await readFile(new URL('../public/styles.css', import.meta.url), 'utf8');
const site = await readFile(new URL('../public/site.js', import.meta.url), 'utf8');
if (!styles.includes('min-width:44px') || !styles.includes('min-height:44px')) {
  throw new Error('Missing mobile 44px touch-target rule');
}
const platforms = await readFile(new URL('../assets/js/worlds-data.js', import.meta.url), 'utf8');
for (const product of ['INVERSIEGE', 'Narrative', 'Cast', 'Audio', 'Books', 'Stage', 'Cinema', 'Loop']) {
  if (!platforms.includes(`name:'${product}'`)) throw new Error(`Missing platform: ${product}`);
}

for (const retired of ['Forge', 'Render', 'Atmos']) {
  if (platforms.includes(`name:'${retired}'`)) throw new Error(`Retired public platform: ${retired}`);
}

if (!(home + site).includes('https://inversiege.sercle.com')) throw new Error('Missing INVERSIEGE public URL');
if ((home + site + platforms).includes('https://atmos.sercle.com')) throw new Error('Atmos must not be advertised in the public world list');
for (const stale of ['myuvo.sercle.com', 'story.sercle.com', 'iaudio.sercle.com']) {
  if ((home + site).includes(stale) || platforms.includes(stale)) throw new Error(`Stale public host: ${stale}`);
}
if (!(home + site).includes('https://narrative.sercle.com') || !platforms.includes('https://narrative.sercle.com')) throw new Error('Missing Narrative public URL');

const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
if (!Array.isArray(config.headers) || !Array.isArray(config.rewrites)) throw new Error('Invalid Vercel configuration');
for (const route of ['/about', '/status', '/support', '/privacy', '/terms', '/aeon/privacy', '/aeon/terms']) {
  if (!config.rewrites.some((rewrite) => rewrite.source === route)) throw new Error(`Missing route: ${route}`);
}
// One World directory: the old list page leads to it.
if (!config.redirects?.some((r) => r.source === '/platforms' && r.destination === '/worlds')) throw new Error('Missing redirect: /platforms');
console.log('Sercle public web V1 checks passed.');

