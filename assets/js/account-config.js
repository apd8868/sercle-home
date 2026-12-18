// Sercle Account connection for sercle.com (SERCLE-WEB-005). OFF until the Owner approves the production client
// registration `sercle-web` (origin https://sercle.com, return URI https://sercle.com/account).
// When approved, set for example:
//   window.SERCLE_ACCOUNT = { baseUrl: 'https://accounts.sercle.com', clientId: 'sercle-web', createAccount: false, signInMethods: true };
// and add https://accounts.sercle.com to connect-src in account.html and vercel.json (the site check enforces this).
// createAccount stays false while new registration is not open for sercle.com.
window.SERCLE_ACCOUNT = { baseUrl: 'https://accounts.sercle.com', clientId: 'sercle-web', createAccount: false, signInMethods: true };
