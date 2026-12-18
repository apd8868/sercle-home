// Sercle Commerce connection for My Sercle (SERCLE-MY-ACCOUNT-001 §5). null = not connected: every commerce area shows "Not available yet".
// Setting it needs Owner authorization (a real Commerce service, its connect-src in the CSP, and the interface in docs/my-sercle/commerce-interface.md).
// scripts/check-website-v1.mjs refuses anything but null until then. Synthetic data is never configured here (local checks inject it).
window.SERCLE_COMMERCE = null;
