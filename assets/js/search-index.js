// Sercle site search: a static, local index (no network, no service). Worlds come from SERCLE_WORLDS; pages are listed here.
// Keep page entries to what each page actually says. check-website-v1 verifies every href exists.
window.SERCLE_SEARCH_PAGES = [
  { href: 'index.html',        title: 'Home',            text: 'Sercle home. Every world begins with curiosity. A connected universe of AI-native tools.' },
  { href: 'worlds.html',       title: 'Worlds',          text: 'World directory. Eleven worlds, their public status, filters.' },
  { href: 'about.html',        title: 'About',           text: 'About Sercle. Ideas move, curiosity guides, worlds emerge.' },
  { href: 'status.html',       title: 'Status',          text: 'Public availability of each World.' },
  { href: 'support.html',      title: 'Support',         text: 'Support. Email addresses for general, privacy and legal questions.' },
  { href: 'contact.html',      title: 'Contact',         text: 'Contact Sercle by email: hello, privacy, legal. No contact form.' },
  { href: 'community.html',    title: 'Community',       text: 'Community. No community service on this site yet; people meet inside the live Worlds.' },
  { href: 'careers.html',      title: 'Careers',         text: 'Careers. No open roles are listed right now; jobs, hiring.' },
  { href: 'account.html',      title: 'Sercle Account',  text: 'Sign in and create account placeholder. Sercle Account is not available on this site yet; registration.' },
  { href: 'privacy.html',      title: 'Privacy',         text: 'Sercle website privacy notice. Personal information, data.' },
  { href: 'terms.html',        title: 'Terms',           text: 'Terms of use for sercle.com.' },
  { href: 'aeon/privacy.html', title: 'Aeon Privacy Notice', text: 'Aeon privacy notice. Personal information, data.' },
  { href: 'aeon/terms.html',   title: 'Aeon Terms',      text: 'Aeon terms of use.' },
  { href: 'atmos/privacy.html',title: 'Atmos Privacy Notice', text: 'Atmos privacy notice. Personal information, data.' },
  { href: 'atmos/terms.html',  title: 'Atmos Terms',     text: 'Atmos terms of use.' },
  { href: 'credits.html',      title: 'Credits',         text: 'Image credits. NASA Earth imagery, AI-generated imagery disclosure.' }
];
window.sercleSearch = function (query) {
  var words = String(query || '').toLowerCase().replace(/[^a-z0-9@.\s-]/g, ' ').split(/\s+/).filter(function (w) { return w.length >= 2; }).slice(0, 8);   // 1-letter words match everything
  if (!words.length) return [];
  var items = (window.SERCLE_WORLDS || []).map(function (w) {
    var st = (window.SERCLE_STATUS || {})[w.status] || { label: '' };
    return { href: 'world.html#' + w.id, title: w.name, kind: 'World · ' + st.label, text: w.copy + ' ' + st.label + ' world ' + (w.notice || '') };
  }).concat(window.SERCLE_SEARCH_PAGES.map(function (p) { return { href: p.href, title: p.title, kind: 'Page', text: p.text }; }));
  return items.map(function (it) {
    var t = it.title.toLowerCase(), b = it.text.toLowerCase(), score = 0;
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (t === w) score += 10; else if (t.indexOf(w) === 0) score += 6; else if (t.indexOf(w) > -1) score += 4;
      else if (b.indexOf(w) > -1) score += 1; else return null;   // every word must match somewhere
    }
    return { item: it, score: score };
  }).filter(Boolean).sort(function (a, b) { return b.score - a.score || a.item.title.localeCompare(b.item.title); }).map(function (r) { return r.item; });
};
