/* Film excerpts: any .ch-frame[data-hls] becomes a streaming player on click. No download controls, no direct file link.
   Safari plays HLS natively; other browsers load the small hls.js library on first play. A protected curator page can
   reuse this file unchanged and only supply different data-hls URLs. */
(function () {
  'use strict';
  var frames = [].slice.call(document.querySelectorAll('.ch-frame[data-hls]'));
  var libPromise = null;
  function lib() {
    if (!libPromise) libPromise = new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = '/assets/vendor/hls.light.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
    return libPromise;
  }
  function start(frame) {
    if (frame.dataset.on) return Promise.resolve(frame.querySelector('video'));
    frame.dataset.on = '1';
    var v = document.createElement('video');
    v.setAttribute('playsinline', ''); v.muted = true; v.loop = true; v.controls = true; v.preload = 'auto';
    v.setAttribute('controlslist', 'nodownload noremoteplayback noplaybackrate'); v.disablePictureInPicture = true;
    v.setAttribute('aria-label', frame.dataset.label || 'Excerpt');
    v.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    frame.appendChild(v); frame.classList.add('playing');
    var url = frame.dataset.hls;
    if (v.canPlayType('application/vnd.apple.mpegurl')) { v.src = url; return Promise.resolve(v); }
    return lib().then(function () {
      if (!window.Hls || !window.Hls.isSupported()) { frame.classList.remove('playing'); v.remove(); delete frame.dataset.on; return v; }
      var h = new window.Hls({ maxBufferLength: 20 }); h.loadSource(url); h.attachMedia(v); frame._hls = h; return v;
    });
  }
  function play(frame) { return start(frame).then(function (v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); return v; }); }
  frames.forEach(function (f) {
    var b = f.querySelector('.ch-play'); if (b) b.addEventListener('click', function () { play(f); });
  });
  var all = document.getElementById('play-all');
  if (all) all.addEventListener('click', function () { frames.forEach(play); });
  /* YouTube clips: a link until clicked, then the normal embed */
  [].forEach.call(document.querySelectorAll('a.yt[data-yt]'), function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube.com/embed/' + a.dataset.yt + '?autoplay=1'; f.allow = 'autoplay; encrypted-media; fullscreen'; f.allowFullscreen = true;
      f.title = a.parentNode.querySelector('figcaption').textContent; a.replaceWith(f); f.parentNode.classList.add('yt-live');
    });
  });
})();
