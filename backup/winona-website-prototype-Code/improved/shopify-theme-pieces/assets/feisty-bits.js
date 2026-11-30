/* feisty-bits.js (Shopify copy: .fy-marquee-track, --fy-pink) — two small effects adapted from reactbits.dev (MIT), rewritten in plain JS
   so they need no React, no build step and no extra libraries (about 2 KB unminified).
   1. Click Spark (reactbits.dev/animations/click-spark): pink sparks when "Add to cart" is pressed.
   2. Scroll Velocity (reactbits.dev/text-animations/scroll-velocity): the existing marquee speeds up
      while the visitor scrolls, then eases back. It only changes the speed of the CSS animation the
      site already has; it does not replace it.
   Both switch themselves off when the visitor has asked for reduced motion. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  /* 1. Click Spark */
  var canvas, ctx, sparks = [], running = false;
  var fy = document.querySelector('.fy');
  var COLOUR = (fy && getComputedStyle(fy).getPropertyValue('--fy-pink').trim()) || '#FF5FA8';
  function ensureCanvas() {
    if (canvas) return;
    canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999';
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
  }
  function size() {
    var r = window.devicePixelRatio || 1;
    canvas.width = innerWidth * r; canvas.height = innerHeight * r;
    ctx.setTransform(r, 0, 0, r, 0, 0);
  }
  function tick(t) {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    sparks = sparks.filter(function (s) {
      var p = (t - s.t0) / 420; if (p >= 1) return false;
      var e = p * (2 - p), d = e * 26, len = 10 * (1 - e);
      ctx.strokeStyle = COLOUR; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s.x + d * Math.cos(s.a), s.y + d * Math.sin(s.a));
      ctx.lineTo(s.x + (d + len) * Math.cos(s.a), s.y + (d + len) * Math.sin(s.a));
      ctx.stroke();
      return true;
    });
    if (sparks.length) requestAnimationFrame(tick); else running = false;
  }
  document.addEventListener('click', function (ev) {
    var btn = ev.target.closest && ev.target.closest('[data-add], button[name="add"], .js-add-to-cart');
    if (!btn) return;
    ensureCanvas(); size();
    var r = btn.getBoundingClientRect();
    var x = ev.clientX || (r.left + r.width / 2), y = ev.clientY || (r.top + r.height / 2);
    var now = performance.now();
    for (var i = 0; i < 8; i++) sparks.push({ x: x, y: y, a: (Math.PI * 2 * i) / 8, t0: now });
    if (!running) { running = true; requestAnimationFrame(tick); }
  }, { passive: true });

  /* 2. Scroll Velocity on the existing marquee */
  var tracks = document.querySelectorAll('.fy-marquee-track');
  if (!tracks.length || !document.getAnimations) return;
  var lastY = scrollY, lastT = performance.now(), rate = 1, ticking = false;
  function anims() {
    var out = [];
    tracks.forEach(function (el) { out = out.concat(el.getAnimations()); });
    return out;
  }
  function settle() {
    rate += (1 - rate) * 0.08;
    anims().forEach(function (a) { a.playbackRate = rate; });
    if (Math.abs(rate - 1) > 0.01) requestAnimationFrame(settle); else ticking = false;
  }
  addEventListener('scroll', function () {
    var now = performance.now(), dy = Math.abs(scrollY - lastY), dt = Math.max(16, now - lastT);
    lastY = scrollY; lastT = now;
    rate = Math.min(4, Math.max(rate, 1 + (dy / dt) * 1.5));
    if (!ticking) { ticking = true; requestAnimationFrame(settle); }
  }, { passive: true });
})();
