/* Image viewer. Progressive enhancement: every page works without this file.
   Reads #viewer-data (JSON written by the build). Series pages open the viewer from the grid and keep the URL in
   step with the work on screen; work pages open it from the large image and detail shots. */
(function () {
  'use strict';
  var dataEl = document.getElementById('viewer-data');
  if (!dataEl) return;
  var D = JSON.parse(dataEl.textContent), S = D.s;
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DUR = reduce ? 0 : 220, EASE = 'cubic-bezier(.2,.7,.2,1)';
  var PAD_T = 52, MARGIN = 12;

  /* ---------- data ---------- */
  var slides = [];
  D.works.forEach(function (w, wi) { w.images.forEach(function (im, ii) { slides.push({ w: w, wi: wi, im: im, ii: ii, n: w.images.length, url: w.url + (ii ? (ii + 1) + '/' : '') }); }); });
  if (!slides.length) return;
  function imgUrl(s, width) { var im = s.im; if (im.u) return im.u.replace('{w}', width); return D.base + '/' + s.w.slug + '/' + im.n + '-' + width + '-' + im.h + '.webp'; }
  function pick(im, cssW) {
    var need = cssW * Math.min(window.devicePixelRatio || 1, 2.5), ws = im.ws;
    for (var i = 0; i < ws.length; i++) { if (ws[i] >= need && ws[i] <= 1600) return ws[i]; }
    var cap = ws.filter(function (x) { return x <= 1600; });
    return cap.length ? cap[cap.length - 1] : ws[0];
  }

  /* ---------- DOM ---------- */
  var el = document.createElement('div');
  el.className = 'vw' + (D.mode === 'photo' ? ' vw-photo' : ''); el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', S.viewer);
  el.innerHTML =
    '<div class="vw-bg"></div>' +
    '<div class="vw-stage"><div class="vw-track"></div></div>' +
    '<div class="vw-ui vw-count" aria-live="polite"></div>' +
    '<button type="button" class="vw-ui vw-x"></button>' +
    '<button type="button" class="vw-ui vw-prev"></button><button type="button" class="vw-ui vw-next"></button>' +
    '<div class="vw-cap"><div class="vw-t"><em></em><br><span class="c"></span><br><span class="vw-sub"></span><div class="vw-views" role="group"></div></div>' +
    '<div class="vw-links"><button type="button" class="z"></button><a class="more"></a></div></div>';
  document.body.appendChild(el);
  var bg = el.querySelector('.vw-bg'), stage = el.querySelector('.vw-stage'), track = el.querySelector('.vw-track');
  var bX = el.querySelector('.vw-x'), bP = el.querySelector('.vw-prev'), bN = el.querySelector('.vw-next'), bZ = el.querySelector('.z');
  var more = el.querySelector('.more'), count = el.querySelector('.vw-count'), sub = el.querySelector('.vw-sub'), viewsBox = el.querySelector('.vw-views'), thumbsFor = -1;
  bX.textContent = S.close; bX.setAttribute('aria-label', S.close);
  bP.textContent = '←'; bP.setAttribute('aria-label', S.prev);
  bZ.textContent = S.zoom; bZ.setAttribute('aria-label', S.zoom);
  more.textContent = S.more;
  var cells = [0, 1, 2].map(function (k) {
    var sl = document.createElement('div'); sl.className = 'vw-slide'; sl.style.transform = 'translateX(' + ((k - 1) * 100) + '%)';
    sl.innerHTML = '<div class="vw-img"><img class="lq" alt="" draggable="false"><img class="hi" alt="" draggable="false"></div>';
    track.appendChild(sl);
    return { sl: sl, box: sl.firstChild, lq: sl.querySelector('.lq'), hi: sl.querySelector('.hi'), idx: -1, full: false, rest: null };
  });

  /* ---------- state ---------- */
  var cur = 0, open = false, pushed = false, origin = null, hideTimer = 0;
  var z = { s: 1, x: 0, y: 0 };
  var SW = 0, SH = 0;

  function mod(i) { return (i + slides.length) % slides.length; }
  function layout(c) {
    var s = slides[c.idx], im = s.im, padB = Math.max(el.querySelector('.vw-cap').offsetHeight, 72);
    var aw = SW - 2 * MARGIN, ah = SH - PAD_T - padB;
    var k = Math.min(aw / im.w, ah / im.hh, 1.5), dw = Math.round(im.w * k), dh = Math.round(im.hh * k);
    var left = Math.round((SW - dw) / 2), top = Math.round(PAD_T + (ah - dh) / 2);
    c.rest = { l: left, t: top, w: dw, h: dh };
    var b = c.box.style; b.left = left + 'px'; b.top = top + 'px'; b.width = dw + 'px'; b.height = dh + 'px';
  }
  function fill(c, idx) {
    var s = slides[idx]; c.idx = idx; c.full = false;
    c.box.style.transition = 'none'; c.box.style.transform = '';
    c.lq.src = s.im.lq; c.hi.classList.remove('on'); c.hi.alt = s.w.title || s.w.cap; layout(c);
    var u = imgUrl(s, pick(s.im, c.rest.w)); c.hi.onload = null; c.hi.src = u;
    var h = c.hi; (h.decode ? h.decode() : Promise.resolve()).then(function () { h.classList.add('on'); }, function () { h.classList.add('on'); });
  }
  function measure() { SW = window.innerWidth; SH = window.innerHeight; }
  function populate() {
    updateUI();
    fill(cells[1], cur); fill(cells[0], mod(cur - 1)); fill(cells[2], mod(cur + 1));
    if (slides.length === 1) { cells[0].sl.style.visibility = cells[2].sl.style.visibility = 'hidden'; }
    track.style.transition = 'none'; track.style.transform = '';
  }
  function updateUI() {
    var s = slides[cur], w = s.w;
    el.querySelector('em').textContent = w.title; el.querySelector('.c').textContent = w.cap + (w.avail ? '. ' + w.avail : '');
    count.textContent = D.works.length > 1 ? (s.wi + 1) + ' / ' + D.works.length : '';
    sub.textContent = [s.n > 1 ? (s.ii + 1) + ' / ' + s.n : '', s.im.l].filter(Boolean).join('   ');
    buildThumbs(s);
    more.href = w.url; bN.textContent = cur === slides.length - 1 && slides.length > 1 ? S.start : '→';
    bN.setAttribute('aria-label', cur === slides.length - 1 ? S.start : S.next);
    bP.style.display = bN.style.display = slides.length > 1 ? '' : 'none';
    el.classList.toggle('zoomed-ui', z.s > 1);
    stage.classList.toggle('zoomed', z.s > 1);
    bZ.setAttribute('aria-pressed', z.s > 1 ? 'true' : 'false');
  }

  function buildThumbs(s) {
    if (thumbsFor !== s.wi) {
      thumbsFor = s.wi; viewsBox.textContent = '';
      if (s.n > 1) slides.forEach(function (t, k) {
        if (t.wi !== s.wi) return;
        var b = document.createElement('button'), im = document.createElement('img');
        b.type = 'button'; b.setAttribute('aria-label', S.view + ' ' + (t.ii + 1) + (t.im.l ? ', ' + t.im.l : ''));
        im.alt = ''; im.src = imgUrl(t, t.im.ws[0]); b.appendChild(im); b.setAttribute('data-k', k);
        b.addEventListener('click', function () { jump(k); });
        viewsBox.appendChild(b);
      });
    }
    [].forEach.call(viewsBox.children, function (b) { b.setAttribute('aria-current', +b.getAttribute('data-k') === cur ? 'true' : 'false'); });
  }
  function jump(k) { if (k === cur || busy) return; cur = k; resetZoom(0); populate(); sync(false); showUI(true); }

  /* ---------- transforms ---------- */
  function tf(node, x, y, k, dur) {
    node.style.transition = dur ? 'transform ' + dur + 'ms ' + EASE : 'none';
    node.style.transform = (x || y || k !== 1) ? 'translate(' + x + 'px,' + y + 'px) scale(' + k + ')' : '';
  }
  function curCell() { return cells[1]; }
  function clampZ(c, k, x, y) {
    var r = c.rest, cx = r.l + r.w / 2, cy = r.t + r.h / 2, w = r.w * k, h = r.h * k;
    if (w >= SW) { x = Math.min(x, w / 2 - cx); x = Math.max(x, SW - cx - w / 2); } else x = SW / 2 - cx;
    if (h >= SH) { y = Math.min(y, h / 2 - cy); y = Math.max(y, SH - cy - h / 2); } else y = SH / 2 - cy;
    return [x, y];
  }
  function maxScale(c) { var im = slides[c.idx].im; return Math.min(6, Math.max(3, im.ws[im.ws.length - 1] / c.rest.w * 1.5)); }
  function setZoom(k, px, py, dur) {
    var c = curCell(), r = c.rest, cx = r.l + r.w / 2, cy = r.t + r.h / 2, k0 = z.s;
    k = Math.max(1, Math.min(k, maxScale(c)));
    var x = (px - cx) - ((px - cx) - z.x) * (k / k0), y = (py - cy) - ((py - cy) - z.y) * (k / k0);
    if (k === 1) { x = 0; y = 0; } else { var cl = clampZ(c, k, x, y); x = cl[0]; y = cl[1]; }
    z.s = k; z.x = x; z.y = y; tf(c.box, x, y, k, dur || 0);
    if (k > 1) { loadFull(c); showUI(true); }
    updateUI();
  }
  function loadFull(c) {
    if (c.full) return; c.full = true;
    var s = slides[c.idx], ws = s.im.ws, big = ws[ws.length - 1];
    if (big <= pick(s.im, c.rest.w)) return;
    var im = new Image(), hi = c.hi; im.onload = function () { if (c.idx === slides.indexOf(s)) hi.src = im.src; }; im.src = imgUrl(s, big);
  }
  function resetZoom(dur) { if (z.s !== 1) { z.s = 1; z.x = z.y = 0; tf(curCell().box, 0, 0, 1, dur || 0); } updateUI(); }

  /* ---------- navigation ---------- */
  var busy = false;
  function go(dir, fromGesture, dragX) {
    if (busy || slides.length < 2) return;
    busy = true; resetZoom(0);
    var from = dragX || 0, to = -dir * SW;
    track.style.transition = 'none'; track.style.transform = 'translateX(' + from + 'px)';
    void track.offsetWidth;
    track.style.transition = DUR ? 'transform ' + DUR + 'ms ' + EASE : 'none'; track.style.transform = 'translateX(' + to + 'px)';
    setTimeout(function () {
      cur = mod(cur + dir); populate(); busy = false; sync(false); showUI(false);
    }, DUR + 20);
  }
  function snapBack() {
    track.style.transition = DUR ? 'transform ' + DUR + 'ms ' + EASE : 'none'; track.style.transform = '';
    tf(curCell().box, 0, 0, 1, DUR); bg.style.transition = DUR ? 'opacity ' + DUR + 'ms linear' : 'none'; bg.style.opacity = 1;
  }

  /* ---------- history ---------- */
  var basePath = location.pathname;
  function urlFor(s) { return s.url; }
  function sync(push) {
    if (D.mode === 'photo') return; /* single photo: the address never changes */
    var u = urlFor(slides[cur]);
    if (push) { history.pushState({ vw: 1 }, '', u); pushed = true; } else if (pushed) history.replaceState({ vw: 1 }, '', u);
  }
  function fromLocation() {
    if (location.pathname === basePath) return -1;
    for (var i = 0; i < slides.length; i++) if (slides[i].url === location.pathname) return i;
    return -1;
  }
  window.addEventListener('popstate', function () {
    var i = fromLocation();
    if (i >= 0) { if (!open) show(i, null, true); else if (i !== cur) { cur = i; resetZoom(0); populate(); } }
    else if (open) { pushed = false; hide(true); }
  });

  /* ---------- show / hide ---------- */
  var scrollbar = 0;
  function lockPage() {
    scrollbar = window.innerWidth - document.documentElement.clientWidth;
    root.classList.add('vw-open'); if (scrollbar > 0) document.body.style.paddingRight = scrollbar + 'px';
    [].forEach.call(document.querySelectorAll('#page'), function (n) { n.setAttribute('inert', ''); n.setAttribute('aria-hidden', 'true'); });
  }
  function unlockPage() {
    root.classList.remove('vw-open'); document.body.style.paddingRight = '';
    [].forEach.call(document.querySelectorAll('#page'), function (n) { n.removeAttribute('inert'); n.removeAttribute('aria-hidden'); });
  }
  function rectOf(node) { return node ? node.getBoundingClientRect() : null; }
  function visible(r) { return r && r.width > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth; }
  function thumbFor(s) { return D.mode === 'series' ? document.querySelector('.grid a[data-i="' + s.wi + '"] img') : origin && origin.querySelector ? origin.querySelector('img') : null; }

  function show(i, thumbImg, instant) {
    cur = i; measure(); open = true; el.hidden = false; lockPage(); z.s = 1; z.x = z.y = 0;
    el.classList.remove('hide', 'zoomed-ui'); populate();
    if (!instant) sync(true);
    var c = curCell(), tr = rectOf(thumbImg);
    bg.style.opacity = 1;
    if (!instant && DUR && visible(tr)) {
      var r = c.rest, k = tr.width / r.w, dx = tr.left + tr.width / 2 - (r.l + r.w / 2), dy = tr.top + tr.height / 2 - (r.t + r.h / 2);
      thumbImg.style.visibility = 'hidden';
      c.box.style.transition = 'none'; c.box.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + k + ')';
      bg.style.transition = 'none'; bg.style.opacity = 0; void c.box.offsetWidth;
      c.box.style.transition = 'transform ' + DUR + 'ms ' + EASE; c.box.style.transform = '';
      bg.style.transition = 'opacity ' + DUR + 'ms linear'; bg.style.opacity = 1;
      setTimeout(function () { thumbImg.style.visibility = ''; }, DUR + 30);
    } else if (!instant && DUR) { bg.style.transition = 'none'; bg.style.opacity = 0; void bg.offsetWidth; bg.style.transition = 'opacity ' + DUR + 'ms linear'; bg.style.opacity = 1; }
    bX.focus({ preventScroll: true }); showUI(false);
  }
  function hide(fromPop, flick) {
    if (!open) return;
    if (!fromPop && pushed) { history.back(); return; }
    open = false; clearTimeout(hideTimer);
    var c = curCell(), th = thumbFor(slides[cur]), tr = rectOf(th), finish = function () {
      el.hidden = true; unlockPage(); if (th) th.style.visibility = '';
      resetZoom(0); bg.style.opacity = 1; track.style.transform = '';
      var back = D.mode === 'series' ? document.querySelector('.grid a[data-i="' + slides[cur].wi + '"]') : origin;
      if (back && back.focus) {
        if (!visible(back.getBoundingClientRect()) && back.scrollIntoView) back.scrollIntoView({ block: 'center' });
        back.focus({ preventScroll: true });
      }
    };
    if (DUR && slides[cur].ii === 0 && visible(tr) && z.s === 1 && !flick) {
      var r = c.rest, k = tr.width / r.w, dx = tr.left + tr.width / 2 - (r.l + r.w / 2), dy = tr.top + tr.height / 2 - (r.t + r.h / 2);
      th.style.visibility = 'hidden'; el.classList.add('hide');
      c.box.style.transition = 'transform ' + DUR + 'ms ' + EASE; c.box.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + k + ')';
      bg.style.transition = 'opacity ' + DUR + 'ms linear'; bg.style.opacity = 0;
      setTimeout(function () { th.style.visibility = ''; finish(); }, DUR + 20);
    } else if (DUR) {
      el.classList.add('hide');
      if (flick) { c.box.style.transition = 'transform ' + DUR + 'ms ' + EASE + ', opacity ' + DUR + 'ms linear'; c.box.style.transform += ' translateY(' + (flick * SH * .3) + 'px)'; c.box.style.opacity = 0; }
      bg.style.transition = 'opacity ' + DUR + 'ms linear'; bg.style.opacity = 0;
      setTimeout(function () { c.box.style.opacity = ''; finish(); }, DUR + 20);
    } else finish();
  }

  /* ---------- controls visibility ---------- */
  function showUI(arm) {
    el.classList.remove('hide'); clearTimeout(hideTimer);
    if (arm !== false && z.s === 1 && !(window.matchMedia && matchMedia('(hover: none)').matches)) {
      hideTimer = setTimeout(function () { if (!el.contains(document.activeElement) || document.activeElement === bX) el.classList.add('hide'); }, 3000);
    }
  }
  el.addEventListener('mousemove', function () { showUI(true); });

  /* ---------- gestures ---------- */
  var ptrs = {}, nptr = 0, g = null, lastTap = null, tapTimer = 0, samples = [];
  function zoneAt(x, y) {
    var r = curCell().box.getBoundingClientRect(); if (z.s > 1) return 'zoomed';
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return 'out';
    var f = (x - r.left) / r.width; return f < 1 / 3 ? 'prev' : f > 2 / 3 ? 'next' : 'mid';
  }
  stage.addEventListener('pointerdown', function (e) {
    if (e.button > 0 && e.pointerType === 'mouse') return;
    try { stage.setPointerCapture(e.pointerId); } catch (err) {} ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; nptr++;
    if (nptr === 1) { g = { mode: null, x0: e.clientX, y0: e.clientY, t0: e.timeStamp, zx: z.x, zy: z.y, type: e.pointerType, moved: false }; samples = [{ x: e.clientX, y: e.clientY, t: e.timeStamp }]; }
    else if (nptr === 2) {
      var a = Object.keys(ptrs).map(function (k) { return ptrs[k]; });
      g = { mode: 'pinch', d0: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1, s0: z.s, zx: z.x, zy: z.y, mx: (a[0].x + a[1].x) / 2, my: (a[0].y + a[1].y) / 2, moved: true };
      track.style.transition = 'none'; track.style.transform = '';
    }
  });
  stage.addEventListener('pointermove', function (e) {
    if (!ptrs[e.pointerId]) { var zn = zoneAt(e.clientX, e.clientY); if (stage.dataset.zone !== zn) stage.dataset.zone = zn; return; }
    ptrs[e.pointerId].x = e.clientX; ptrs[e.pointerId].y = e.clientY;
    if (!g) return;
    if (g.mode === 'pinch' && nptr >= 2) {
      var a = Object.keys(ptrs).map(function (k) { return ptrs[k]; }), d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
      var mx = (a[0].x + a[1].x) / 2, my = (a[0].y + a[1].y) / 2, c = curCell(), r = c.rest, cx = r.l + r.w / 2, cy = r.t + r.h / 2;
      var k = Math.max(1, Math.min(g.s0 * d / g.d0, maxScale(c))), k0 = g.s0;
      var x = (mx - cx) - ((g.mx - cx) - g.zx) * (k / k0), y = (my - cy) - ((g.my - cy) - g.zy) * (k / k0);
      var cl = clampZ(c, k, x, y); z.s = k; z.x = k === 1 ? 0 : cl[0]; z.y = k === 1 ? 0 : cl[1]; tf(c.box, z.x, z.y, k, 0);
      if (k > 1) { loadFull(c); showUI(false); el.classList.add('zoomed-ui'); stage.classList.add('zoomed'); }
      return;
    }
    if (nptr !== 1) return;
    var dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    samples.push({ x: e.clientX, y: e.clientY, t: e.timeStamp }); if (samples.length > 6) samples.shift();
    if (!g.moved && Math.hypot(dx, dy) > 8) g.moved = true;
    if (z.s > 1) {
      if (!g.moved) return; g.mode = 'pan'; var c2 = curCell(), cl2 = clampZ(c2, z.s, g.zx + dx, g.zy + dy); z.x = cl2[0]; z.y = cl2[1]; tf(c2.box, z.x, z.y, z.s, 0); return;
    }
    if (g.type === 'mouse' || busy) return;
    if (!g.mode && g.moved) g.mode = Math.abs(dx) > Math.abs(dy) ? 'swipe' : 'dismiss';
    if (g.mode === 'swipe') { track.style.transition = 'none'; track.style.transform = 'translateX(' + dx + 'px)'; }
    else if (g.mode === 'dismiss') {
      var p = Math.min(Math.abs(dy) / (SH * .5), 1);
      tf(curCell().box, dx * .3, dy, 1 - p * .25, 0); bg.style.transition = 'none'; bg.style.opacity = 1 - p; el.classList.add('hide');
    }
  });
  function velocity() {
    if (samples.length < 2) return { x: 0, y: 0 };
    var a = samples[0], b = samples[samples.length - 1], dt = Math.max(b.t - a.t, 1); return { x: (b.x - a.x) / dt, y: (b.y - a.y) / dt };
  }
  function end(e) {
    if (!ptrs[e.pointerId]) return;
    var up = e.type === 'pointerup'; delete ptrs[e.pointerId]; nptr = Object.keys(ptrs).length;
    if (!g) return;
    if (g.mode === 'pinch') { if (nptr < 2) { if (z.s < 1.03) resetZoom(DUR); g = null; updateUI(); } return; }
    if (nptr) return;
    var dx = e.clientX - g.x0, dy = e.clientY - g.y0, v = velocity(), mode = g.mode, gg = g; g = null;
    if (!up) { snapBack(); return; }
    if (mode === 'swipe') {
      if (Math.abs(dx) > SW * .2 || (Math.abs(v.x) > .45 && Math.abs(dx) > 24)) go(dx < 0 ? 1 : -1, true, dx); else snapBack();
    } else if (mode === 'dismiss') {
      if (Math.abs(dy) > SH * .18 || (Math.abs(v.y) > .6 && Math.abs(dy) > 24)) hide(false, dy < 0 ? -1 : 1); else snapBack();
    } else if (mode === 'pan') { /* stays where it was dropped */ }
    else if (!gg.moved) tap(e, gg);
  }
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);

  function tap(e, gg) {
    var x = e.clientX, y = e.clientY, now = e.timeStamp, touch = gg.type !== 'mouse';
    if (touch && lastTap && now - lastTap.t < 320 && Math.hypot(x - lastTap.x, y - lastTap.y) < 32) {
      clearTimeout(tapTimer); lastTap = null;
      if (z.s > 1) setZoom(1, x, y, DUR); else setZoom(2.5, x, y, DUR); return;
    }
    var zn = zoneAt(x, y);
    if (zn === 'out') { hide(); return; }
    if (zn === 'zoomed') { lastTap = { x: x, y: y, t: now, touch: touch }; return; }
    if (!touch) {
      if (zn === 'prev') go(-1); else if (zn === 'next') go(1);
      lastTap = { x: x, y: y, t: now, touch: touch };
      return;
    }
    lastTap = { x: x, y: y, t: now, touch: touch };
    clearTimeout(tapTimer); tapTimer = setTimeout(function () { if (el.classList.contains('hide')) showUI(false); else el.classList.add('hide'); }, 330);
  }
  stage.addEventListener('dblclick', function (e) {
    if (lastPointerIsTouch()) return;
    var zn = zoneAt(e.clientX, e.clientY);
    if (z.s > 1) setZoom(1, e.clientX, e.clientY, DUR); else if (zn === 'mid') setZoom(2.5, e.clientX, e.clientY, DUR);
  });
  function lastPointerIsTouch() { return !!(lastTap && lastTap.touch); }
  stage.addEventListener('wheel', function (e) {
    e.preventDefault();
    if (e.ctrlKey) setZoom(z.s * Math.exp(-e.deltaY * .01), e.clientX, e.clientY, 0);
    else if (z.s > 1) { var c = curCell(), cl = clampZ(c, z.s, z.x - e.deltaX, z.y - e.deltaY); z.x = cl[0]; z.y = cl[1]; tf(c.box, z.x, z.y, z.s, 0); }
  }, { passive: false });
  stage.addEventListener('dragstart', function (e) { e.preventDefault(); });

  /* ---------- buttons and keys ---------- */
  bX.addEventListener('click', function () { hide(); });
  bP.addEventListener('click', function () { go(-1); }); bN.addEventListener('click', function () { go(1); });
  bZ.addEventListener('click', function () { if (z.s > 1) setZoom(1, SW / 2, SH / 2, DUR); else setZoom(2.5, SW / 2, SH / 2, DUR); });
  more.addEventListener('click', function () { /* normal link navigation */ });
  document.addEventListener('keydown', function (e) {
    if (!open) return;
    showUI(true);
    if (e.key === 'Escape') { e.preventDefault(); hide(); }
    else if (e.key === 'ArrowRight' && z.s === 1) { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowLeft' && z.s === 1) { e.preventDefault(); go(-1); }
    else if (e.key === '+' || e.key === '=') setZoom(z.s * 1.5, SW / 2, SH / 2, DUR);
    else if (e.key === '-') setZoom(z.s / 1.5, SW / 2, SH / 2, DUR);
    else if (e.key === '0') setZoom(1, SW / 2, SH / 2, DUR);
    else if (e.key === 'Tab') {
      var f = [].filter.call(el.querySelectorAll('button,a[href]'), function (n) { return n.offsetParent !== null && !n.disabled; });
      if (!f.length) return; var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!el.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    }
  });
  window.addEventListener('resize', function () {
    if (!open) return; measure(); resetZoom(0); cells.forEach(function (c) { if (c.idx >= 0) layout(c); });
  });

  /* ---------- openers ---------- */
  [].forEach.call(document.querySelectorAll('[data-vw]'), function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0) return;
      e.preventDefault(); origin = a;
      var i = +a.getAttribute('data-vw'), th = a.querySelector('img');
      if (D.mode === 'series') { var j = slides.findIndex(function (s) { return s.wi === i && s.ii === 0; }); show(j, th); }
      else show(i, th);
    });
  });

  /* ---------- work page: share and copy ---------- */
  var cp = document.querySelector('[data-copy]'), sh = document.querySelector('[data-share]');
  if (cp) cp.addEventListener('click', function () {
    var done = function () { var t = cp.textContent; cp.textContent = S.copied; setTimeout(function () { cp.textContent = t; }, 1800); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(location.origin + location.pathname).then(done, done); else done();
  });
  if (sh) { if (!navigator.share) sh.hidden = true; else sh.addEventListener('click', function () { navigator.share({ title: document.title, url: location.origin + location.pathname }).catch(function () {}); }); }
})();
