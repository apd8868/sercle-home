var PAGES = {
  about: ['About', 'See the About page.'],
  community: ['Community', 'See the Community page.'],
  pricing: ['Pricing', 'Pricing is not published yet.'],
  support: ['Support', 'See the Support page.'],
  privacy: ['Privacy', 'See the Privacy page.'],
  terms: ['Terms', 'See the Terms page.'],
  careers: ['Careers', 'See the Careers page.'],
  contact: ['Contact', 'See the Contact page.']
};
// SERCLE-WEB-002: these now have real pages; old links (bookmarks, search engines) go straight there.
// ACCOUNT-062: free accounts are open; the old create, join, recovery and account links go to My Sercle.
var MOVED = { 'create-account': 'account', join: 'account', recovery: 'account', account: 'account', community: 'community.html', careers: 'careers.html', contact: 'contact.html' };
function show() {
  var k = (location.hash || '').slice(1), p = PAGES[k] || ['This page', 'This page is not available yet.'];
  if (MOVED[k]) { location.replace(MOVED[k]); return; }
  document.getElementById('na-title').textContent = p[0] + ' is not available yet.';
  document.getElementById('na-body').textContent = p[1];
  document.title = p[0] + ' — Sercle';
}
window.addEventListener('hashchange', show); show();
