(function () {
  var v = window.SERCLE_VIDEO, btn = document.querySelector('[data-video-trigger]'), note = document.getElementById('video-na');
  if (!btn || !v || !v.src || !v.captions || !v.poster) return;          // not configured: the button stays disabled
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  btn.removeAttribute('aria-disabled'); btn.removeAttribute('aria-describedby'); btn.setAttribute('aria-haspopup', 'dialog');
  if (note) note.hidden = true;
  var dlg = document.createElement('dialog'); dlg.className = 'video-dialog'; dlg.setAttribute('aria-label', v.title || 'Sercle video');
  dlg.innerHTML = '<button class="icon-btn video-close" type="button"><span aria-hidden="true">×</span><span class="visually-hidden">Close video</span></button>' +
    '<video controls preload="none" playsinline poster="' + esc(v.poster) + '"><source src="' + esc(v.src) + '" type="' + esc(v.type || 'video/mp4') + '">' +
    '<track kind="captions" src="' + esc(v.captions) + '" srclang="' + esc(v.captionsLang || 'en') + '" label="Captions" default></video>';
  document.body.appendChild(dlg);
  var video = dlg.querySelector('video');
  btn.addEventListener('click', function (e) { e.preventDefault(); dlg.showModal(); dlg.querySelector('.video-close').focus(); });
  dlg.querySelector('.video-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('close', function () { video.pause(); setTimeout(function () { btn.focus(); }, 0); });   // after the dialog's own focus restore
})();
