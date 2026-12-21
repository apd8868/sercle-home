document.getElementById('world-grid').innerHTML = SERCLE_WORLDS.map(function (w) {
  var href = worldCardHref(w);
  return '<li><a class="world-card" href="' + href + '">' +
    worldPicture(w.id, '(max-width:359px) calc(100vw - 32px), (max-width:599px) calc(50vw - 22px), (max-width:1023px) calc(33vw - 30px), (max-width:1439px) 20vw, 260px', 'portrait') +
    '<span class="body">' + statusChip(w.status, w.statusLabel) + '<h3>' + w.name + '</h3><p>' + w.copy + (w.notice ? ' <span class="world-notice">New members paused.</span>' : '') + '</p><span class="go" aria-hidden="true">→</span></span>' +
    '<span class="visually-hidden">' + (href === w.publicUrl ? '. Open ' + w.name + ', external site.' : '. Open preview.') + '</span></a></li>';
}).join('') + '<li class="world-more"><p><strong>More to come.</strong>The universe is just the beginning.</p></li>';
