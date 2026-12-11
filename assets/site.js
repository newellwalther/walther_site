/* Site-wide: small-screen menu toggle. */
(function () {
  var h = document.querySelector('header.site'), b = document.querySelector('.nav-toggle');
  if (!h || !b) return;
  b.addEventListener('click', function () {
    var open = h.classList.toggle('nav-open');
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
})();

/* Language menu: open/close, and remember an explicit choice so detection never overrides it. */
(function () {
  var w = document.querySelector('.lang'), b = w && w.querySelector('.lang-btn');
  if (!w || !b) return;
  function set(open) { w.classList.toggle('open', open); b.setAttribute('aria-expanded', open ? 'true' : 'false'); }
  b.addEventListener('click', function (e) { e.stopPropagation(); set(!w.classList.contains('open')); });
  document.addEventListener('click', function (e) { if (!w.contains(e.target)) set(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && w.classList.contains('open')) { set(false); b.focus(); } });
  w.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-lang]');
    if (a) { try { localStorage.setItem('lang', a.getAttribute('data-lang')); } catch (x) {} }
  });
})();
