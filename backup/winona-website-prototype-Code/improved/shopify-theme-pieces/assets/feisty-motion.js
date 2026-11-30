/* feisty-motion.js: the prototype's motion for the Feisty sections on Shopify (about 2 KB).
   Fade-ins, the logo drawing itself, parallax watermarks and the colour picker. Everything is
   switched off when the visitor asks for reduced motion. Cart, product form and drawer are Fabric's own. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* logo draw: measure each path so the stroke can draw on */
  document.querySelectorAll('.fy .fy-mark-draw path').forEach(function (p) {
    try { p.style.setProperty('--fy-len', Math.ceil(p.getTotalLength())); } catch (e) { /* not rendered */ }
  });

  /* reveal on scroll */
  var targets = document.querySelectorAll('.fy [data-reveal], .fy .fy-reach-line, .fy .fy-mark-draw');
  if (reduce || !('IntersectionObserver' in window)) {
    targets.forEach(function (el) { el.classList.add('fy-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('fy-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
    targets.forEach(function (el) { io.observe(el); });
  }

  /* parallax watermarks */
  var par = reduce ? [] : Array.prototype.slice.call(document.querySelectorAll('.fy [data-parallax]'));
  if (par.length) {
    var ticking = false;
    var move = function () {
      var y = window.scrollY || window.pageYOffset;
      par.forEach(function (el) { el.style.translate = '0 ' + (y * (parseFloat(el.getAttribute('data-parallax')) || 0.12)).toFixed(1) + 'px'; });
      ticking = false;
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(move); } }, { passive: true });
    move();
  }

  /* colour picker (feisty-colour-picker section): swatches swap the photo */
  document.querySelectorAll('.fy [data-fy-colours]').forEach(function (group) {
    var section = group.closest('.fy');
    var img = section.querySelector('[data-fy-gallery] img');
    var label = section.querySelector('[data-fy-colour-name]');
    group.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || !group.contains(b)) return;
      group.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      if (label) label.textContent = b.getAttribute('data-name');
      if (!img || !b.getAttribute('data-src')) return;
      img.classList.add('fy-swap');
      setTimeout(function () {
        img.setAttribute('src', b.getAttribute('data-src'));
        if (b.getAttribute('data-srcset')) img.setAttribute('srcset', b.getAttribute('data-srcset'));
        img.setAttribute('alt', b.getAttribute('data-alt') || '');
        img.classList.remove('fy-swap');
      }, reduce ? 0 : 220);
    });
  });
})();
