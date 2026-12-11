document.getElementById('community-worlds').innerHTML = SERCLE_WORLDS.filter(function (w) { return w.status === 'live'; }).map(function (w) {
  return '<li><a href="world.html#' + w.id + '"><strong>' + w.name + '</strong> — ' + w.copy + (w.notice ? ' <span class="world-notice">Existing members only; new members are paused.</span>' : '') + '</a></li>';
}).join('');
