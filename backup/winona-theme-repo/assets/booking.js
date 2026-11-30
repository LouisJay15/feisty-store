/* Booking request on the contact page.
   Step 1: pick a topic, one of the next five weekdays and a time.
   Step 2: name, email and phone, then it goes to Winona through Shopify's contact form.
   It is a request, not a confirmed booking, and the copy says so. */
(function () {
  'use strict';

  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  class BookingRequest extends HTMLElement {
    connectedCallback() {
      var self = this;
      this.daysEl = this.querySelector('[data-days]');
      this.summary = this.querySelector('[data-summary]');
      this.next = this.querySelector('[data-next]');
      this.renderDays(Number(this.getAttribute('data-count')) || 5);

      this.addEventListener('choice', function () { self.update(); });
      this.addEventListener('click', function (e) {
        if (e.target.closest('[data-next]') && !self.next.disabled) {
          self.fill();
          self.setAttribute('data-step', 'details');
          var first = self.querySelector('.booking-details input:not([type="hidden"])');
          if (first) first.focus();
        }
        if (e.target.closest('[data-back]')) {
          self.removeAttribute('data-step');
          self.next.focus();
        }
      });
      /* after a failed post, Shopify reloads the page: go straight back to the details step */
      var err = this.querySelector('.form-note.err');
      var sent = window.location.hash.slice(1);
      if (err && (!sent || err.getAttribute('data-for') === sent)) this.setAttribute('data-step', 'details');
      this.update();
    }

    renderDays(count) {
      if (!this.daysEl) return;
      var d = new Date();
      var html = '';
      var added = 0;
      while (added < count) {
        d.setDate(d.getDate() + 1);
        if (d.getDay() === 0 || d.getDay() === 6) continue;
        var label = DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
        html += '<button type="button" aria-pressed="false" data-label="' + label + '"><small>' + DAYS[d.getDay()] +
          '</small><b>' + d.getDate() + '</b><small>' + MONTHS[d.getMonth()] + '</small></button>';
        added++;
      }
      this.daysEl.innerHTML = html;
    }

    pick(name) {
      var b = this.querySelector('[data-group="' + name + '"] [aria-pressed="true"]');
      return b ? (b.getAttribute('data-label') || b.textContent.replace(/\s+/g, ' ').trim()) : null;
    }

    update() {
      var t = this.pick('topic'), d = this.pick('day'), s = this.pick('time');
      var ready = !!(t && d && s);
      if (this.next) this.next.disabled = !ready;
      if (this.summary) {
        this.summary.textContent = ready ? (t + ', ' + d + ' at ' + s) : this.summary.getAttribute('data-empty');
      }
    }

    fill() {
      var map = { topic: this.pick('topic'), day: this.pick('day'), time: this.pick('time') };
      var self = this;
      Object.keys(map).forEach(function (k) {
        var input = self.querySelector('input[data-fill="' + k + '"]');
        if (input) input.value = map[k] || '';
      });
      var chosen = this.querySelector('[data-chosen]');
      if (chosen) chosen.textContent = map.topic + ', ' + map.day + ' at ' + map.time;
    }
  }
  if (!customElements.get('booking-request')) customElements.define('booking-request', BookingRequest);

  /* Two contact forms share the contact page. After a post, Shopify returns to
     ?contact_posted=true#<form id>, so only the form that was sent keeps its message. */
  document.addEventListener('DOMContentLoaded', function () {
    var id = window.location.hash.slice(1);
    if (!id) return;
    document.querySelectorAll('.form-note[data-for]').forEach(function (n) {
      if (n.getAttribute('data-for') !== id) n.hidden = true;
    });
  });
})();
