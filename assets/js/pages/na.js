var PAGES = {
  about: ['About', 'See the About page.'],
  community: ['Community', 'See the Community page.'],
  pricing: ['Pricing', 'Pricing is not published yet.'],
  support: ['Support', 'See the Support page.'],
  'create-account': ['Create account', 'Free Sercle accounts are created at sercle.com/account.'],
  join: ['Join Sercle', 'Joining means creating a free Sercle Account at sercle.com/account.'],
  recovery: ['Password recovery', 'Password recovery is not available yet.'],
  privacy: ['Privacy', 'See the Privacy page.'],
  terms: ['Terms', 'See the Terms page.'],
  careers: ['Careers', 'See the Careers page.'],
  account: ['Sercle Account', 'Sercle Account is not available yet.'],
  contact: ['Contact', 'See the Contact page.']
};
// SERCLE-WEB-002: these now have real pages; old links (bookmarks, search engines) go straight there.
var MOVED = { community: 'community.html', careers: 'careers.html', contact: 'contact.html' };
function show() {
  var k = (location.hash || '').slice(1), p = PAGES[k] || ['This page', 'This page is not available yet.'];
  if (MOVED[k]) { location.replace(MOVED[k]); return; }
  document.getElementById('na-title').textContent = p[0] + ' is not available yet.';
  document.getElementById('na-body').textContent = p[1];
  document.title = p[0] + ' — Sercle';
}
window.addEventListener('hashchange', show); show();
