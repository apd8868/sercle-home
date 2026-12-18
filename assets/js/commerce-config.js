// Sercle Commerce connection for My Sercle (SERCLE-MY-ACCOUNT-001 §5). null = not connected: every commerce area shows "Not available yet".
// Connected by Owner order SERCLE-ACCOUNT-COMMERCE-INTEGRATION-060 (item 1): the real Commerce service, its connect-src in the CSP of
// account.html and vercel.json, and the interface in docs/my-sercle/commerce-interface.md. Commerce decides on its server who may see
// what: checkout, test products and prices exist only for allow-listed test accounts; everyone else gets "Not available yet".
// A8 (Owner, 2026-12-18): PayPal Expanded Checkout in the browser, SANDBOX only; Commerce opens it for listed test accounts in a
// window of at most 60 minutes. The PayPal client id comes from Commerce per payment, never from this file.
// scripts/check-website-v1.mjs accepts only null or exactly this value. Synthetic data is never configured here (local checks inject it).
window.SERCLE_COMMERCE = { baseUrl: 'https://commerce.sercle.com', processors: { paypal: 'paypal_expanded' } };
