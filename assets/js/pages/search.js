(function () {
  var form = document.getElementById('site-search'), input = document.getElementById('search-q');
  var list = document.getElementById('search-results'), status = document.getElementById('search-status');
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function run(q, push) {
    q = String(q || '').slice(0, 80);
    var results = window.sercleSearch(q);
    list.innerHTML = results.map(function (r) {
      return '<li><a href="' + esc(r.href) + '"><span class="search-kind">' + esc(r.kind) + '</span><strong>' + esc(r.title) + '</strong><span class="search-text">' + esc(r.text) + '</span></a></li>';
    }).join('');
    status.textContent = !q.trim() ? 'Type a World or page name.' : q.trim().length < 2 ? 'Type at least 2 characters.' : results.length ? results.length + (results.length === 1 ? ' result' : ' results') + ' for “' + q.trim() + '”.' : 'No results for “' + q.trim() + '”.';
    if (push) history.replaceState(null, '', q.trim() ? 'search.html?q=' + encodeURIComponent(q.trim()) : 'search.html');
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); run(input.value, true); });   // nothing is submitted anywhere
  input.addEventListener('input', function () { run(input.value, true); });
  input.value = new URLSearchParams(location.search).get('q') || '';
  run(input.value, false);
  if (!input.value) input.focus();
})();
