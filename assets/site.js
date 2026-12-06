/* Site-wide: small-screen menu toggle. */
(function () {
  var h = document.querySelector('header.site'), b = document.querySelector('.nav-toggle');
  if (!h || !b) return;
  b.addEventListener('click', function () {
    var open = h.classList.toggle('nav-open');
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
})();
