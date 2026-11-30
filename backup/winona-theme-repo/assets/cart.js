/* Feisty cart: Shopify's Ajax Cart API, the cart drawer and the 18+ declaration.
   The declaration is a required, unticked checkbox. When it is ticked, the order carries the
   cart attribute "Age 18+ declaration: Confirmed", so every order shows the buyer's statement. */
(function () {
  'use strict';

  var WT = (window.WT = window.WT || {});
  var cfg = window.WT_CART || {};
  var root = (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/';

  /* ---------- money ---------- */
  function addCommas(n, thousands, decimal, decimals) {
    var parts = (n / 100).toFixed(decimals).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
    return parts.join(decimal);
  }
  WT.formatMoney = function (cents) {
    var format = cfg.moneyFormat || 'R{{amount}}';
    cents = Number(cents) || 0;
    var match = format.match(/\{\{\s*(\w+)\s*\}\}/);
    var key = match ? match[1] : 'amount';
    var value;
    switch (key) {
      case 'amount_no_decimals': value = addCommas(cents, ',', '.', 0); break;
      case 'amount_with_comma_separator': value = addCommas(cents, '.', ',', 2); break;
      case 'amount_no_decimals_with_comma_separator': value = addCommas(cents, '.', ',', 0); break;
      case 'amount_with_space_separator': value = addCommas(cents, ' ', ',', 2); break;
      default: value = addCommas(cents, ',', '.', 2);
    }
    /* match Liquid's money_without_trailing_zeros, the way the prototype showed prices */
    value = value.replace(/[.,]00$/, '');
    return format.replace(/\{\{\s*\w+\s*\}\}/, value).replace(/<[^>]*>/g, '');
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function cleanTitle(t) { return String(t || '').replace(/\s*\(\s*\d+\+?\s*items?\s*\)\s*$/i, ''); }
  function sized(url, w) {
    if (!url) return '';
    return url + (url.indexOf('?') > -1 ? '&' : '?') + 'width=' + w;
  }

  /* ---------- API ---------- */
  function request(path, body) {
    return fetch(root + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'same-origin'
    }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) throw j;
        return j;
      });
    });
  }
  function publish(cart) {
    document.dispatchEvent(new CustomEvent('wt:cart', { detail: cart }));
    return cart;
  }
  WT.cart = {
    get: function () { return request('cart.js').then(publish); },
    add: function (items) {
      return request('cart/add.js', { items: items }).then(function () {
        return WT.cart.get().then(function (c) { WT.openCart(); return c; });
      });
    },
    change: function (key, qty) { return request('cart/change.js', { id: key, quantity: qty }).then(publish); }
  };

  /* ---------- header count ---------- */
  document.addEventListener('wt:cart', function (e) {
    var count = e.detail.item_count || 0;
    document.querySelectorAll('.cart-count').forEach(function (c) {
      c.textContent = count;
      c.classList.toggle('show', count > 0);
    });
  });

  /* ---------- open and close ---------- */
  var lastFocus = null;
  WT.openCart = function () {
    var d = document.querySelector('cart-drawer');
    if (!d) { window.location.href = cfg.cartUrl || root + 'cart'; return; }
    d.open();
  };
  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-open-cart]');
    if (o && document.querySelector('cart-drawer')) { e.preventDefault(); WT.openCart(); }
  });

  /* ---------- quick add from a kit card (single-variant products only) ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-quick-add]');
    if (!b) return;
    e.preventDefault();
    b.classList.add('is-loading');
    WT.cart.add([{ id: Number(b.getAttribute('data-quick-add')), quantity: 1 }])
      .catch(function (err) { WT.toast && WT.toast((err && (err.description || err.message)) || cfg.strings.error); })
      .then(function () { b.classList.remove('is-loading'); });
  });

  /* ---------- the age declaration, shared by the drawer and the cart page ---------- */
  document.addEventListener('submit', function (e) {
    var form = e.target.closest('form[data-age-form]');
    if (!form) return;
    var box = form.querySelector('input[data-age-box]');
    if (box && !box.checked) {
      e.preventDefault();
      var wrap = box.closest('.age-check');
      if (wrap) {
        wrap.classList.remove('shake');
        void wrap.offsetWidth;
        wrap.classList.add('shake');
      }
      box.focus();
      WT.toast && WT.toast(cfg.strings.ageRequired);
    }
  }, true);

  /* ---------- <cart-drawer> ---------- */
  class CartDrawer extends HTMLElement {
    connectedCallback() {
      this.lines = this.querySelector('[data-lines]');
      this.total = this.querySelector('[data-total]');
      this.panel = this.querySelector('.drawer');
      this.checkoutBlock = this.querySelector('[data-checkout]');
      var self = this;
      this.addEventListener('click', function (e) {
        if (e.target.closest('[data-close-cart]')) { self.close(); return; }
        var step = e.target.closest('[data-step]');
        if (step) {
          var line = step.closest('[data-key]');
          var qty = Math.max(0, Number(line.getAttribute('data-qty')) + Number(step.getAttribute('data-step')));
          self.busy(true);
          WT.cart.change(line.getAttribute('data-key'), qty).finally(function () { self.busy(false); });
          return;
        }
        var rm = e.target.closest('[data-remove]');
        if (rm) {
          self.busy(true);
          WT.cart.change(rm.closest('[data-key]').getAttribute('data-key'), 0).finally(function () { self.busy(false); });
        }
      });
      this._onCart = function (e) { self.render(e.detail); };
      this._onEsc = function () { self.close(); };
      document.addEventListener('wt:cart', this._onCart);
      document.addEventListener('wt:escape', this._onEsc);
    }
    disconnectedCallback() {
      document.removeEventListener('wt:cart', this._onCart);
      document.removeEventListener('wt:escape', this._onEsc);
    }
    busy(on) { this.classList.toggle('is-busy', !!on); this.setAttribute('aria-busy', on ? 'true' : 'false'); }
    open() {
      lastFocus = document.activeElement;
      document.body.classList.add('cart-open');
      this.panel.setAttribute('aria-hidden', 'false');
      this.panel.removeAttribute('inert');
      var c = this.querySelector('.drawer [data-close-cart]');
      if (c) setTimeout(function () { c.focus(); }, 60);
    }
    close() {
      if (!document.body.classList.contains('cart-open')) return;
      document.body.classList.remove('cart-open');
      this.panel.setAttribute('aria-hidden', 'true');
      this.panel.setAttribute('inert', '');
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    render(cart) {
      if (!this.lines) return;
      var s = cfg.strings || {};
      if (!cart.items.length) {
        this.lines.innerHTML = '<p class="empty">' + esc(s.empty) + '</p>';
      } else {
        this.lines.innerHTML = cart.items.map(function (l) {
          var opts = (l.options_with_values || []).filter(function (o) { return o.value !== 'Default Title'; })
            .map(function (o) { return esc(o.value); }).join(' · ');
          return '<div class="line" data-key="' + esc(l.key) + '" data-qty="' + l.quantity + '">' +
            (l.image ? '<img src="' + esc(sized(l.image, 160)) + '" alt="" width="64" height="64" loading="lazy">' : '<span></span>') +
            '<div><a href="' + esc(l.url) + '" style="text-decoration:none"><strong>' + esc(cleanTitle(l.product_title)) + '</strong></a>' +
            (opts ? '<small>' + opts + '</small>' : '') +
            '<span class="line-qty"><button type="button" data-step="-1" aria-label="' + esc(s.less) + '">&minus;</button><span>' + l.quantity + '</span><button type="button" data-step="1" aria-label="' + esc(s.more) + '">+</button></span></div>' +
            '<div style="text-align:right"><b>' + esc(WT.formatMoney(l.final_line_price)) + '</b><br><button type="button" class="line-remove" data-remove>' + esc(s.remove) + '</button></div>' +
            '</div>';
        }).join('');
      }
      if (this.total) this.total.textContent = WT.formatMoney(cart.total_price);
      if (this.checkoutBlock) this.checkoutBlock.hidden = !cart.items.length;
    }
  }
  if (!customElements.get('cart-drawer')) customElements.define('cart-drawer', CartDrawer);

  /* first paint: sync the count and drawer with the real cart */
  if (document.querySelector('cart-drawer, .cart-count')) WT.cart.get().catch(function () {});
})();
