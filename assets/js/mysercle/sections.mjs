// My Sercle: the one user management centre for every Sercle platform (SERCLE-MY-ACCOUNT-001/002).
// This registry is the single source for the sections, their stable links and what backs them.
// source: 'account'  = live Sercle Account capability (identity, profile, age, sessions, lifecycle, export)
//         'commerce' = Sercle Commerce (membership, purchases, payments, credits, assets, sales): not connected yet
//         'site'     = static information on sercle.com
//         'reserved' = planned extension, not available yet
//         'creator'  = Creator Center (MY-ACCOUNT-006): professional identity (Account profile extension) + work references from each platform
export const ORIGIN = 'https://sercle.com';
export const BASE_PATH = '/account';

export const GROUPS = [
  { id: 'account', label: 'Account' },
  { id: 'commerce', label: 'Plans & purchases' },
  { id: 'safety', label: 'Security & privacy' },
  { id: 'settings', label: 'Settings & help' }
];

export const SECTIONS = [
  { slug: 'overview', title: 'Overview', group: 'account', source: 'account', icon: 'home',
    summary: 'Your Sercle Account at a glance.' },
  { slug: 'personal-information', title: 'Personal Information', group: 'account', source: 'account', icon: 'user',
    summary: 'Your public profile, professional identity and age status.' },
  // MY-ACCOUNT-006: the one Creator Center entry. It only displays and aggregates: works stay on their platforms,
  // selling and money stay in Sercle Commerce (Seller Center below is reused, not duplicated).
  { slug: 'creator', title: 'Creator Center', group: 'account', source: 'creator', icon: 'spark',
    summary: 'One place for people who make, publish or sell on Sercle.' },
  { slug: 'membership', title: 'Membership', group: 'commerce', source: 'commerce', icon: 'badge',
    summary: 'Memberships and subscriptions, including reading memberships.' },
  { slug: 'products-access', title: 'Products & Access', group: 'commerce', source: 'commerce', icon: 'grid',
    summary: 'Which Sercle platforms and products you can use, and why.' },
  { slug: 'usage-credits', title: 'Usage & Credits', group: 'commerce', source: 'commerce', icon: 'gauge',
    summary: 'AI usage and resource credits across Sercle.' },
  // COMMERCE-CART-001: one cart for every platform. Shown only while Commerce answers with a cart.
  { slug: 'cart', title: 'Cart', group: 'commerce', source: 'commerce', icon: 'cart',
    summary: 'Everything you want to buy, from every Sercle platform.' },
  // COMMERCE-QUOTATION-001: custom requests and their quotes, for buyer and seller. Shown only while Commerce offers them or the person has one.
  { slug: 'quotes', title: 'Quotes', group: 'commerce', source: 'commerce', icon: 'quote',
    summary: 'Things made the way you want: ask, read the quote, accept it.' },
  { slug: 'purchases', title: 'Purchases', group: 'commerce', source: 'commerce', icon: 'bag',
    summary: 'Track your orders, and your purchase history.' },
  { slug: 'billing', title: 'Billing & Payments', group: 'commerce', source: 'commerce', icon: 'card',
    summary: 'Payment history, invoices and payment methods.' },
  { slug: 'library', title: 'My Library', group: 'commerce', source: 'commerce', icon: 'book',
    summary: 'Things you own or are licensed to use: e-books, audiobooks, works and assets.' },
  { slug: 'seller', title: 'Seller Center', group: 'commerce', source: 'commerce', icon: 'store',
    summary: 'Fulfillment Studio, sales, earnings and payouts.' },
  { slug: 'security', title: 'Security', group: 'safety', source: 'account', icon: 'shield',
    summary: 'Sign-in, sessions and account status.' },
  { slug: 'privacy', title: 'Privacy & Data', group: 'safety', source: 'account', icon: 'lock',
    summary: 'Download your data and see how it is handled.' },
  { slug: 'preferences', title: 'Preferences', group: 'settings', source: 'reserved', icon: 'sliders',
    summary: 'Language, display and other settings shared by every platform.' },
  { slug: 'notifications', title: 'Notifications', group: 'settings', source: 'commerce', icon: 'bell',
    summary: 'News about your orders and everything that waits for you.' },
  { slug: 'help', title: 'Help & Support', group: 'settings', source: 'site', icon: 'help',
    summary: 'Contact Sercle and find answers.' }
];

// Reserved extensions (routable, shown as "Not available yet"; never presented as working).
export const EXTENSIONS = [
  { slug: 'family', title: 'Family', summary: 'Family groups, shared purchases and protections for younger members.' },
  { slug: 'organization', title: 'Organization', summary: 'Teams, seats and organisation billing.' },
  { slug: 'developer', title: 'Developer', summary: 'Developer access, keys and integrations.' },
  { slug: 'verification', title: 'Identity Verification', summary: 'Verified identity where a product requires it.' },
  { slug: 'activity', title: 'Activity Center', summary: 'One timeline of activity across Sercle.' }
];

const BY_SLUG = new Map([...SECTIONS, ...EXTENSIONS].map((s) => [s.slug, s]));
export const section = (slug) => BY_SLUG.get(slug) || null;
export const isExtension = (slug) => EXTENSIONS.some((e) => e.slug === slug);

/** The stable link of a section: https://sercle.com/account/<slug> (overview is /account). */
export function sectionPath(slug) {
  if (!BY_SLUG.has(slug)) throw new Error('unknown My Sercle section: ' + slug);
  return slug === 'overview' ? BASE_PATH : BASE_PATH + '/' + slug;
}
export function sectionUrl(slug, { returnTo } = {}) {
  const u = new URL(sectionPath(slug), ORIGIN);
  if (returnTo) u.searchParams.set('return_to', returnTo);
  return u.href;
}
