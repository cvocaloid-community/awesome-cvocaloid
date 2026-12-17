(function () {
  var items = window.__ITEMS__ || [];
  var q = document.getElementById('q');
  var tg = document.getElementById('tag');
  var ch = document.getElementById('char');
  var list = document.getElementById('list');
  var count = document.getElementById('count');

  function norm(s) { return String(s || '').toLowerCase().normalize('NFKC').replace(/\s+/g, ' ').trim(); }
  function subseq(n, h) { var i = 0; for (var k = 0; k < h.length; k++) { if (h[k] === n[i]) i++; if (i >= n.length) return true; } return n.length === 0; }
  function dist(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    var p = []; for (var j = 0; j <= b.length; j++) p[j] = j;
    for (var i = 1; i <= a.length; i++) {
      var c = [i];
      for (var k = 1; k <= b.length; k++) c[k] = Math.min(p[k] + 1, c[k - 1] + 1, p[k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1));
      p = c;
    }
    return p[b.length];
  }
  function score(tok, it) {
    var n = norm(it.n), d = norm(it.d), t = norm((it.t || []).join(' ')), c = norm(it.c);
    if (n.indexOf(tok) === 0) return 100;
    if (n.indexOf(tok) >= 0) return 80;
    if (t.indexOf(tok) >= 0) return 60;
    if (c.indexOf(tok) >= 0) return 50;
    if (d.indexOf(tok) >= 0) return 40;
    if (tok.length >= 4 && subseq(tok, n)) return 20;
    if (tok.length >= 4 && dist(tok, n) <= 1) return 15;
    return 0;
  }
  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function card(it) {
    var h = '<a class="card" href="' + esc(it.u) + '" target="_blank" rel="noopener">';
    h += '<div class="nm">' + esc(it.n) + '</div>';
    h += '<div class="meta">' + (it.s ? '<span class="star">★' + it.s + '</span> · ' : '') + esc(it.l) + ' · ' + esc(it.c) + '</div>';
    if (it.d) h += '<div class="ds">' + esc(it.d) + '</div>';
    if (it.t && it.t.length) {
      h += '<div class="tags">';
      for (var k = 0; k < it.t.length; k++) h += '<span class="tg">' + esc(it.t[k]) + '</span>';
      h += '</div>';
    }
    return h + '</a>';
  }

  var feat = items.filter(function (x) { return x.f; });
  var pool = items.filter(function (x) { return !x.f; }).sort(function (a, b) { return (b.s || 0) - (a.s || 0); });
  var rec = pool.filter(function (x) { return (x.s || 0) > 0; }).slice(0, 12);
  var fEl = document.getElementById('featured');
  fEl.innerHTML = feat.length ? feat.slice(0, 12).map(card).join('') : '<p class="muted">暂无精选，欢迎在 GitHub 提名。</p>';
  document.getElementById('recommended').innerHTML = rec.map(card).join('');

  function rnd() {
    var it = items[Math.floor(Math.random() * items.length)];
    document.getElementById('randomBox').innerHTML = card(it);
  }
  document.getElementById('randomBtn').addEventListener('click', rnd);
  rnd();

  var sws = document.querySelectorAll('.sw');
  for (var i = 0; i < sws.length; i++) {
    sws[i].addEventListener('click', function () {
      document.documentElement.style.setProperty('--accent', this.getAttribute('data-color'));
      document.documentElement.style.setProperty('--soft', this.getAttribute('data-soft'));
      for (var j = 0; j < sws.length; j++) sws[j].classList.remove('on');
      this.classList.add('on');
    });
  }

  function render(rows) {
    count.textContent = '共 ' + rows.length + ' 个条目';
    var h = '';
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      h += '<li><a href="' + esc(r.u) + '" target="_blank" rel="noopener">' + esc(r.n) + '</a> <span class="muted">' + (r.s ? '★' + r.s + ' · ' : '') + esc(r.l) + (r.c ? ' · ' + esc(r.c) : '') + '</span>';
      if (r.d) h += '<div class="muted">' + esc(r.d) + '</div>';
      h += '</li>';
    }
    list.innerHTML = h;
  }

  function run() {
    var toks = norm(q.value).split(' ').filter(Boolean);
    var tsel = tg.value, csel = ch.value;
    var out = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (tsel && (it.ti || []).indexOf(tsel) < 0) continue;
      if (csel && it.c !== csel) continue;
      var total = 0, ok = true;
      for (var k = 0; k < toks.length; k++) { var s = score(toks[k], it); if (!s) { ok = false; break; } total += s; }
      if (!ok) continue;
      out.push([total, it]);
    }
    if (!toks.length) out.sort(function (a, b) { return (b[1].s || 0) - (a[1].s || 0); });
    else out.sort(function (a, b) { return (b[0] - a[0]) || ((b[1].s || 0) - (a[1].s || 0)); });
    render(out.map(function (x) { return x[1]; }));
  }

  q.addEventListener('input', run);
  tg.addEventListener('change', run);
  ch.addEventListener('change', run);
  var p = new URLSearchParams(location.search);
  if (p.get('q')) q.value = p.get('q');
  if (p.get('tag')) tg.value = p.get('tag');
  if (p.get('char')) ch.value = p.get('char');
  run();
})();
