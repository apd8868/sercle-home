import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { readdir, readFile } from 'node:fs/promises';

// Sercle website V1 contract (replaces the R6 single-viewport check-design-v1.mjs).
const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');
const fail = (message) => { throw new Error(message); };

const pages = Object.fromEntries(await Promise.all(
  ['index.html', 'worlds.html', 'world.html', 'credits.html', 'account.html', 'not-in-prototype.html', 'earth.html'].map(async (p) => [p, await read(p)]),
));
const data = await read('assets/js/worlds-data.js');
const world = await read('assets/js/pages/world.js');
const chrome = await read('assets/js/components.js');
const na = await read('assets/js/pages/na.js');

// Eight public Worlds, in order, with the live public addresses.
const ids = [...data.matchAll(/\{ id:'([a-z]+)'/g)].map((m) => m[1]);
const expected = ['loop', 'inversiege', 'cast', 'cinema', 'stage', 'audio', 'narrative', 'books'];
if (ids.join() !== expected.join()) fail(`World list changed: ${ids.join()}`);
for (const [id, url] of [['inversiege', 'https://inversiege.com/'], ['narrative', 'https://narrative.sercle.com'], ['loop', 'https://loop.sercle.com'], ['audio', 'https://audio.sercle.com'], ['books', 'https://books.sercle.com'], ['cast', 'https://cast.sercle.com'], ['stage', 'https://stage.sercle.com']]) {
  if (!new RegExp(`id:'${id}'[^}]*status:'live',\\s*publicUrl:'${url}'`).test(data)) fail(`Live World link missing: ${id}`);
}
// Loop new members are paused (Owner Option A′, 2026-12-10): the public site must not invite sign-ups it cannot honour.
if (!/id:'loop'[^}]*notice:'Loop is not accepting new members right now\. Existing members can sign in as usual\.'/.test(data)) fail('Loop new-member pause notice missing');
if (!world.includes('w.notice')) fail('World page does not show the World notice');
for (const host of ['forge', 'lens', 'render', 'cinema']) {
  if ((data + world + Object.values(pages).join('')).includes(`${host}.sercle.com`)) fail(`Unresolved public host: ${host}.sercle.com`);
}

// Available platforms link directly to their public sites; Cinema retains its preview route.
const worldRegistry = { window: {} };
runInNewContext(data, worldRegistry);
for (const entry of worldRegistry.window.SERCLE_WORLDS) {
  const href = entry.status === 'live' && entry.publicUrl ? entry.publicUrl : 'world.html#' + entry.id;
  if (worldRegistry.window.worldCardHref(entry) !== href) fail('Unexpected World card link: ' + entry.id);
}
for (const page of ['assets/js/pages/home.js', 'assets/js/pages/worlds.js']) {
  if (!(await read(page)).includes('worldCardHref(w)')) fail('Missing World card destination: ' + page);
}

// Each task shortcut has the same real destination as its platform card.
const quick = [...pages['index.html'].matchAll(/class="quick-link" data-platform="([a-z]+)" href="([^"]+)"/g)];
if (quick[0]?.[1] !== 'inversiege' || !/data-platform="inversiege"[^\n]*<span class="quick-label">Play games<\/span>/.test(pages['index.html'])) fail('INVERSIEGE games shortcut must be first');
if (quick.length !== expected.length || new Set(quick.map(m => m[1])).size !== expected.length) fail('Homepage task shortcuts missing or duplicated');
for (const [, id, href] of quick) {
  const entry = worldRegistry.window.SERCLE_WORLDS.find(w => w.id === id);
  if (!entry || worldRegistry.window.worldCardHref(entry) !== href) fail('Incorrect task shortcut: ' + id);
}
for (const token of ['Cast · Preview', 'Stage · Preview', 'Cinema · Future', 'Loop · New members paused']) {
  if (!pages['index.html'].includes(token)) fail('Missing shortcut status: ' + token);
}
// Cast is a public preview only (Owner, SERCLE-SECURITY-001, 2026-12-21): labelled Preview, never a sign-in return origin.
if (!/id:'cast'[^}]*statusLabel:'Preview'/.test(data)) fail('Cast must be labelled Preview');
if (!/id:'stage'[^}]*statusLabel:'Preview'/.test(data)) fail('Stage must be labelled Preview');
if ((await read('assets/js/mysercle/routes.mjs')).includes('cast.sercle.com')) fail('Cast must not be a My Sercle return origin');

// Audio web is available; the desktop release is stated separately and must not follow the web release.
if (!/id:'audio'[^}]*statusLabel:'Available', enterLabel:'Open Audio', webRelease:'Available', desktopRelease:'Not yet available'/.test(data)) fail('Audio web/desktop release state changed');
if (!world.includes('<dt>Desktop version</dt>')) fail('World page does not show the desktop release state');

// Live Worlds get a real Enter link; other Worlds keep a disabled button.
for (const contract of [
  `'<a class="btn btn-primary world-enter" href="' + w.publicUrl + '" rel="noopener">' + enter`,
  '<span class="visually-hidden">, external site</span></a>',
  "var enter = w.enterLabel || 'Enter ' + w.name;",
  'aria-disabled="true" aria-describedby="enter-note">Enter',
]) {
  if (!world.includes(contract)) fail(`Enter contract changed: ${contract}`);
}

// Footer and nav reach the real company and legal pages.
for (const link of ['href="privacy.html">Privacy', 'href="terms.html">Terms', 'href="about.html">About', "href: 'about.html'", "href: 'support.html'"]) {
  if (!chrome.includes(link)) fail(`Missing real-page link: ${link}`);
}
for (const stale of ['not-in-prototype.html#privacy', 'not-in-prototype.html#terms', 'not-in-prototype.html#about', 'not-in-prototype.html#support']) {
  if (chrome.includes(stale)) fail(`Link still points to a placeholder: ${stale}`);
}

