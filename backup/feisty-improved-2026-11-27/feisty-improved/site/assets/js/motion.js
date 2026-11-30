
/* Winona Thompson + Feisty: prototype behaviour.
   Motion: fade-ins, the thread drawing down each section, the logo drawing itself,
   reach lines, header shrink, parallax. All switched off for reduced motion. */
(function () {
  var doc = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var body = document.body;

  /* --- logo draw: measure each path so the stroke can draw on --- */
  document.querySelectorAll('.mark-draw path').forEach(function (p) {
    try { p.style.setProperty('--len', Math.ceil(p.getTotalLength())); } catch (e) {}
  });

  /* --- reveal on scroll --- */
  var targets = document.querySelectorAll('[data-reveal], .railed, .reach-line, .mark-draw, [data-inview]');
  if (reduce || !('IntersectionObserver' in window)) {
    targets.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
    targets.forEach(function (el) { io.observe(el); });
  }

  /* --- header, action bar, parallax --- */
  var header = document.querySelector('.site-header');
  var bar = document.querySelector('.action-bar');
  var par = reduce ? [] : Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  var ticking = false;
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle('scrolled', y > 12);
    if (bar) bar.classList.toggle('show', y > 260);
    par.forEach(function (el) {
      var f = parseFloat(el.getAttribute('data-parallax')) || 0.12;
      el.style.translate = '0 ' + (y * f).toFixed(1) + 'px';
    });
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* --- mobile menu --- */
  var toggle = document.querySelector('.menu-toggle');
  function setMenu(open) {
    body.classList.toggle('nav-open', open);
    if (toggle) { toggle.setAttribute('aria-expanded', open ? 'true' : 'false'); toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); }
  }
  if (toggle) {
    toggle.addEventListener('click', function () { setMenu(!body.classList.contains('nav-open')); });
    document.querySelectorAll('.main-nav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { setMenu(false); if (body.classList.contains('cart-open')) setCart(false); }
  });

  /* --- floating WhatsApp widget (r4): <details> works without JS; this adds Esc and outside click --- */
  var wa = document.getElementById('wa-fab');
  if (wa) {
    var waSum = wa.querySelector('summary');
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && wa.open) { wa.open = false; if (waSum) waSum.focus(); }
    });
    document.addEventListener('click', function (e) { if (wa.open && !wa.contains(e.target)) wa.open = false; });
  }

  /* --- toast --- */
  var toastEl;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); body.appendChild(toastEl); }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  /* --- demo forms --- */
  document.querySelectorAll('form[data-demo]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var done = f.querySelector('.form-done') || document.getElementById(f.getAttribute('data-demo'));
      if (done) { done.classList.add('show'); }
      else { toast(f.getAttribute('data-msg') || 'Thanks, that worked. (Prototype only)'); }
    });
  });

  /* --- pressed-button groups (choices, options, swatches) --- */
  document.querySelectorAll('[data-choice]').forEach(function (group) {
    group.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || !group.contains(b)) return;
      group.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      group.dispatchEvent(new CustomEvent('choice', { detail: b }));
    });
  });

  /* --- booking widget --- */
  var days = document.getElementById('days');
  if (days) {
    var names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var d = new Date(); var added = 0; var html = '';
    while (added < 5) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() === 0 || d.getDay() === 6) continue;
      html += '<button type="button" aria-pressed="false" data-label="' + names[d.getDay()] + ' ' + d.getDate() + ' ' + months[d.getMonth()] + '"><small>' + names[d.getDay()] + '</small><b>' + d.getDate() + '</b><small>' + months[d.getMonth()] + '</small></button>';
      added++;
    }
    days.innerHTML = html;
    var summary = document.getElementById('booking-summary');
    var confirm = document.getElementById('booking-confirm');
    function pick(id) { var b = document.querySelector('#' + id + ' [aria-pressed="true"]'); return b ? (b.getAttribute('data-label') || b.textContent.replace(/\s+/g, ' ').trim()) : null; }
    function update() {
      var t = pick('topic'), dd = pick('days'), s = pick('slots');
      if (confirm) confirm.disabled = !(t && dd && s);
      if (summary) summary.textContent = (t && dd && s) ? (t + ', ' + dd + ' at ' + s) : 'Choose a topic, a day and a time.';
    }
    ['topic', 'days', 'slots'].forEach(function (id) { var g = document.getElementById(id); if (g) g.addEventListener('choice', update); });
    update();
    if (confirm) confirm.addEventListener('click', function () {
      var ok = document.getElementById('booking-done'); if (ok) ok.classList.add('show');
    });
  }

  /* --- product gallery, colours, quantity --- */
  var main = document.getElementById('gallery-main');
  /* self-contained pages store each photo once; '#img-name' points at it */
  function res(v) {
    if (v && v.indexOf('#img-') === 0) { var e = document.querySelector('img[data-asset="' + v.slice(5) + '"]'); return e ? e.getAttribute('src') : ''; }
    return v;
  }
  function showImage(src, alt) {
    src = res(src);
    if (!main || main.getAttribute('src') === src) return;
    main.classList.add('swap');
    setTimeout(function () { main.setAttribute('src', src); if (alt) main.setAttribute('alt', alt); main.classList.remove('swap'); }, reduce ? 0 : 220);
  }
  var thumbs = document.getElementById('thumbs');
  if (thumbs) thumbs.addEventListener('choice', function (e) { showImage(e.detail.getAttribute('data-src'), e.detail.getAttribute('data-alt')); });
  var colours = document.getElementById('colours');
  if (colours) colours.addEventListener('choice', function (e) {
    var b = e.detail; var label = document.getElementById('colour-name');
    if (label) label.textContent = b.getAttribute('data-name');
    showImage(b.getAttribute('data-src'), 'FEISTY keychain in ' + b.getAttribute('data-name'));
    if (thumbs) thumbs.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
  });
  var qtyOut = document.getElementById('qty');
  document.querySelectorAll('[data-qty]').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = Math.max(1, Math.min(9, (parseInt(qtyOut.value || qtyOut.textContent, 10) || 1) + parseInt(b.getAttribute('data-qty'), 10)));
      qtyOut.value = v; qtyOut.textContent = v;
    });
  });

  /* --- cart (Feisty only, kept for this browser tab) --- */
  var cart = [];
  try { cart = JSON.parse(sessionStorage.getItem('feisty-cart') || '[]'); } catch (e) { cart = []; }
  var lines = document.getElementById('cart-lines');
  var totalEl = document.getElementById('cart-total');
  var countEls = document.querySelectorAll('.cart-count');
  function money(n) { return 'R' + n.toLocaleString('en-ZA').replace(/\s/g, ','); }
  function save() { try { sessionStorage.setItem('feisty-cart', JSON.stringify(cart)); } catch (e) {} }
  function render() {
    var count = cart.reduce(function (a, l) { return a + l.qty; }, 0);
    countEls.forEach(function (c) { c.textContent = count; c.classList.toggle('show', count > 0); });
    if (!lines) return;
    if (!cart.length) { lines.innerHTML = '<p class="empty">Your cart is empty.</p>'; }
    else {
      lines.innerHTML = cart.map(function (l, i) {
        return '<div class="line"><img src="' + l.img + '" alt=""><div><strong>' + l.name + '</strong><small>' + (l.opt || '') + ' · Qty ' + l.qty + '</small></div><div><b>' + money(l.price * l.qty) + '</b><br><button type="button" class="link" data-remove="' + i + '" style="min-height:32px;border:0;background:none;padding:0;color:inherit;font-size:13px;cursor:pointer">Remove</button></div></div>';
      }).join('');
    }
    if (totalEl) totalEl.textContent = money(cart.reduce(function (a, l) { return a + l.price * l.qty; }, 0));
  }
  /* drawer: hidden from keyboard and screen readers while closed (inert),
     focus moves into it on open and returns to the opener on close */
  var lastFocus = null;
  function setCart(open) {
    var d = document.getElementById('cart');
    var wasOpen = body.classList.contains('cart-open');
    body.classList.toggle('cart-open', !!open);
    if (!d) return;
    d.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open) {
      if (wa) wa.open = false;
      d.removeAttribute('inert');
      if (!wasOpen) { lastFocus = document.activeElement; }
      var first = d.querySelector('[data-close-cart], button, a[href]');
      if (first) setTimeout(function () { first.focus(); }, 30);
    } else {
      d.setAttribute('inert', '');
      if (wasOpen && lastFocus && lastFocus.focus) { lastFocus.focus(); }
      lastFocus = null;
    }
  }
  /* keep Tab inside the open drawer */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab' || !body.classList.contains('cart-open')) return;
    var d = document.getElementById('cart'); if (!d) return;
    var f = Array.prototype.filter.call(d.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'), function (x) { return x.offsetParent !== null; });
    if (!f.length) return;
    var a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });
  document.querySelectorAll('[data-open-cart]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); setCart(true); }); });
  document.querySelectorAll('[data-close-cart]').forEach(function (b) { b.addEventListener('click', function () { setCart(false); }); });
  if (lines) lines.addEventListener('click', function (e) {
    var r = e.target.closest('[data-remove]'); if (!r) return;
    cart.splice(parseInt(r.getAttribute('data-remove'), 10), 1); save(); render();
  });
  document.querySelectorAll('[data-add]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.preventDefault();
      var qty = qtyOut && b.hasAttribute('data-use-qty') ? (parseInt(qtyOut.value || qtyOut.textContent, 10) || 1) : 1;
      var opt = [];
      var c = document.querySelector('#colours [aria-pressed="true"]'); if (c && b.hasAttribute('data-use-qty')) opt.push(c.getAttribute('data-name'));
      var o = document.querySelector('#gift [aria-pressed="true"]'); if (o && b.hasAttribute('data-use-qty')) opt.push(o.textContent.trim());
      var key = b.getAttribute('data-add') + '|' + opt.join('|');
      var found = cart.filter(function (l) { return l.key === key; })[0];
      if (found) found.qty += qty;
      else cart.push({ key: key, name: b.getAttribute('data-add'), price: parseFloat(b.getAttribute('data-price')), img: res(b.getAttribute('data-img')), opt: opt.join(', '), qty: qty });
      save(); render(); setCart(true);
    });
  });
  var checkout = document.getElementById('checkout');
  if (checkout) checkout.addEventListener('click', function () { toast('Checkout runs on Shopify in the live shop.'); });
  render();
})();

