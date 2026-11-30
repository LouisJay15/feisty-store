/* Winona Thompson + Feisty: core behaviour.
   Motion (fade-ins, the thread drawing down each section, the logo drawing itself, reach lines),
   header shrink, parallax, mobile menu and the theme editor hooks.
   Everything is switched off for visitors who prefer reduced motion. */
(function () {
  'use strict';

  var html = document.documentElement;
  var body = document.body;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var designMode = !!(window.Shopify && window.Shopify.designMode);
  var WT = (window.WT = window.WT || {});

  /* ---------- reveals ---------- */
  var REVEAL = '[data-reveal], .railed, .reach-line, .mark-draw, [data-inview]';
  var io = null;
  if (!reduce && !designMode && 'IntersectionObserver' in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
  }

  function measureMarks(root) {
    root.querySelectorAll('.mark-draw path').forEach(function (p) {
      if (p.style.getPropertyValue('--len')) return;
      try { p.style.setProperty('--len', Math.ceil(p.getTotalLength())); } catch (e) { /* not rendered yet */ }
    });
  }

  function initReveals(root) {
    root = root || document;
    measureMarks(root);
    var targets = root.querySelectorAll(REVEAL);
    targets.forEach(function (el) {
      if (!io) { el.classList.add('in'); return; }
      /* anything already on screen when the page loads shows straight away, but still animates */
      io.observe(el);
    });
  }
  WT.initReveals = initReveals;

  /* ---------- header, action bar, parallax ---------- */
  var header, bar, par = [], ticking = false;
  function collectScrollers() {
    header = document.querySelector('.site-header');
    bar = document.querySelector('.action-bar');
    par = reduce ? [] : Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  }
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle('scrolled', y > 12);
    if (bar) bar.classList.toggle('show', y > 260);
    for (var i = 0; i < par.length; i++) {
      var f = parseFloat(par[i].getAttribute('data-parallax')) || 0.12;
      par[i].style.translate = '0 ' + (y * f).toFixed(1) + 'px';
    }
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });

  /* ---------- mobile menu ---------- */
  function setMenu(open) {
    body.classList.toggle('nav-open', !!open);
    var t = document.querySelector('.menu-toggle');
    if (t) {
      t.setAttribute('aria-expanded', open ? 'true' : 'false');
      t.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
  }
  WT.setMenu = setMenu;
  document.addEventListener('click', function (e) {
    var t = e.target.closest('.menu-toggle');
    if (t) { setMenu(!body.classList.contains('nav-open')); return; }
    if (e.target.closest('.main-nav a')) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      setMenu(false);
      document.dispatchEvent(new CustomEvent('wt:escape'));
    }
  });

  /* ---------- toast ---------- */
  var toastEl;
  WT.toast = function (msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(function () { toastEl.classList.remove('show'); }, 2800);
  };

  /* ---------- pressed-button groups (choices, options, swatches) ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-choice] > button, [data-choice] button');
    if (!b) return;
    var group = b.closest('[data-choice]');
    if (!group || b.disabled) return;
    group.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    group.dispatchEvent(new CustomEvent('choice', { detail: b, bubbles: true }));
  });

  /* ---------- theme editor: re-run motion when a section is added or changed ---------- */
  if (designMode) {
    document.addEventListener('shopify:section:load', function (e) {
      initReveals(e.target);
      collectScrollers();
      onScroll();
    });
    document.addEventListener('shopify:block:select', function (e) {
      var el = e.target;
      if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
  }

  /* ---------- start ---------- */
  initReveals(document);
  collectScrollers();
  onScroll();
  window.WT_READY = true;
})();
