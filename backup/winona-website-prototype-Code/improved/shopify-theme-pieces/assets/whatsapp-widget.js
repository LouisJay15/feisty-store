/* whatsapp-widget.js (about 0.6 KB): the <details> widget works without JavaScript; this adds Esc to close
   (focus back on the button), closing on an outside click, and lifting it above Shopify's cookie banner. */
(function () {
  var wa = document.getElementById('wa-fab');
  if (!wa) return;
  var sum = wa.querySelector('summary');
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && wa.open) { wa.open = false; if (sum) sum.focus(); } });
  document.addEventListener('click', function (e) { if (wa.open && !wa.contains(e.target)) wa.open = false; });
  /* Shopify's cookie banner (Customer privacy) sits at the bottom: keep the button above it */
  function lift() {
    var b = document.getElementById('shopify-pc__banner');
    var h = b && b.offsetParent !== null ? b.getBoundingClientRect().height + 12 : 0;
    if (h || !document.querySelector('[data-fy-sticky]:not([hidden])')) document.documentElement.style.setProperty('--wa-offset', h + 'px');
  }
  if ('MutationObserver' in window) new MutationObserver(lift).observe(document.body, { childList: true, subtree: false, attributes: true });
  window.addEventListener('resize', lift, { passive: true });
  lift();
})();
