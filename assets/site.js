/* Site-wide: small-screen menu toggle. */
(function () {
  var h = document.querySelector('header.site'), b = document.querySelector('.nav-toggle');
  if (!h || !b) return;
  b.addEventListener('click', function () {
    var open = h.classList.toggle('nav-open');
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
})();

/* Language menu: the globe toggles it; a tap or click outside, Escape, a page change and a back/forward restore all close it.
   It always starts closed. Remembers an explicit choice so detection never overrides it. */
(function () {
  var w = document.querySelector('.lang'), b = w && w.querySelector('.lang-btn'), m = w && w.querySelector('.lang-menu');
  if (!w || !b || !m) return;
  function set(open) { m.hidden = !open; w.classList.toggle('open', open); b.setAttribute('aria-expanded', open ? 'true' : 'false'); }
  set(false);
  b.addEventListener('click', function (e) { e.stopPropagation(); set(m.hidden); });
  function outside(e) { if (!m.hidden && !w.contains(e.target)) set(false); }
  document.addEventListener('pointerdown', outside, true); /* first, and works for taps on iOS, where taps on plain areas send no click */
  document.addEventListener('click', outside);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !m.hidden) { set(false); b.focus(); } });
  window.addEventListener('pageshow', function () { set(false); }); /* includes pages restored from the back/forward cache */
  window.addEventListener('pagehide', function () { set(false); });
  w.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-lang]');
    if (a) { try { localStorage.setItem('lang', a.getAttribute('data-lang')); } catch (x) {} set(false); }
  });
})();

// Footer copyright year follows the calendar (the markup holds a static fallback)
document.querySelectorAll('.cy').forEach(function(e){e.textContent=new Date().getFullYear()});
