// The only script on the site. Everything still works if it doesn't load.

// 1) Video cover images load only when the video is near the screen.
(function () {
  var vids = document.querySelectorAll('video[data-poster]');
  function show(v) { v.poster = v.dataset.poster; }
  if (!('IntersectionObserver' in window)) { vids.forEach(show); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
  }, { rootMargin: '800px 0px' });
  vids.forEach(function (v) { io.observe(v); });
})();

// 2) The fixed contact bar on phones hides while another main contact button is on screen.
(function () {
  var bar = document.querySelector('.contact-bar');
  var targets = document.querySelectorAll('[data-hides-bar]');
  if (!bar) return;
  if (!('IntersectionObserver' in window) || targets.length === 0) { bar.classList.add('is-shown'); return; }
  var visible = new Set();
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target); });
    bar.classList.toggle('is-shown', visible.size === 0);
  });
  targets.forEach(function (t) { io.observe(t); });
})();

// 3) The video only plays when tapped. Browser controls appear once it is playing.
(function () {
  var video = document.getElementById('main-video');
  var button = document.querySelector('.film-play');
  if (!video || !button) return;
  var label = document.querySelector('.film-label');
  button.addEventListener('click', function () { video.controls = true; video.play(); });
  video.addEventListener('play', function () { video.controls = true; button.hidden = true; if (label) label.hidden = true; });
})();

// 3D product viewer: nothing loads until the visitor taps "View in 3D" (docs/07-3d-viewer.md).
(function () {
  var buttons = document.querySelectorAll('.viewer3d-start');
  if (!buttons.length) return;
  var canvas = document.createElement('canvas');
  var has3d = !!(window.WebGL2RenderingContext && canvas.getContext('webgl2'));
  buttons.forEach(function (button) {
    var figure = button.closest('.viewer3d'), help = figure.querySelector('.viewer3d-help');
    if (!has3d) { button.hidden = true; return; }
    button.addEventListener('click', function () {
      button.hidden = true;
      if (help) help.textContent = 'Loading the 3D viewer…';
      // Full addresses: browsers only load scripts this way from a complete address, never a bare name.
      var src = new URL(button.getAttribute('data-src'), document.baseURI).href;
      var model = new URL(button.getAttribute('data-model'), document.baseURI).href;
      import(src)
        .then(function (m) { return m.mount(figure, model); })
        .catch(function () { if (help) help.textContent = 'The 3D view isn’t available here, so here is a photo instead.'; });
    });
  });
})();
