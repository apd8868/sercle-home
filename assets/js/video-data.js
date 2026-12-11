// SERCLE-WEB-002 Watch video (prepared, OFF). While SERCLE_VIDEO is null the home button stays disabled with "Video coming soon."
// To enable (needs an Owner-approved video): put the files under assets/video/ and set, for example,
//   window.SERCLE_VIDEO = { src: 'assets/video/sercle-intro-1080p.mp4', type: 'video/mp4', poster: 'assets/video/sercle-intro-poster.jpg',
//                           captions: 'assets/video/sercle-intro.en.vtt', captionsLang: 'en', title: 'Sercle introduction' };
// and allow media in index.html's CSP meta (media-src 'self'). scripts/check-website-v1.mjs refuses an enabled video whose files,
// captions or CSP are missing. Video is self-hosted: no third-party player, no tracking.
window.SERCLE_VIDEO = null;
