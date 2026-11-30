/* Server-side validation for every form. The browser checks too, but only this counts. */

var EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

function clean(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, max);
}

function truthy(v) { return v === true || v === 'true' || v === 'on' || v === 'yes' || v === '1'; }

/* Returns { ok: true, data } or { ok: false, status: 400, errors: {field: message} } */
function validate(kind, body, c) {
  var errors = {};
  var hp = clean(body.hp || body.website, 200);
  if (hp) return { ok: false, status: 400, spam: true, errors: { form: 'Your message could not be sent. Please WhatsApp or email instead.' } };

  var d = {};
  d.email = clean(body.email, 254).toLowerCase();
  if (!EMAIL_RE.test(d.email)) errors.email = 'Enter a valid email address.';
  if (!truthy(body.consent)) errors.consent = 'Please tick the box so Winona may use your details for this request.';
  d.source = clean(body.source, 60);

  if (kind === 'contact' || kind === 'booking') {
    d.name = clean(body.name, 100);
    if (d.name.length < 2) errors.name = 'Enter your name.';
    d.phone = clean(body.phone, 30);
    if (d.phone && !/^[+()\d\s-]{7,30}$/.test(d.phone)) errors.phone = 'Enter a valid phone number, or leave it empty.';
    d.message = clean(body.message, 2000);
  }
  if (kind === 'contact') {
    d.topic = clean(body.topic, 80);
    if (!d.message && !d.topic) errors.message = 'Tell Winona a little about what you need.';
  }
  if (kind === 'booking') {
    d.topic = clean(body.topic, 80);
    if (c.topics.indexOf(d.topic) < 0) errors.topic = 'Choose what you would like to talk about.';
    var t = Date.parse(clean(body.start, 40));
    if (!isFinite(t)) errors.start = 'Choose a day and a time.';
    d.start = t;
  }
  for (var k in errors) return { ok: false, status: 400, errors: errors };
  return { ok: true, data: d };
}

/* Stops spreadsheet formula injection: a value that starts with = + - @ (or a tab/CR) is stored as text. */
function cell(v) {
  var s = v == null ? '' : String(v);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}
