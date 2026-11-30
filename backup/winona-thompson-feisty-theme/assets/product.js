/* Feisty product page and colour showcase.
   <product-form>: picks the real Shopify variant from the swatches and option pills,
   updates price, image, stock and URL, then adds to the cart through cart.js.
   <image-switcher>: swaps a single image from a row of swatches (the keychain section). */
(function () {
  'use strict';

  var WT = (window.WT = window.WT || {});
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var strings = (window.WT_CART && window.WT_CART.strings) || {};

  function swapImage(img, src, alt) {
    if (!img || !src || img.getAttribute('src') === src) return;
    img.classList.add('swap');
    setTimeout(function () {
      img.removeAttribute('srcset');
      img.setAttribute('src', src);
      if (alt) img.setAttribute('alt', alt);
      img.classList.remove('swap');
    }, reduce ? 0 : 220);
  }

  /* ---------- <image-switcher> ---------- */
  class ImageSwitcher extends HTMLElement {
    connectedCallback() {
      var self = this;
      this.addEventListener('choice', function (e) {
        var b = e.detail;
        var img = self.querySelector('.gallery-main img');
        var label = self.querySelector('[data-switch-label]');
        if (label) label.textContent = b.getAttribute('data-name') || '';
        swapImage(img, b.getAttribute('data-src'), b.getAttribute('data-alt'));
      });
    }
  }
  if (!customElements.get('image-switcher')) customElements.define('image-switcher', ImageSwitcher);

  /* ---------- <product-form> ---------- */
  class ProductForm extends HTMLElement {
    connectedCallback() {
      var json = this.querySelector('script[type="application/json"][data-product]');
      if (!json) return;
      this.product = JSON.parse(json.textContent);
      this.media = {};
      var self = this;
      this.querySelectorAll('[data-media-id]').forEach(function (b) {
        self.media[b.getAttribute('data-media-id')] = b.getAttribute('data-src');
      });
      this.mainImg = this.querySelector('.gallery-main img');
      this.idInput = this.querySelector('input[name="id"]');
      this.qty = this.querySelector('[data-qty-value]');
      this.button = this.querySelector('[data-add-button]');
      this.selected = this.currentVariant() ? this.currentVariant().options.slice() : [];

      this.addEventListener('choice', function (e) {
        var b = e.detail;
        var group = b.closest('[data-option-index]');
        if (group) {
          var i = Number(group.getAttribute('data-option-index'));
          self.selected[i] = b.getAttribute('data-value');
          var label = self.querySelector('[data-option-label="' + i + '"]');
          if (label) label.textContent = b.getAttribute('data-value');
          self.update();
          return;
        }
        if (b.closest('[data-thumbs]')) swapImage(self.mainImg, b.getAttribute('data-src'), b.getAttribute('data-alt'));
      });

      this.addEventListener('click', function (e) {
        var step = e.target.closest('[data-qty-step]');
        if (step && self.qty) {
          var v = Math.max(1, Math.min(20, (parseInt(self.qty.value || self.qty.textContent, 10) || 1) + Number(step.getAttribute('data-qty-step'))));
          self.qty.value = v;
          self.qty.textContent = v;
        }
      });

      var form = this.querySelector('form');
      if (form) form.addEventListener('submit', function (e) {
        if (!window.fetch || !WT.cart) return; /* falls back to a normal form post */
        e.preventDefault();
        self.add();
      });
      this.markAvailability();
    }

    currentVariant() {
      var id = this.idInput ? Number(this.idInput.value) : null;
      return this.product.variants.filter(function (v) { return v.id === id; })[0] || this.product.variants[0];
    }

    findVariant(sel) {
      return this.product.variants.filter(function (v) {
        return v.options.every(function (o, i) { return o === sel[i]; });
      })[0];
    }

    markAvailability() {
      var self = this;
      this.querySelectorAll('[data-option-index]').forEach(function (group) {
        var i = Number(group.getAttribute('data-option-index'));
        group.querySelectorAll('button[data-value]').forEach(function (b) {
          var test = self.selected.slice();
          test[i] = b.getAttribute('data-value');
          var v = self.findVariant(test);
          b.classList.toggle('unavailable', !v || !v.available);
        });
      });
    }

    update() {
      var v = this.findVariant(this.selected);
      var priceEl = this.querySelector('[data-price]');
      var compareEl = this.querySelector('[data-compare]');
      if (!v) {
        this.button.disabled = true;
        this.button.textContent = strings.unavailable;
        return;
      }
      this.idInput.value = v.id;
      if (priceEl) priceEl.textContent = WT.formatMoney(v.price);
      if (compareEl) {
        var on = v.compare_at_price && v.compare_at_price > v.price;
        compareEl.hidden = !on;
        if (on) compareEl.textContent = WT.formatMoney(v.compare_at_price);
      }
      this.button.disabled = !v.available;
      this.button.querySelector('[data-add-label]').textContent = v.available ? strings.add : strings.soldOut;
      if (v.featured_media && this.media[v.featured_media.id]) {
        swapImage(this.mainImg, this.media[v.featured_media.id], v.featured_media.alt || this.product.title);
        var thumbs = this.querySelector('[data-thumbs]');
        if (thumbs) thumbs.querySelectorAll('button').forEach(function (t) {
          t.setAttribute('aria-pressed', t.getAttribute('data-media-id') === String(v.featured_media.id) ? 'true' : 'false');
        });
      }
      if (window.history && history.replaceState) {
        var url = new URL(window.location.href);
        url.searchParams.set('variant', v.id);
        history.replaceState({}, '', url.toString());
      }
      this.markAvailability();
    }

    add() {
      var self = this;
      var qty = this.qty ? parseInt(this.qty.value || this.qty.textContent, 10) || 1 : 1;
      this.button.classList.add('is-loading');
      WT.cart.add([{ id: Number(this.idInput.value), quantity: qty }])
        .catch(function (err) { WT.toast((err && (err.description || err.message)) || strings.error); })
        .then(function () { self.button.classList.remove('is-loading'); });
    }
  }
  if (!customElements.get('product-form')) customElements.define('product-form', ProductForm);
})();
