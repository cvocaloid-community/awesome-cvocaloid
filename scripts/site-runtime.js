(function () {
  var root = document.documentElement;
  var items = window.__ITEMS__ || [];
  var q = document.getElementById('q');
  var tg = document.getElementById('tag');
  var ch = document.getElementById('char');
  var list = document.getElementById('list');
  var count = document.getElementById('count');
  var IS_EN = root.lang === 'en';

  function norm(s) { return String(s || '').toLowerCase().normalize('NFKC').replace(/\s+/g, ' ').trim(); }
  function subseq(n, h) { var i = 0; for (var k = 0; k < h.length; k++) { if (h[k] === n[i]) i++; if (i >= n.length) return true; } return n.length === 0; }
  function dist(a, b) {
    if (a === b) return 0; if (!a.length) return b.length; if (!b.length) return a.length;
    var p = []; for (var j = 0; j <= b.length; j++) p[j] = j;
    for (var i = 1; i <= a.length; i++) {
      var c = [i];
      for (var k = 1; k <= b.length; k++) c[k] = Math.min(p[k] + 1, c[k - 1] + 1, p[k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1));
      p = c;
    }
    return p[b.length];
  }
  function score(tok, it) {
    var n = norm(it.n), d = norm(it.d), t = norm((it.t || []).join(' ')) + ' ' + norm((it.te || []).join(' ')), c = norm(it.c) + ' ' + norm(it.ce || '');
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
  function card(it, rank) {
    var tags = (IS_EN ? (it.te || it.t) : (it.t || [])).map(function (x) { return '<span class="tag-pill">' + esc(x) + '</span>'; }).join('');
    return '<a class="repo-card ripple-host" href="' + esc(it.u) + '" target="_blank" rel="noopener">'
      + '<div class="card-top"><div class="card-top-left">' + (rank ? '<span class="rank">#' + rank + '</span>' : '') + '<span>' + esc(it.l || '—') + '</span></div>'
      + (it.s ? '<span class="stars">★ ' + it.s + '</span>' : '') + '</div>'
      + '<h3 class="repo-name">' + esc(it.n) + '</h3>'
      + (it.d ? '<p class="repo-desc">' + esc(it.d) + '</p>' : '<p class="repo-desc"></p>')
      + '<div class="card-foot">' + ((IS_EN ? it.ce : it.c) ? '<span class="singer-chip">' + esc(IS_EN ? it.ce : it.c) + '</span>' : '') + tags + '</div>'
      + '</a>';
  }

  // ---- pointer effects: cursor aura + click ring + ripple dots ----
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rafId = null, nx = -999, ny = -999;
  window.addEventListener('pointermove', function (e) {
    nx = e.clientX; ny = e.clientY;
    if (!rafId) {
      rafId = requestAnimationFrame(function () {
        root.style.setProperty('--cursor-x', nx + 'px');
        root.style.setProperty('--cursor-y', ny + 'px');
        rafId = null;
      });
    }
  }, { passive: true });

  document.addEventListener('pointerdown', function (e) {
    if (!reduced) {
      var ring = document.createElement('span');
      ring.className = 'click-ring';
      ring.style.left = e.clientX + 'px';
      ring.style.top = e.clientY + 'px';
      document.body.appendChild(ring);
      ring.addEventListener('animationend', function () { ring.remove(); }, { once: true });
    }
    var host = e.target.closest('.ripple-host');
    if (!host) return;
    var rect = host.getBoundingClientRect();
    var dot = document.createElement('span');
    dot.className = 'ripple-dot';
    var size = Math.max(rect.width, rect.height) * 0.6;
    dot.style.width = dot.style.height = size + 'px';
    dot.style.left = (e.clientX - rect.left) + 'px';
    dot.style.top = (e.clientY - rect.top) + 'px';
    host.appendChild(dot);
    dot.addEventListener('animationend', function () { dot.remove(); }, { once: true });
  });

  // ---- accent swatches: remember the chosen colour, including the active ring ----
  var sws = document.querySelectorAll('.swatch');
  var savedAccent = null, savedSinger = null;
  try { savedAccent = localStorage.getItem('cv-accent'); savedSinger = localStorage.getItem('cv-singer'); } catch (e) {}
  function paintSwatches() {
    for (var j = 0; j < sws.length; j++) {
      var hit = (savedSinger && sws[j].getAttribute('data-singer') === savedSinger) ||
        (savedAccent && String(sws[j].getAttribute('data-color')).toLowerCase() === String(savedAccent).toLowerCase());
      sws[j].classList.toggle('is-active', !!hit);
      sws[j].setAttribute('aria-pressed', hit ? 'true' : 'false');
    }
    if (!document.querySelector('.swatch.is-active') && sws.length) {
      sws[0].classList.add('is-active');
      sws[0].setAttribute('aria-pressed', 'true');
    }
  }
  for (var i = 0; i < sws.length; i++) {
    sws[i].addEventListener('click', function () {
      var c = this.getAttribute('data-color');
      root.style.setProperty('--accent', c);
      root.setAttribute('data-singer', this.getAttribute('data-singer') || '');
      savedAccent = c; savedSinger = this.getAttribute('data-singer') || '';
      paintSwatches();
      try { localStorage.setItem('cv-accent', c); localStorage.setItem('cv-singer', savedSinger); } catch (e) {}
    });
  }
  if (sws.length) paintSwatches();

  // ---- light/dark ----
  var themeBtn = document.getElementById('themeBtn');
  function theme() { return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function paintTheme() { if (themeBtn) themeBtn.textContent = theme() === 'dark' ? '☀' : '☾'; }
  if (themeBtn) {
    paintTheme();
    themeBtn.addEventListener('click', function () {
      var next = theme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('cv-theme', next); } catch (e) {}
      paintTheme();
    });
  }

  // ---- "/" focuses search ----
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && q && document.activeElement !== q && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) {
      e.preventDefault();
      q.focus();
    }
  });

  // ---- language switch keeps the current query (filters survive the switch) ----
  var langBtn = document.getElementById('langBtn');
  if (langBtn && location.search) {
    langBtn.setAttribute('href', langBtn.getAttribute('href') + location.search);
  }

  // ---- random pick: floating button + popover ----
  var popover = document.getElementById('drawPopover');
  var fab = document.getElementById('fabRandom');
  function fillDraw(it) {
    var title = document.getElementById('drawTitle');
    var desc = document.getElementById('drawDesc');
    var link = document.getElementById('drawLink');
    if (!title) return;
    title.textContent = it.n + ' · ★ ' + (it.s || 0);
    desc.textContent = it.d || '—';
    link.href = it.u;
  }
  function setDraw(open) {
    if (!popover) return;
    popover.classList.toggle('is-open', open);
    if (fab) fab.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function roll() {
    if (!items.length) return;
    fillDraw(items[Math.floor(Math.random() * items.length)]);
    setDraw(true);
  }
  if (fab) fab.addEventListener('click', function () { if (popover && popover.classList.contains('is-open')) setDraw(false); else roll(); });
  var nextBtn = document.getElementById('nextDrawBtn');
  if (nextBtn) nextBtn.addEventListener('click', roll);
  var closeBtn = document.getElementById('closeDrawBtn');
  if (closeBtn) closeBtn.addEventListener('click', function () { setDraw(false); });
  document.addEventListener('pointerdown', function (e) {
    if (popover && popover.classList.contains('is-open') && !popover.contains(e.target) && e.target !== fab && !fab.contains(e.target)) setDraw(false);
  });

  // ---- volume chooser dialog (about page): pick a character volume, then go ---
  var volDialog = document.getElementById('volDialog');
  var volFocusBack = null;
  function closeVol() {
    if (!volDialog) return;
    volDialog.classList.remove('is-open');
    if (volFocusBack && volFocusBack.focus) volFocusBack.focus();
  }
  if (volDialog) {
    var volTpl = '';
    var volOpens = document.querySelectorAll('.vol-open');
    for (var vi = 0; vi < volOpens.length; vi++) {
      volOpens[vi].addEventListener('click', function () {
        volTpl = this.getAttribute('data-vol-tpl') || '';
        volFocusBack = this;
        volDialog.classList.add('is-open');
        var first = volDialog.querySelector('.vol-pick');
        if (first) first.focus();
      });
    }
    var volClose = document.getElementById('volClose');
    if (volClose) volClose.addEventListener('click', closeVol);
    volDialog.addEventListener('click', function (e) { if (e.target === volDialog) closeVol(); });
    var picks = volDialog.querySelectorAll('.vol-pick');
    for (var pi = 0; pi < picks.length; pi++) {
      picks[pi].addEventListener('click', function () {
        var repo = this.getAttribute('data-repo');
        window.open(volTpl.replace('{repo}', repo), '_blank', 'noopener');
        closeVol();
      });
    }
  }

  // ---- Escape closes whichever overlay is open ----
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (popover && popover.classList.contains('is-open')) setDraw(false);
    if (volDialog && volDialog.classList.contains('is-open')) closeVol();
  });

  // ---- projects page ----
  if (!list) return;
  var NO_RESULTS = IS_EN ? 'No matching repositories' : '无匹配结果';
  function render(rows) {
    if (count) count.textContent = rows.length + ' / ' + items.length;
    list.innerHTML = rows.map(function (r, n) { return card(r, n + 1); }).join('') || '<p class="section-meta">' + NO_RESULTS + '</p>';
  }
  function syncUrl() {
    try {
      var sp = new URLSearchParams();
      if (q && q.value.trim()) sp.set('q', q.value.trim());
      if (tg && tg.value) sp.set('tag', tg.value);
      if (ch && ch.value) sp.set('char', ch.value);
      var qs = sp.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
    } catch (e) {}
  }
  function run() {
    var toks = norm(q && q.value ? q.value : '').split(' ').filter(Boolean);
    var tsel = tg ? tg.value : '', csel = ch ? ch.value : '';
    var out = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (tsel && (it.ti || []).indexOf(tsel) < 0) continue;
      if (csel && it.ci !== csel) continue;
      var total = 0, ok = true;
      for (var k = 0; k < toks.length; k++) { var s = score(toks[k], it); if (!s) { ok = false; break; } total += s; }
      if (!ok) continue;
      out.push([total, it]);
    }
    if (!toks.length) out.sort(function (a, b) { return (b[1].s || 0) - (a[1].s || 0); });
    else out.sort(function (a, b) { return (b[0] - a[0]) || ((b[1].s || 0) - (a[1].s || 0)); });
    render(out.map(function (x) { return x[1]; }));
    syncUrl();
  }
  if (q) {
    q.addEventListener('input', run);
    var form = q.closest('form');
    if (form) form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
  }
  if (tg) tg.addEventListener('change', run);
  if (ch) ch.addEventListener('change', run);
  var p = new URLSearchParams(location.search);
  if (p.get('q') && q) q.value = p.get('q');
  if (p.get('tag') && tg) tg.value = p.get('tag');
  if (p.get('char') && ch) ch.value = p.get('char');
  run();
})();