// Release text: no candidate marker; noindex only on the two placeholder pages.
const noindex = '<meta name="robots" content="noindex,nofollow">';
for (const [page, html] of Object.entries(pages)) {
  const placeholder = page === 'account.html' || page === 'not-in-prototype.html';
  if (placeholder !== html.includes(noindex)) fail(`noindex scope wrong on ${page}`);
  if (/LOCAL WEBSITE CANDIDATE|NOT PRODUCTION|this candidate|local preview/i.test(html)) fail(`Candidate marker on ${page}`);
  if (/<!--[^]*?(DRAFT|pending|not published)[^]*?-->/i.test(html)) fail(`Unreleased-status comment on ${page}`);
}
// Scripts: user-visible strings only (developer comment lines are skipped; they are never rendered).
const code = (src) => src.split('\n').filter((l) => !/^\s*\/\//.test(l)).map((l) => l.replace(/\s\/\/ .*$/, '')).join('\n');
if (/LOCAL WEBSITE CANDIDATE|NOT PRODUCTION|not in this candidate|this candidate/i.test(code(chrome) + code(world) + code(na) + code(data))) fail('Candidate marker in scripts');
if (!/function banner\(\) \{\s*return '';/.test(chrome)) fail('Candidate banner is rendered');

// Homepage search and social-preview metadata describe the platform ecosystem.
for (const tag of [
  '<meta name="description" content="Sercle brings together creative tools and digital worlds to write stories, create music and characters, make films, explore Earth, read, publish and share videos.">',
  '<meta property="og:title" content="Sercle — Create. Explore. Connect.">',
  '<meta property="og:description" content="Sercle brings together creative tools and digital worlds to write stories, create music and characters, make films, explore Earth, read, publish and share videos.">',
  '<meta property="og:type" content="website">',
  '<meta property="og:url" content="https://sercle.com/">',
  '<meta name="twitter:card" content="summary">',
]) {
  if (!pages['index.html'].includes(tag)) fail(`Homepage metadata missing: ${tag}`);
}

// No release-status or internal-process notes in shipped comments (HTML, JS, CSS).
const statusWords = /CANDIDATE|PROTOTYPE|DRAFT|pending|UIUX-|RC-0|OD-[A-Z0-9]|nonproduction|SERCLE-POL/i;
const shipped = [...Object.entries(pages)];
for (const dirName of ['assets/js/', 'assets/css/']) {
  for (const p of (await readdir(new URL(dirName, root), { recursive: true })).filter((x) => /\.(js|css)$/.test(x))) {
    shipped.push([dirName + p.replaceAll('\\', '/'), await read(dirName + p)]);
  }
}
for (const [file, src] of shipped) {
  const comments = [...src.matchAll(/<!--[^]*?-->|\/\*[^]*?\*\/|(?:^|\s)\/\/[^\n]*/g)].map((m) => m[0]);
  const hit = comments.find((c) => statusWords.test(c.replace(/not-in-prototype/gi, '')));
  if (hit) fail(`Status or internal note in a shipped comment (${file}): ${hit.trim().slice(0, 80)}`);
}

// AI disclosure (D1 Credits, D2 captions) and NASA credit.
if (!data.includes("window.WORLD_D2 = ['cast', 'loop', 'stage', 'cinema'];")) fail('D2 caption list changed');
if (!data.includes('AI-generated illustration. The people shown are not intended to depict real persons.')) fail('D2 caption text changed');
for (const text of ['<h2>AI-generated imagery</h2>', 'Credit: NASA/NOAA.', 'NASA and NOAA do not endorse or sponsor Sercle']) {
  if (!pages['credits.html'].includes(text)) fail(`Credits text missing: ${text}`);
}

// Homepage motion stays self-contained and retains the static image and an explicit pause control.
const heroMotion = await read('assets/js/pages/hero-motion.js');
for (const token of ['class="hero-earth-fallback"', 'class="hero-globe"', 'class="hero-motion-toggle"', 'assets/js/pages/hero-motion.js']) {
  if (!pages['index.html'].includes(token)) fail('Missing homepage motion element: ' + token);
}
for (const token of ['prefers-reduced-motion: reduce', 'webglcontextlost', 'IntersectionObserver', 'visibilitychange', 'cancelAnimationFrame', 'earth-day-2048.jpg', 'earth-clouds-2048.jpg', 'earth-night-2048.jpg']) {
  if (!heroMotion.includes(token)) fail('Missing homepage motion control: ' + token);
}
if (/https?:\/\//.test(heroMotion)) fail('Homepage motion must use only local assets');
// Earth data sources are separate from the rendering code, narrowly scoped.
const earthJs = [await read('assets/js/pages/earth-layers.js'), await read('assets/js/pages/earth-weather.js'), await read('assets/js/pages/earth-explorer.js'), await read('assets/js/pages/earth-vector-map.mjs'), await read('assets/js/pages/earth-wind.js'), await read('assets/js/pages/earth-surface.js'), await read('assets/js/pages/earth-buildings.js'), await read('assets/js/pages/earth-vectortiles.js'), await read('assets/js/pages/earth-roads.js'), await read('assets/js/pages/earth-plateau.js'), await read('assets/js/pages/earth-query.js'), await read('assets/js/pages/earth-elevation-core.js'), await read('assets/js/pages/earth-wind-core.js'), await read('assets/js/pages/earth-flowlines.js'), await read('assets/js/pages/earth-windflow.js'), await read('assets/js/pages/earth-clouds-core.js'), await read('assets/js/pages/earth-clouds.js'), await read('assets/js/pages/earth-ocean.js'), await read('assets/js/pages/earth-sky.js'), await read('assets/js/pages/earth-currents.js'), await read('assets/js/pages/earth-waves.js'), await read('assets/js/pages/earth-depthsource.js'), await read('assets/js/pages/earth-tides.js'), await read('assets/js/pages/earth-weathermap.js'), await read('assets/js/pages/earth-snow.js'), await read('assets/js/pages/earth-natural.js'), await read('assets/js/pages/earth-metar.js'), await read('assets/js/pages/earth-lightning.js')].join('\n');
const earthOrigins = [...new Set([...earthJs.matchAll(/https:\/\/[^/\s'"]+/g)].map(m => m[0]))].sort();
// Surface imagery and terrain: open keyless sources; Cesium ion hosts are reached only through the engine with an Owner token.
const surfaceOrigins = ['https://s3.amazonaws.com','https://tiles.maps.eox.at','https://basemap.nationalmap.gov','https://cyberjapandata.gsi.go.jp','https://data.geopf.fr','https://mapapi.hkmapservice.gov.hk','https://api.hkmapservice.gov.hk','https://assets.cms.plateau.reearth.io','https://gis.ngdc.noaa.gov','https://wms.gebco.net','https://api.tidesandcurrents.noaa.gov','https://view.eumetsat.int'];
const expectedEarthOrigins = ['https://earthquake.usgs.gov','https://eonet.gsfc.nasa.gov','https://gibs.earthdata.nasa.gov','https://www.openstreetmap.org','https://tiles.openfreemap.org','https://pae-paha.pacioos.hawaii.edu',...surfaceOrigins].sort();
if (JSON.stringify(earthOrigins) !== JSON.stringify(expectedEarthOrigins)) fail('Earth data hosts must be exact and limited');
for (const [f, html] of Object.entries(pages)) {
  const csp = (html.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/)||[])[1]||'';
  for (const host of expectedEarthOrigins) {
    const wanted = f === 'earth.html' || (f === 'index.html' && !['https://www.openstreetmap.org','https://tiles.openfreemap.org','https://pae-paha.pacioos.hawaii.edu',...surfaceOrigins].includes(host));
    if (csp.includes(host) !== wanted) fail('Earth CSP origin scope wrong: '+f+' '+host);
  }
}
if (!/class="hero-earth earth-link" href="earth.html"/.test(pages['index.html'])) fail('Earth homepage link missing');
if (!pages['earth.html'].includes('id="cesium-globe"') || !pages['earth.html'].includes('earth-vector-map.mjs')) fail('Native Earth runtime or vector map missing');
if (!pages['earth.html'].includes('id="street-frame"') || !pages['earth.html'].includes('illustrative swirl') || !pages['earth.html'].includes('are model forecasts; clouds, rain, snow and sea temperature are satellite observations')) fail('Earth map or data labels missing');

// Earth Explorer language menu and reused geographic catalog. No new data-provider
// permissions; Google map links are navigation-only and must never load an SDK.
const earthPage=pages['earth.html'];
if (!earthPage.includes('id="earth-language"') || !earthPage.includes('href="/" aria-label="Sercle home"') || earthPage.includes('class="back-home"')) fail('Earth header must use language menu and the Sercle home link');
const localeSource=await read('assets/js/pages/earth-locale.js');
const dictionarySource=localeSource.slice(localeSource.indexOf('const keys='),localeSource.indexOf('const select='));
const {keys:localeKeys, values:localeValues}=runInNewContext(dictionarySource+';({keys,values})');
for (const lang of ['en','zh-CN','zh-TW','es','fr','ja','ko']) {
  if (localeValues[lang]?.length!==localeKeys.length || localeValues[lang].some(v=>typeof v!=='string'||!v.trim())) fail('Incomplete Earth locale: '+lang);
  if (!earthPage.includes('value="'+lang+'"')) fail('Earth locale not selectable: '+lang);
}
for (const match of earthPage.matchAll(/data-i18n(?:-aria|-title)?="([^"]+)"/g)) if (!localeKeys.includes(match[1])) fail('Unknown Earth translation key: '+match[1]);
const earthCatalog={window:{}};
runInNewContext(await read('assets/js/pages/earth-geography.js'),earthCatalog);
const {places:earthPlaces,labels:earthLabels}=earthCatalog.window.EarthGeography;
if (earthPlaces.length<18 || earthLabels.length<21 || new Set(earthPlaces.map(x=>x.id)).size!==earthPlaces.length) fail('Earth geographic catalog incomplete');
for (const p of [...earthPlaces,...earthLabels]) if (!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||Math.abs(p.lat)>90||Math.abs(p.lon)>180) fail('Invalid Earth geographic point');
const mapsLinks=new Map();
const mapsContext={window:{},document:{getElementById(id){if(!mapsLinks.has(id))mapsLinks.set(id,{});return mapsLinks.get(id);}}};
const mapLinksSource=await read('assets/js/pages/earth-map-links.js');
if (/\b(fetch|XMLHttpRequest|WebSocket|Image)\b\s*\(/.test(mapLinksSource)) fail('Earth external map links must remain navigation-only');
runInNewContext(mapLinksSource,mapsContext);
mapsContext.window.EarthMapLinks.update(37.7749,-122.4194);
for (const [id,action] of [['pano-link','pano'],['satellite-link','map']]) {
  const url=new URL(mapsLinks.get(id).href);
  if(url.origin!=='https://www.google.com'||url.pathname!=='/maps/@'||url.searchParams.get('map_action')!==action||url.searchParams.get('api')!=='1') fail('Incorrect external Earth map link: '+id);
}


// Every raster under assets/ equals the Owner-approved manifest, by path and SHA-256; nothing extra.
const manifest = new Map((await read('scripts/website-v1-assets.sha256')).trim().split('\n').map((l) => { const [h, p] = l.trim().split(/\s+/); return [p, h]; }));
const rasters = (await readdir(new URL('assets/', root), { recursive: true })).map((p) => 'assets/' + p.replaceAll('\\', '/')).filter((p) => /\.(avif|webp|jpe?g|png|gif)$/i.test(p));
// Every listed World has a complete picture set for its assigned artwork.
const artwork = {}; artwork.window = artwork; runInNewContext(data, artwork);
if (artwork.worldArtworkId('inversiege') !== 'render') fail('INVERSIEGE must use the approved Render artwork');
const artworkOverrides = { inversiege: 'render', books: 'narrative', narrative: 'narrative-pen' };
for (const id of ids) if (artwork.worldArtworkId(id) !== (artworkOverrides[id] || id)) fail(`Unexpected artwork assignment: ${id}`);
const pictureSet = rasters.filter((p) => p.includes('/world-aeon-')).map((p) => p.replace('/world-aeon-', '/world-ID-'));
for (const id of ids) for (const p of pictureSet) if (!rasters.includes(p.replace('ID', artwork.worldArtworkId(id)))) fail(`World picture missing: ${p.replace('ID', artwork.worldArtworkId(id))}`);
if (rasters.length !== manifest.size) fail(`Raster count ${rasters.length} != manifest ${manifest.size}`);
for (const p of rasters) {
  const h = createHash('sha256').update(await readFile(new URL(p, root))).digest('hex');
  if (manifest.get(p) !== h) fail(`Raster not in approved manifest: ${p}`);
}


// ---- SERCLE-WEB-002: Contact, Search, Careers, Community, Watch video (prepared) ----
{
  const { existsSync } = await import('node:fs');
  const p2 = Object.fromEntries(await Promise.all(['contact.html', 'careers.html', 'community.html', 'search.html'].map(async (f) => [f, await read(f)])));
  const js = Object.fromEntries(await Promise.all(['assets/js/search-index.js', 'assets/js/pages/search.js', 'assets/js/pages/community.js', 'assets/js/video-data.js', 'assets/js/pages/video.js'].map(async (f) => [f, await read(f)])));
  const strictCsp = 'connect-src https://accounts.sercle.com';   // HEADER-SESSION-001: the header may read the Account session; nothing else is reachable
  for (const [f, html] of Object.entries(p2)) {
    if (!html.includes(strictCsp) || !html.includes("form-action 'none'")) fail(`${f}: strict CSP (no network, no form submission) missing`);
    if (!html.includes('id="chrome-top"') || !html.includes('id="chrome-footer"')) fail(`${f}: shared chrome missing`);
  }
  // Contact: only the addresses already published on Support; no form; says there is no form.
  const published = new Set([...(await read('support.html')).matchAll(/mailto:([^"]+)/g)].map((m) => m[1]));
  const contactMails = [...p2['contact.html'].matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)].map((m) => m[0]);
  if (!contactMails.length || contactMails.some((m) => !published.has(m))) fail(`Contact lists an address not published on Support: ${contactMails.join(',')}`);
  if (/<form|<input|<textarea/i.test(p2['contact.html']) || !p2['contact.html'].includes('There is no contact form')) fail('Contact must have no form and say so');
  // Careers: no invented roles or application flow.
  if (/<form|<input|apply now|job description|salary|full-time|part-time/i.test(p2['careers.html']) || !p2['careers.html'].includes('No open roles are listed')) fail('Careers must list no roles and accept no applications');
  // Community: informational only; no sign-up, posting or forms.
  if (/<form|<input|<textarea|sign up now|join the community/i.test(p2['community.html'] + js['assets/js/pages/community.js'])) fail('Community must not offer sign-up or posting');
  if (!js['assets/js/pages/community.js'].includes("w.status === 'live'")) fail('Community must list only live Worlds');
  // Search: local static index only; every indexed page exists; results are escaped.
  if (/fetch\(|XMLHttpRequest|sendBeacon|https?:\/\//.test(js['assets/js/search-index.js'] + js['assets/js/pages/search.js'])) fail('Search must stay local (no network)');
  for (const m of js['assets/js/search-index.js'].matchAll(/href: '([^']+)'/g)) if (!existsSync(new URL(m[1], root))) fail(`Search index points to a missing page: ${m[1]}`);
  if (!js['assets/js/pages/search.js'].includes('function esc(') || !/esc\(r\.title\)/.test(js['assets/js/pages/search.js'])) fail('Search results must be escaped');
  // Chrome: real pages, no stale placeholders for them.
  for (const stale of ['not-in-prototype.html#careers', 'not-in-prototype.html#contact', 'not-in-prototype.html#community']) if (chrome.includes(stale)) fail(`Chrome still links ${stale}`);
  if (!chrome.includes('href="search.html"') || /search-btn[^>]*aria-disabled/.test(chrome)) fail('Header search must open search.html');
  // Sitemap lists the new pages; old placeholder links forward to them.
  const sitemap = await read('sitemap.xml');
  for (const pg of ['contact', 'careers', 'community']) if (!sitemap.includes(`<loc>https://sercle.com/${pg}</loc>`)) fail(`Sitemap missing /${pg}`);
  for (const pg of ['community', 'careers', 'contact']) if (!new RegExp(`${pg}: '${pg}\\.html'`).test(na)) fail(`Old placeholder link #${pg} must forward to ${pg}.html`);
  // Watch video: OFF until an approved asset exists; when ON, files, captions, poster and CSP must be present.
  const vd = (js['assets/js/video-data.js'].match(/^window\.SERCLE_VIDEO = .*$/m) || [''])[0];   // the real setting, not the comment example
  if (!vd) fail('video-data.js must set window.SERCLE_VIDEO');
  const home = pages['index.html'];
  if (!home.includes('data-video-trigger') || !home.includes('assets/js/pages/video.js')) fail('Home video hook missing');
  if (vd === 'window.SERCLE_VIDEO = null;') {
    if (!/aria-disabled="true" aria-describedby="video-na" data-video-trigger/.test(home) || !home.includes('Video coming soon.')) fail('Video is off: the home button must stay disabled with "Video coming soon."');
  } else {
    const cfg = {}; for (const k of ['src', 'poster', 'captions']) { const m = vd.match(new RegExp(`${k}:\\s*'([^']+)'`)); if (!m) fail(`Video ${k} missing`); cfg[k] = m[1]; if (!existsSync(new URL(m[1], root))) fail(`Video file missing: ${m[1]}`); }
    if (!cfg.captions.endsWith('.vtt')) fail('Video captions must be WebVTT');
    if (!/media-src 'self'/.test(home)) fail("Video enabled but index.html CSP has no media-src 'self'");
  }
}
// ---- SERCLE-WEB-005 + SERCLE-MY-ACCOUNT-001/002: Sercle Account connection and My Sercle ----
{
  const { createHash } = await import('node:crypto');
  const acct = await read('account.html');
  const vendor = (await read('assets/vendor/sercle-account-client-1.5.0.mjs')).replace(/\r\n/g, '\n');   // hash of the LF form (core.autocrlf checkouts)
  const ms = {};
  for (const f of ['app', 'sections', 'routes', 'commerce', 'ui', 'user-menu', 'cart', 'quotes']) ms[f] = (await read(`assets/js/mysercle/${f}.mjs`)).replace(/\r\n/g, '\n');
  const conn = ms.app, allMs = Object.values(ms).join('\n');
  const ac = await read('assets/js/account-config.js');
  const cc = await read('assets/js/commerce-config.js');
  const vercel = await read('vercel.json');
  if (createHash('sha256').update(vendor).digest('hex') !== 'd7b6c90a5ca1e149deb018ed4a95332fe919c61b810129252ed7158735dbcb3d') fail('Account client must be the unmodified official sercle-account-client 1.5.0');
  if (!acct.includes('src="/assets/js/account-config.js"') || !acct.includes('src="/assets/js/commerce-config.js"') || !acct.includes('type="module" src="/assets/js/mysercle/app.mjs"')) fail('account.html must load the Account and Commerce config and My Sercle');
  if (!acct.includes('<base href="/">') || !acct.includes("base-uri 'self'")) fail('account.html serves /account/<section>: it needs <base href="/"> and base-uri self');
  // Nothing from Account is kept by the browser: only the requested section and a validated return link, in this tab's sessionStorage.
  if (/localStorage|indexedDB|document\.cookie|<iframe|innerHTML|outerHTML|insertAdjacentHTML|eval\(|new Function/.test(allMs)) fail('My Sercle must not store Account values, inject markup or embed Account');
  const ss = allMs.match(/sessionStorage\.\w+\([^,)]*/g) || [];
  if (ss.some((c) => !/\((RESUME_KEY|RETURN_KEY)$/.test(c))) fail(`My Sercle may only keep the resume note and the return link in sessionStorage (${ss.join(' | ')})`);
  if (!/RETURN_ORIGINS = Object\.freeze\(\{/.test(ms.routes) || !ms.routes.includes("u.protocol !== 'https:' || u.username || u.password || u.port") || !ms.routes.includes('RETURN_ORIGINS[u.origin]') || /https?:\/\/[^'"\s]*\*/.test(ms.routes)) fail('return_to must be limited to an exact https allowlist (no wildcards)');
  if (!conn.includes("'Sign out of Sercle on all devices', async () => {") || !conn.includes('await this.client.signOutEverywhere()')) fail('signOutEverywhere must be labelled "Sign out of Sercle on all devices" and confirmed');
  if (!conn.includes("typed: 'DELETE'")) fail('Account deletion must require typing DELETE');
  if (!conn.includes('const open = cfg.createAccount === true;')) fail('Create account must stay behind an explicit createAccount switch');
  if (/type:\s*'password'|type="password"|autocomplete:\s*'(current|new)-password'/.test(allMs) || /<form|<input/i.test(acct)) fail('My Sercle must not collect credentials (sign-in happens on Sercle Account)');
  if (!conn.includes("['Two-step verification', 'Not available yet']") || /enable (two-step|MFA)|link (another|an?) (identity|account|sign-in)|admin/i.test(allMs)) fail('MFA, identity linking and admin must not be shown as available');
  // Sercle Commerce: off in production; synthetic data only on a local host; no rights granted by configuration.
  // ORDER 060 item 1: the Owner connected the real Commerce service. Only "off" or exactly the real origin; never a synthetic or local value.
  const ccLines = cc.match(/^window\.SERCLE_COMMERCE = .*$/gm) || [];
  // A8 (Owner, 2026-12-18): PayPal Expanded Checkout, sandbox only. The client id comes from Commerce per payment, never from config.
  const CC_OK = ['window.SERCLE_COMMERCE = null;', "window.SERCLE_COMMERCE = { baseUrl: 'https://commerce.sercle.com' };",
    "window.SERCLE_COMMERCE = { baseUrl: 'https://commerce.sercle.com', processors: { paypal: 'paypal_expanded' } };"];
  if (ccLines.length !== 1 || !CC_OK.includes(ccLines[0])) fail('commerce-config.js must be exactly one of: ' + CC_OK.join(' | ') + ' (Owner order 060 / A8)');
  if (/client[_-]?id|paymentForms|sandboxPages/i.test(cc.replace(/^\/\/.*$/gm, ''))) fail('commerce-config.js must not carry a PayPal client id or test pages');
  if (/localSynthetic|localBaseUrl|localTicketUrl|sandboxPages/.test(cc)) fail('commerce-config.js must not carry local or synthetic settings');
  // Least privilege: Commerce may be reached only from My Sercle (account.html) and the site-wide header, never from a public page's own CSP.
  for (const [f, html] of Object.entries(pages)) if (f !== 'account.html' && html.includes('commerce.sercle.com')) fail(`${f}: only My Sercle may reach Sercle Commerce`);
  // Every Commerce call carries the person's session cookie and never follows a redirect; no token crosses origins.
  if (/Authorization|Bearer|access_token|id_token/i.test(ms.commerce)) fail('My Sercle must never send Account tokens to Commerce');
  if (!ms.commerce.includes("cfg.localSynthetic === true && isLocalHost()") || !ms.commerce.includes("return h === 'localhost' || h === '127.0.0.1' || h === '[::1]';")) fail('Synthetic commerce data must only ever be possible on a local host');
  // Only the sign-in handshake may write (Commerce session begin/start/end and Account's one-time platform ticket) and, since MASTER-026,
  // the person's request to change their own membership plan or withdraw it. Commerce prices and decides it; no card data passes here.
  if (ms.commerce.split('\n').some((l) => /method:\s*'(POST|PUT|PATCH|DELETE)'/.test(l) && !/'\/v1\/session(\/begin)?'|'\/v1\/me\/plan-change' : '\/v1\/me\/plan-change\/withdraw'|\/platform-ticket`|localTicketUrl/.test(l))) fail('My Sercle may only read from Sercle Commerce and ask for a plan change (no purchases, charges or payouts)');
  if (/amountMinor:\s*\d|last4:\s*'\d|\$\d/.test(allMs + acct)) fail('Shipped My Sercle files must not contain transaction, balance or card values');
  if (/\b\d{13,19}\b/.test(allMs)) fail('No card numbers in My Sercle');
  const slugs = [...ms.sections.matchAll(/slug: '([a-z-]+)'/g)].map((m) => m[1]);
  if (slugs.length !== 22 || new Set(slugs).size !== 22) fail(`My Sercle needs 17 sections + 5 reserved extensions with unique routes (${slugs.length})`);
  // MY-ACCOUNT-006: Creator Center reads only; works stay on their platforms; identities never grant rights.
  const cr = (await read('assets/js/mysercle/creator.mjs')).replace(/\r\n/g, '\n'), idm = (await read('assets/js/mysercle/identity.mjs')).replace(/\r\n/g, '\n');
  const crc = await read('assets/js/creator-config.js');
  if (crc.match(/^window\.SERCLE_CREATOR = .*$/m)?.[0]?.replace(/\s*\/\/.*$/, '') !== 'window.SERCLE_CREATOR = null;') fail('Creator Center work references are not connected: creator-config.js must be window.SERCLE_CREATOR = null; until the Owner authorizes it');
  if (/method:\s*'(POST|PUT|PATCH|DELETE)'/.test(cr) || /fetch\(/.test(idm)) fail('Creator Center may only read work references; identities are written only through the Sercle Account client');
  if (/localStorage|indexedDB|document\.cookie|innerHTML|insertAdjacentHTML|eval\(|new Function/.test(cr + idm)) fail('Creator Center must not store values or inject markup');
  if (!acct.includes('src="/assets/js/creator-config.js"')) fail('account.html must load creator-config.js');
  // MY-ACCOUNT-008: professional identities only through the separate, pinned Account add-on client; off until the Owner approves.
  const piv = (await read('assets/vendor/sercle-professional-identity-client-1.0.0.mjs')).replace(/\r\n/g, '\n');
  if (createHash('sha256').update(piv).digest('hex') !== '17e378ebc9cf85b89157a13d46f2785ebb78a9a2a27e998435d3d8e22565cf90') fail('Professional identity client must be the unmodified sercle-professional-identity-client 1.0.0');
  if (crc.match(/^window\.SERCLE_PROFESSIONAL_IDENTITY = .*$/m)?.[0]?.replace(/\s*\/\/.*$/, '') !== 'window.SERCLE_PROFESSIONAL_IDENTITY = false;') fail('Professional identities are off: creator-config.js must set window.SERCLE_PROFESSIONAL_IDENTITY = false; until the Owner authorizes it');
  if (!conn.includes("window.SERCLE_PROFESSIONAL_IDENTITY === true ? createProfessionalIdentityClient(")) fail('My Sercle may create the professional identity client only behind the explicit switch');
  // MY-ACCOUNT-011 (Owner D5): sharing public identities has its own switch, its own pinned client, and one exact consent text per version.
  const shv = (await read('assets/vendor/sercle-identity-sharing-client-1.0.0.mjs')).replace(/\r\n/g, '\n');
  if (createHash('sha256').update(shv).digest('hex') !== 'b31660517136e3e5acde6c02584d8d7269042508f0d11dab453cec1b8ee01bd9') fail('Identity sharing client must be the unmodified sercle-identity-sharing-client 1.0.0');
  if (crc.match(/^window\.SERCLE_IDENTITY_SHARING = .*$/m)?.[0]?.replace(/\s*\/\/.*$/, '') !== 'window.SERCLE_IDENTITY_SHARING = false;') fail('Identity sharing is off: creator-config.js must set window.SERCLE_IDENTITY_SHARING = false; until the Owner authorizes it');
  if (!conn.includes("pi && window.SERCLE_IDENTITY_SHARING === true ? createIdentitySharingClient(")) fail('My Sercle may create the identity sharing client only behind its own switch');
  const { SHARING_TEXT } = await import(new URL('assets/js/mysercle/identity.mjs', root).href);
  if (SHARING_TEXT.version + ':' + createHash('sha256').update(SHARING_TEXT.body('X')).digest('hex') !== '2026-12.v1:0a51e840125362ff529741317e266688f7667454edff174ff62979de92c8c0f9') fail('The sharing consent text changed: give it a new version here and in Sercle Account (SHARING_TEXT_VERSION), then update this check');
  if ((conn.match(/this\.sharing\.allow\(/g) || []).length !== 1 || !/if \(await confirmDialog\(\{ title: 'Let '[^\n]*SHARING_TEXT\.body\(name\)[^\n]*\)\)\n\s*await change\([^\n]*this\.sharing\.allow\(/.test(conn)) fail('Sharing may be allowed only by the person, after the consent text');
  if (/getProfessionalIdentities|updateProfessionalIdentities/.test(vendor)) fail('Client 1.5.0 must stay unchanged: identities use the add-on client');
  // MY-ACCOUNT-011 (Owner D4): Creator Center is open to every signed-in person; no identity, works, membership or switch hides the entry.
  {
    const S = await import(new URL('assets/js/mysercle/sections.mjs', root).href), C = await import(new URL('assets/js/mysercle/creator.mjs', root).href);
    const entry = S.SECTIONS.find((x) => x.slug === 'creator');
    if (!entry || entry.group !== 'account' || /SECTIONS\.filter\([^)]*creator/.test(conn)) fail('Creator Center must stay in the My Sercle menu for every signed-in person');
    const none = { types: new Set(), hasWorks: false, sellerStatus: null };
    if (!C.creatorStart(none) || C.creatorStart({ ...none, hasWorks: true }) || C.creatorStart({ ...none, types: new Set(['author']) }) || C.creatorStart({ ...none, sellerStatus: 'active' })) fail('The creator start is for people with no identity, works or seller account');
    // MY-ACCOUNT-011 (D8): what a platform does not record is said as such, never as ownership or authorship; hidden works are never public.
    if (C.RELATIONSHIPS['not-recorded'] !== 'Not recorded' || C.madeLabel({ created: null }) !== 'Not recorded' || C.madeLabel({ created: false }) !== 'No' || C.madeLabel({ created: true }) !== 'Yes') fail('Unrecorded authorship and rights must be shown as not recorded');
    const work = (o = {}) => ({ ref: 'sercle:work:loop:v1', platformId: 'loop', workId: 'v1', workType: 'video', title: 'T', contributors: [], created: null, relationship: 'not-recorded', status: 'published', visibility: 'public', publicDisplay: true,
      manageUrl: 'https://loop.sercle.com/manage/v1', publicUrl: 'https://loop.sercle.com/v/v1', ...o });
    const good = C.cleanWork(work()), portfolio = C.creatorArea('portfolio').filter;
    if (!good || good.manageUrl !== 'https://loop.sercle.com/manage/v1' || good.publicUrl !== 'https://loop.sercle.com/v/v1' || !portfolio(good)) fail('A public work must keep its links on its own platform and may be in the portfolio');
    for (const o of [{ status: 'draft' }, { visibility: 'private' }, { restricted: true }, { visibility: 'PUBLIC' }]) {
      const w = C.cleanWork(work(o)); if (!w || w.visibility !== 'private' || w.publicDisplay || w.publicUrl !== null || portfolio(w)) fail('A draft, private or hidden work must never be public or in the portfolio: ' + JSON.stringify(o));
    }
    // MY-ACCOUNT-011 review W1: links only to the platform's own address.
    const R = await import(new URL('assets/js/mysercle/routes.mjs', root).href);
    for (const [id, o] of Object.entries(C.PLATFORM_ORIGINS)) if (!R.RETURN_ORIGINS[o] || !C.PLATFORMS[id].startsWith(R.RETURN_ORIGINS[o])) fail(`Platform address and RETURN_ORIGINS disagree: ${id}`);
    for (const u of ['https://audio.sercle.com/x', 'blob:https://loop.sercle.com/x', 'https://sercle.com/x', 'https://loop.sercle.com.evil.example/x', 'https://evil.example/loop.sercle.com', 'https://loop.sercle.com@evil.example/', 'https://u:p@loop.sercle.com/', 'https://loop.sercle.com:8443/', 'http://loop.sercle.com/', 'javascript:alert(1)', '//loop.sercle.com/x', 'https://loop.sercle.com\\@evil.example/', 'https://loop.sercle.com/a\nb', ['https://loop.sercle.com/'], null]) {
      const w = C.cleanWork(work({ manageUrl: u, publicUrl: u })); if (w.manageUrl !== null || w.publicUrl !== null) fail('A work may link only to its own platform: ' + String(u));
    }
    for (const id of ['constructor', '__proto__', 'reading', undefined]) if (C.cleanWork(work({ platformId: id })).manageUrl !== null) fail('A platform without an address gets no link: ' + id);
    // Review W2: inherited names are not values.
    for (const r of ['constructor', 'toString', '__proto__', 'hasOwnProperty', 'purchased', undefined, null, ['owner']]) if (C.cleanWork(work({ relationship: r })) !== null) fail('Only a known relationship is a work reference: ' + String(r));
    if (/\b(?:RELATIONSHIPS|WORK_TYPES|WORK_STATUS|PLATFORM_STATES)\[|by\[x\.relationship\]/.test(conn)) fail('Creator Center must look up platform values with labelOf (own entries only)');
    if (C.labelOf(C.WORK_STATUS, 'constructor', '—') !== '—' || C.labelOf(C.PLATFORMS, 'toString', 'x') !== 'x') fail('labelOf must use own entries only');
    if (!cr.includes('b.data.works.map((w) => cleanWork(w, origins)).filter(Boolean)')) fail('Every work must pass cleanWork');
    if (C.areaState({ source: 'works' }, { works: { status: 'OK', data: { platforms: [{ platformId: 'loop', state: 'unavailable' }], works: [] } } }) !== 'unavailable') fail('A platform that does not answer is unavailable, not "Not connected"');
    if (!conn.includes('if (creatorStart(ctx))')) fail('The creator start must not depend on whether identities are switched on');
  }
  // MY-ACCOUNT-009: publishing an identity is always the person's own choice.
  {
    const I = await import(new URL('assets/js/mysercle/identity.mjs', root).href);
    const show = (l) => l.map((x) => `${x.type}:${x.visibility}${x.primary ? ':primary' : ''}`).join(' ');
    const is = (l, want, why) => { if (show(l) !== want) fail(`Professional identity editor: ${why} (got "${show(l)}")`); };
    let d = I.draftAdd(I.draftAdd([], 'author'), 'musician');
    is(d, 'author:hidden musician:hidden', 'a new identity must start hidden and not primary');
    is(I.draftSetPrimary(d, 'author'), 'author:hidden musician:hidden', 'a hidden identity must not become primary');
    d = I.draftSetVisibility(I.draftSetVisibility(d, 'author', 'public'), 'musician', 'public');
    is(d, 'author:public musician:public', 'choosing Public must not choose a primary');
    d = I.draftSetPrimary(d, 'author');
    is(d, 'author:public:primary musician:public', 'the person can choose a public primary');
    is(I.draftSetVisibility(d, 'author', 'hidden'), 'author:hidden musician:public', 'hiding the primary must not promote another identity');
    is(I.draftRemove(d, 'author'), 'musician:public', 'removing the primary must not promote another identity');
    is(I.draftHideAll(d), 'author:hidden musician:hidden', 'Hide all must hide everything and leave no primary');
    const ed = conn.slice(conn.indexOf('  identityEditor(box, done) {'), conn.indexOf('  // ---------- Creator Center'));
    if (ed.length < 500 || !ed.includes('draft = draftAdd(draft, addSel.value)') || /draft\.push|\.(primary|visibility) = [^=]|primary: true/.test(ed)) fail('Professional identity editor must change the draft only through the draft functions in identity.mjs');
  }
  if (!vercel.includes('"source": "/account/:section"') || !/"source": "\/account\/:section",\s*"destination": "\/account"/.test(vercel)) fail('vercel.json must route /account/<section> to /account (cleanUrls: the .html path does not exist on Vercel)');
  if (!/"source": "\/account\/creator\/:area",\s*"destination": "\/account"/.test(vercel)) fail('vercel.json must route /account/creator/<area> to /account, or reloading a Creator Center page is a 404');
  if (!conn.includes("(s.source === 'creator' && !creatorLive())")) fail('Creator Center must carry "not available yet" while nothing behind it is switched on');
  const line = (ac.match(/^window\.SERCLE_ACCOUNT = .*$/m) || [''])[0];
  if (!line) fail('account-config.js must set window.SERCLE_ACCOUNT');
  if (line === 'window.SERCLE_ACCOUNT = null;') {
    if (!acct.includes("connect-src 'none'") || !acct.includes('Placeholder · not connected to Sercle Account')) fail('Account is off: account.html must keep the placeholder and connect-src none');
  } else {
    if (!/baseUrl: 'https:\/\/accounts\.sercle\.com'/.test(line) || !/clientId: 'sercle-web'/.test(line)) fail('Account must use https://accounts.sercle.com with client sercle-web');
    // The page may reach exactly what is switched on (MY-ACCOUNT-009, ORDER 060, A8). Commerce, and with the PayPal processor the
    // verified PayPal and Google hosts, are allowed ONLY for My Sercle (/account, /account/*): in account.html's own CSP and in the
    // vercel.json header rules for those paths. Every other path keeps Sercle Account only. Exact hosts, never a wildcard or 'unsafe-*'.
    // Hosts measured 2026-12-18 with the real sandbox SDK under default-src 'none' report-only, then enforced: SDK, card fields,
    // Google Pay sheet and Apple Pay config all work (PayPal's own docs list only wildcards: https://developer.paypal.com/sdk/js/csp/).
    const commerceOn = !/^window\.SERCLE_COMMERCE = null;/m.test(cc), paypalOn = /processors: \{ paypal: 'paypal_expanded' \}/.test(cc);
    const PP = { script: ' https://www.paypal.com https://pay.google.com', img: ' https://www.paypalobjects.com https://www.gstatic.com', connect: ' https://www.sandbox.paypal.com https://google.com', frame: 'https://www.sandbox.paypal.com https://pay.google.com' };
    const c = commerceOn ? ' https://commerce.sercle.com' : '', pp = (k) => (paypalOn ? PP[k] : '');
    const wantPage = `default-src 'none'; script-src 'self'${pp('script')}; style-src 'self'; img-src 'self'${pp('img')}; font-src 'self'; connect-src https://accounts.sercle.com${c}${pp('connect')}; media-src 'none'; frame-src ${paypalOn ? PP.frame : "'none'"}; object-src 'none'; base-uri 'self'; form-action 'none'`;
    const pageCsp = (acct.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/) || [])[1];
    if (pageCsp !== wantPage) fail(`account.html CSP must be exactly "${wantPage}" for the current switches`);
    const generalHost = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://accounts.sercle.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";
    const accountHost = `default-src 'self'; script-src 'self'${pp('script')}; style-src 'self'; img-src 'self' data:${pp('img')}; font-src 'self'; connect-src 'self' https://accounts.sercle.com${c}${pp('connect')};${paypalOn ? ' frame-src ' + PP.frame + ';' : ''} frame-ancestors 'none'; base-uri 'self'; form-action 'self'`;
    const vj = JSON.parse(vercel), cspOf = (r) => (r.headers.find((h) => h.key === 'Content-Security-Policy') || {}).value;
    const bySource = Object.fromEntries(vj.headers.map((r) => [r.source, cspOf(r)]));
    const scoped = commerceOn;   // Account and Earth have disjoint, exact path-scoped policies.
    const generalEarthSource = '/((?!account$|account/|earth$|earth\\.html$|index\\.html$|assets/vendor/).+)';
    const earthHomeHost = generalHost.replace("img-src 'self' data:;", "img-src 'self' data: https://gibs.earthdata.nasa.gov;").replace("connect-src 'self' https://accounts.sercle.com;", "connect-src 'self' https://accounts.sercle.com https://earthquake.usgs.gov https://eonet.gsfc.nasa.gov;");
    const earthExploreHost = earthHomeHost.replace("script-src 'self';", "script-src 'self' 'wasm-unsafe-eval';").replace("img-src 'self' data:", "img-src 'self' data: blob:").replace("https://gibs.earthdata.nasa.gov;", "https://gibs.earthdata.nasa.gov https://tiles.openfreemap.org;").replace("https://eonet.gsfc.nasa.gov;", "https://eonet.gsfc.nasa.gov https://gibs.earthdata.nasa.gov https://tiles.openfreemap.org https://pae-paha.pacioos.hawaii.edu; worker-src 'self' blob:;").replace("frame-ancestors", "frame-src https://www.openstreetmap.org; frame-ancestors")
      // Satellite imagery and terrain hosts. Cesium ion hosts are added only with an Owner-approved token.
      .replace("https://tiles.openfreemap.org;", "https://tiles.openfreemap.org https://tiles.maps.eox.at https://basemap.nationalmap.gov https://cyberjapandata.gsi.go.jp https://data.geopf.fr https://mapapi.hkmapservice.gov.hk https://api.hkmapservice.gov.hk https://assets.cms.plateau.reearth.io https://wms.gebco.net https://view.eumetsat.int;").replace("https://pae-paha.pacioos.hawaii.edu;", "https://pae-paha.pacioos.hawaii.edu https://s3.amazonaws.com https://tiles.maps.eox.at https://basemap.nationalmap.gov https://cyberjapandata.gsi.go.jp https://data.geopf.fr https://mapapi.hkmapservice.gov.hk https://assets.cms.plateau.reearth.io https://gis.ngdc.noaa.gov https://wms.gebco.net https://api.tidesandcurrents.noaa.gov https://view.eumetsat.int;");
    const earthVendorHost = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' https://tiles.openfreemap.org; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; form-action 'none'";
    const want = { [generalEarthSource]: generalHost, '/': earthHomeHost, '/index.html': earthHomeHost, '/earth': earthExploreHost, '/earth.html': earthExploreHost, '/assets/vendor/(.*)': earthVendorHost, ...(scoped ? {'/account': accountHost, '/account/(.*)': accountHost} : {}) };
    if (JSON.stringify(Object.keys(bySource).sort()) !== JSON.stringify(Object.keys(want).sort())) fail(`vercel.json header rules must be exactly ${Object.keys(want).join(', ')}`);
    for (const [src, v] of Object.entries(want)) if (bySource[src] !== v) fail(`vercel.json CSP for ${src} must be exactly "${v}"`);
    const others = vj.headers.map((r) => JSON.stringify(r.headers.filter((h) => h.key !== 'Content-Security-Policy')));
    if (new Set(others).size !== 1) fail('vercel.json: every header rule must carry the same non-CSP security headers');
    // the general rule must not cover My Sercle, and must cover everything else
    if (scoped) { const re = new RegExp('^' + generalEarthSource + '$'); for (const [path, hit] of [['/account', false], ['/account/purchases', false], ['/account/purchases/ord_x', false], ['/', false], ['/index.html', false], ['/earth', false], ['/earth.html', false], ['/earths', true], ['/about', true], ['/accounts', true], ['/worlds', true], ['/account.html', true]]) if (re.test(path) !== hit) fail('vercel.json general rule scope wrong for ' + path); }
    for (const csp of [...Object.values(bySource), ...Object.values(pages).map((h) => (h.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/) || [])[1] || '')]) {
      if (/\*|'unsafe-|https?:\/\/[^\s;]*\*|\bhttps?:(?=[\s;])/.test(csp)) fail('No CSP may use a wildcard, a bare scheme or an unsafe-* keyword: ' + csp);
    }
    for (const [f, html] of Object.entries(pages)) if (f !== 'account.html' && /paypal|google\.com|gstatic/i.test((html.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/) || [])[1] || '')) fail(`${f}: only My Sercle may reach PayPal or Google`);
    if (!/createAccount: (false|true)\b/.test(line)) fail('Account on: createAccount must be an explicit false (registration closed) or true (Owner opened free registration, 2026-12-18)');
    if (/createAccount: true/.test(line) && !(await read('assets/js/mysercle/app.mjs')).includes('By continuing you agree to the')) fail('Registration open: the sign-in page must carry the terms notice');
    const regLinks = (chrome + pages['index.html'] + acct).match(/account\.html#(create-account|join)/g);
    if (regLinks) fail(`Account on: registration links must not lead to the sign-in page (${regLinks.join(',')})`);
    if (/createAccount: true/.test(line) && /not-in-prototype\.html#(create-account|join|account)/.test(chrome + Object.values(pages).join(''))) fail('Registration open: no link may lead to the "not available" page for an account');
  }
}

console.log(`Sercle website V1 checks passed (8 worlds, live links, legal links, release text, disclosure, ${rasters.length} approved rasters; WEB-002 contact, search, careers, community, video-off; My Sercle 17 sections, Commerce ${/= null;/.test(await read("assets/js/commerce-config.js")) ? 'off' : 'connected (commerce.sercle.com)'}, Creator Center off, professional identities off).`);
