/* Analytics consent (brief, section 8: "a minimal consent banner on the advice site before GA4 loads").
   Loaded only when the build has a GA4 ID: <script src="assets/js/consent.js" data-ga4="G-…" defer>.
   Google Analytics is not loaded, and sets no cookies, until the visitor chooses "Accept".
   The choice is remembered in localStorage; "Cookie settings" in the footer reopens the banner. */
(function () {
  var script = document.currentScript;
  var id = script && script.getAttribute('data-ga4');
  if (!id) return;
  var KEY = 'wt-analytics-consent';
  var banner = null;

  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode: ask again next time */ } }

  function loadGa() {
    if (window.__wtGa) return;
    window.__wtGa = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', id);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.appendChild(s);
  }

  /* remove Google Analytics cookies after a "Decline" (they only exist if the visitor accepted before) */
  function clearGa() {
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (!/^_ga/.test(name)) return;
      var host = location.hostname.replace(/^www\./, '');
      ['', '; domain=' + host, '; domain=.' + host].forEach(function (d) {
        document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
      });
    });
  }

  function lift() {
    var h = banner && !banner.hidden ? banner.getBoundingClientRect().height + 12 : 0;
    document.documentElement.style.setProperty('--wa-offset', h + 'px');
  }

  function close(choice) {
    set(choice);
    if (choice === 'granted') loadGa(); else clearGa();
    banner.hidden = true;
    lift();
  }

  function show() {
    if (!banner) {
      banner = document.createElement('section');
      banner.className = 'consent';
      banner.setAttribute('aria-label', 'Cookie consent');
      banner.innerHTML = '<p>This site uses analytics cookies to see how it is used. Is that OK? <a href="privacy.html">Privacy policy</a></p>' +
        '<div class="consent-actions"><button type="button" class="btn btn-primary btn-sm" data-consent="granted">Accept</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-consent="denied">Decline</button></div>';
      banner.addEventListener('click', function (e) {
        var b = e.target.closest('[data-consent]');
        if (b) close(b.getAttribute('data-consent'));
      });
      document.body.appendChild(banner);
      window.addEventListener('resize', lift, { passive: true });
    }
    banner.hidden = false;
    lift();
  }

  var choice = get();
  if (choice === 'granted') loadGa();
  else if (choice !== 'denied') show();

  document.querySelectorAll('[data-consent-open]').forEach(function (b) {
    b.hidden = false;
    b.addEventListener('click', function () { show(); var first = banner.querySelector('button'); if (first) first.focus(); });
  });
})();
