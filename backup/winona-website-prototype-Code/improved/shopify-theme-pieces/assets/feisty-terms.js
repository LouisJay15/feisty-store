/* feisty-terms.js: the attorneys' mandatory, unticked checkout checkbox (snippets/feisty-terms-acceptance.liquid).
   While a checkbox is on the page and not ticked, every checkout button or link is stopped and the
   error shows. Ticking it saves "Terms accepted: Yes" and the time on the cart, so the acceptance is
   recorded on the order. The checkbox starts unticked on every page load, as the attorneys require.
   Limits: express buttons drawn by Shopify in an iframe (Shop Pay, Apple Pay, Google Pay) can't be
   stopped from here, so switch them off in the theme (see README). */
(function () {
  var root = (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/';
  var CHECKOUT = '[name="checkout"], a[href*="/checkout"], [data-fy-checkout]';

  function boxes() { return Array.prototype.slice.call(document.querySelectorAll('[data-fy-terms-box]')); }
  function present() { return boxes().length > 0; }
  function accepted() { return boxes().some(function (b) { return b.checked; }); }

  function showError(show) {
    document.querySelectorAll('[data-fy-terms-error]').forEach(function (p) { p.hidden = !show; });
    document.querySelectorAll('[data-fy-terms]').forEach(function (w) { w.classList.toggle('is-invalid', show); });
  }

  function save(on) {
    var body = { attributes: { 'Terms accepted': on ? 'Yes' : '', 'Terms accepted at': on ? new Date().toISOString() : '' } };
    fetch(root + 'cart/update.js', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) })
      .catch(function () { /* the form field still carries it when the cart form is submitted */ });
  }

  function block(e) {
    if (!present() || accepted()) return false;
    e.preventDefault();
    e.stopImmediatePropagation();
    showError(true);
    var box = boxes().filter(function (b) { return b.offsetParent !== null; })[0] || boxes()[0];
    if (box) { box.focus(); box.scrollIntoView({ block: 'center' }); }
    return true;
  }

  /* capture phase, so the theme's own checkout handlers never see the click */
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest(CHECKOUT)) block(e);
  }, true);
  document.addEventListener('submit', function (e) {
    var by = e.submitter;
    var toCheckout = (by && by.name === 'checkout') || /\/checkout/.test(e.target.getAttribute('action') || '');
    if (toCheckout) block(e);
  }, true);

  /* keep the drawer's and the cart page's boxes in step; un-tick on every new page load */
  document.addEventListener('change', function (e) {
    if (!e.target.matches || !e.target.matches('[data-fy-terms-box]')) return;
    var on = e.target.checked;
    boxes().forEach(function (b) { b.checked = on; });
    showError(false);
    save(on);
  });
  window.addEventListener('pageshow', function () { boxes().forEach(function (b) { b.checked = false; }); });
})();
