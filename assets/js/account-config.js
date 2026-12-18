// Sercle Account connection for sercle.com (SERCLE-WEB-005). OFF until the Owner approves the production client
// registration `sercle-web` (origin https://sercle.com, return URI https://sercle.com/account).
// When approved, set for example:
//   window.SERCLE_ACCOUNT = { baseUrl: 'https://accounts.sercle.com', clientId: 'sercle-web', createAccount: true, signInMethods: true };
// and add https://accounts.sercle.com to connect-src in account.html and vercel.json (the site check enforces this).
// createAccount: true = free registration is open (Owner 2026-12-18; Account must serve ACCOUNT_REGISTRATION=open first). false while it is not.
window.SERCLE_ACCOUNT = { baseUrl: 'https://accounts.sercle.com', clientId: 'sercle-web', createAccount: false, signInMethods: true };
