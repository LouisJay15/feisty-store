/* Winona Thompson + Feisty: React Bits effects, rebuilt as small vanilla modules.
   Each one is switched on in Theme settings > Effects (html[data-fx] lists the active ones),
   skipped for reduced motion, and pointer effects only run on devices with a fine pointer.

   Advice (quiet):  blur   Blur Text: headings sharpen word by word
                    count  Count Up: "20+ years" counts up once
                    spot   Spotlight Card: a soft light follows the cursor on cards
                    words  Scroll Reveal: big quotes light up word by word as you scroll
   Feisty (loud):   velocity  Scroll Velocity: the marquee speeds up and turns with your scroll
                    spark     Click Spark: pink sparks on buttons and swatches
                    magnet    Magnet: pink buttons lean towards the cursor
                    tilt      Tilted Card: kit cards tilt in 3D under the cursor
                    shine     Shiny badge: "On sale" badges shimmer (CSS only) */
(function () {
  'use strict';

  var html = document.documentElement;
  var fx = (html.getAttribute('data-fx') || '').split(/\s+/);
  var on = function (name) { return fx.indexOf(name) > -1; };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var designMode = !!(window.Shopify && window.Shopify.designMode);
  if (reduce) return;

  /* ---------- helpers ---------- */
  function splitWords(el, cls) {
    if (el.hasAttribute('data-fx-split')) return el.querySelectorAll('.' + cls);
    el.setAttribute('data-fx-split', '');
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            var s = document.createElement('span');
            s.className = cls;
            s.style.setProperty('--i', i++);
            s.textContent = p;
            frag.appendChild(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'svg') {
          walk(n);
        }
      });
    })(el);
    return el.querySelectorAll('.' + cls);
  }
  function whenVisible(el, cb) {
    if (!('IntersectionObserver' in window) || designMode) { cb(); return; }
    var io = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { io.disconnect(); cb(); }
    }, { rootMargin: '0px 0px -10% 0px' });
    io.observe(el);
  }

  /* ---------- Blur Text ---------- */
  function blurText(root) {
    if (!on('blur')) return;
    root.querySelectorAll('.hero .h1, .page-hero .h1, .feisty-hero .h1').forEach(function (h) {
      splitWords(h, 'fx-word');
      h.classList.add('fx-blur');
      whenVisible(h, function () { requestAnimationFrame(function () { h.classList.add('fx-go'); }); });
    });
  }

  /* ---------- Count Up ---------- */
  function countUp(root) {
    if (!on('count')) return;
    var candidates = root.querySelectorAll('.trust span, .card .h3, .checks li span');
    candidates.forEach(function (el) {
      if (el.hasAttribute('data-fx-count') || el.children.length > 1) return;
      var m = el.textContent.match(/^(\s*)(\d{1,3})(\+?\s.*)$/);
      if (!m) return;
      el.setAttribute('data-fx-count', '');
      var target = parseInt(m[2], 10);
      var num = document.createElement('span');
      num.className = 'fx-count';
      num.setAttribute('aria-hidden', 'true');
      num.textContent = '0';
      var real = document.createElement('span');
      real.className = 'visually-hidden';
      real.textContent = String(target);
      /* keep any leading element (the dots) and rebuild the text */
      var textNode = Array.prototype.slice.call(el.childNodes).filter(function (n) { return n.nodeType === 3 && /\d/.test(n.textContent); })[0];
      if (!textNode) return;
      /* one inline wrapper, so flex gaps in the parent never split "20" from "+ years" */
      var wrap = document.createElement('span');
      wrap.className = 'fx-count-wrap';
      wrap.setAttribute('data-fx-count', '');
      wrap.appendChild(real);
      wrap.appendChild(num);
      wrap.appendChild(document.createTextNode(textNode.textContent.replace(/^\s*\d{1,3}/, '')));
      el.replaceChild(wrap, textNode);
      whenVisible(el, function () {
        var start = null, dur = 1400;
        function step(t) {
          if (!start) start = t;
          var p = Math.min(1, (t - start) / dur);
          num.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    });
  }

  /* ---------- Spotlight Card ---------- */
  function spotlight(root) {
    if (!on('spot') || !fine) return;
    root.querySelectorAll('.advice .card').forEach(function (c) {
      if (c.hasAttribute('data-fx-spot')) return;
      c.setAttribute('data-fx-spot', '');
      c.classList.add('fx-spot');
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        c.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* ---------- Scroll Reveal (words) ---------- */
  var wordBlocks = [];
  function scrollWords(root) {
    if (!on('words')) return;
    root.querySelectorAll('[data-fx-words]').forEach(function (el) {
      if (el.hasAttribute('data-fx-split')) return;
      var words = splitWords(el, 'fx-sw');
      el.classList.add('fx-words');
      wordBlocks.push({ el: el, words: words });
    });
    updateWords();
  }
  function updateWords() {
    var vh = window.innerHeight;
    wordBlocks.forEach(function (b) {
      var r = b.el.getBoundingClientRect();
      /* 0 when the block's top reaches 85% of the screen, 1 when its bottom reaches 45% */
      var p = (vh * 0.85 - r.top) / (r.height + vh * 0.4);
      p = Math.max(0, Math.min(1, p));
      var lit = Math.round(p * b.words.length);
      for (var i = 0; i < b.words.length; i++) b.words[i].classList.toggle('lit', i < lit);
    });
  }

  /* ---------- Scroll Velocity (marquee) ---------- */
  var tracks = [];
  function velocity(root) {
    if (!on('velocity')) return;
    root.querySelectorAll('.marquee-track').forEach(function (t) {
      if (t.hasAttribute('data-fx-vel')) return;
      t.setAttribute('data-fx-vel', '');
      t.classList.add('fx-vel');
      tracks.push({ el: t, x: 0, hover: false });
      t.parentNode.addEventListener('mouseenter', function () { tracks.forEach(function (k) { if (k.el === t) k.hover = true; }); });
      t.parentNode.addEventListener('mouseleave', function () { tracks.forEach(function (k) { if (k.el === t) k.hover = false; }); });
    });
    if (tracks.length && !velocity.running) { velocity.running = true; requestAnimationFrame(tick); }
  }
  var lastY = window.scrollY, boost = 0, dir = 1, lastT = 0;
  function tick(t) {
    var dt = lastT ? Math.min(64, t - lastT) : 16;
    lastT = t;
    var y = window.scrollY;
    var dy = y - lastY;
    lastY = y;
    if (dy !== 0) dir = dy > 0 ? 1 : -1;
    boost += (Math.min(40, Math.abs(dy)) - boost) * 0.1;
    tracks.forEach(function (k) {
      if (k.hover) return;
      var half = k.el.scrollWidth / 2;
      k.x -= dir * (0.045 + boost * 0.012) * dt;
      if (k.x <= -half) k.x += half;
      if (k.x > 0) k.x -= half;
      k.el.style.transform = 'translate3d(' + k.x.toFixed(1) + 'px,0,0)';
    });
    requestAnimationFrame(tick);
  }

  /* ---------- Click Spark ---------- */
  function sparks() {
    if (!on('spark')) return;
    document.addEventListener('click', function (e) {
      var b = e.target.closest('.feisty .btn-primary, .feisty .swatch, .feisty [data-add-button]');
      if (!b) return;
      var x = e.clientX, y = e.clientY;
      if (!x && !y) { var r = b.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
      var wrap = document.createElement('span');
      wrap.className = 'fx-sparks';
      wrap.style.left = x + 'px';
      wrap.style.top = y + 'px';
      for (var i = 0; i < 8; i++) {
        var s = document.createElement('i');
        s.style.setProperty('--a', (i * 45) + 'deg');
        wrap.appendChild(s);
      }
      document.body.appendChild(wrap);
      setTimeout(function () { wrap.remove(); }, 600);
    });
  }

  /* ---------- Magnet ---------- */
  function magnet(root) {
    if (!on('magnet') || !fine) return;
    root.querySelectorAll('.feisty .btn-primary').forEach(function (b) {
      if (b.hasAttribute('data-fx-mag') || b.closest('.drawer, .action-bar')) return;
      b.setAttribute('data-fx-mag', '');
      b.classList.add('fx-mag');
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        var dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        b.style.setProperty('--mag-x', (dx * 10).toFixed(1) + 'px');
        b.style.setProperty('--mag-y', (dy * 8).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', function () {
        b.style.setProperty('--mag-x', '0px');
        b.style.setProperty('--mag-y', '0px');
      });
    });
  }

  /* ---------- Tilted Card ---------- */
  function tilt(root) {
    if (!on('tilt') || !fine) return;
    root.querySelectorAll('.kit-card').forEach(function (c) {
      if (c.hasAttribute('data-fx-tilt')) return;
      c.setAttribute('data-fx-tilt', '');
      c.classList.add('fx-tilt');
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        c.style.setProperty('--ry', (px * 9).toFixed(2) + 'deg');
        c.style.setProperty('--rx', (-py * 7).toFixed(2) + 'deg');
      });
      c.addEventListener('pointerleave', function () {
        c.style.setProperty('--ry', '0deg');
        c.style.setProperty('--rx', '0deg');
      });
    });
  }

  /* ---------- start, and restart for sections the theme editor reloads ---------- */
  function init(root) {
    blurText(root); countUp(root); spotlight(root); scrollWords(root); velocity(root); magnet(root); tilt(root);
  }
  init(document);
  sparks();
  if (wordBlocks.length) {
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(function () { updateWords(); ticking = false; }); }
    }, { passive: true });
  }
  document.addEventListener('shopify:section:load', function (e) { init(e.target); });
})();
