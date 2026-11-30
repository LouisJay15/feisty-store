/* Web app entry points. Deploy: Execute as "Me" (the script owner), Who has access: "Anyone".

   GET  ?action=slots&from=YYYY-MM-DD&days=14  -> { ok, enabled, tz, slotMinutes, topics, slots:[{start,end}] }
   GET  ?action=confirm&token=...              -> newsletter double opt-in (HTML page)
   GET  ?action=unsubscribe&token=...          -> newsletter unsubscribe (HTML page)
   POST text/plain JSON (no CORS preflight)    -> { type: 'booking'|'contact'|'newsletter', ... }
   POST form-encoded with mode=html            -> the same, for browsers without JavaScript (HTML page)

   Apps Script can't set HTTP status codes, so every JSON reply carries its own `status`
   (200, 400, 409, 429, 503 or 500). */

function doGet(e) {
  var p = (e && e.parameter) || {};
  var c = cfg();
  try {
    if (p.action === 'slots') return json(slotsResponse(c, p, Date.now()));
    if (p.action === 'confirm') return page(c, confirmNewsletter(c, p.token));
    if (p.action === 'unsubscribe') return page(c, unsubscribeNewsletter(c, p.token));
    return json({ ok: true, status: 200, service: 'winonathompson.com forms' });
  } catch (err) {
    console.error(err && err.stack || err);
    var unavailable = /calendar_unavailable/.test(String(err));
    return json({ ok: false, status: unavailable ? 503 : 500, error: unavailable ? 'calendar_unavailable' : 'server_error' });
  }
}

function doPost(e) {
  var c = cfg();
  var body = parseBody(e);
  var res;
  try {
    res = handle(c, body, Date.now());
  } catch (err) {
    console.error(err && err.stack || err);
    var unavailable = /calendar_unavailable/.test(String(err));
    res = { ok: false, status: unavailable ? 503 : 500, error: unavailable ? 'calendar_unavailable' : 'server_error' };
  }
  return body.mode === 'html' ? page(c, resultPage(c, body.type, res)) : json(res);
}

function parseBody(e) {
  if (!e) return {};
  var raw = e.postData && e.postData.contents;
  if (raw && e.postData.type !== 'application/x-www-form-urlencoded') {
    try { var o = JSON.parse(raw); if (o && typeof o === 'object') return o; } catch (x) { /* fall through */ }
  }
  return e.parameter || {};
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function handle(c, body, now) {
  var kind = body.type;
  if (['booking', 'contact', 'newsletter'].indexOf(kind) < 0) return { ok: false, status: 400, error: 'unknown_type' };
  if (kind === 'booking' && !c.enabled) return { ok: false, status: 503, error: 'booking_closed' };
  var v = validate(kind, body, c);
  if (!v.ok) return { ok: false, status: 400, error: v.spam ? 'rejected' : 'invalid', errors: v.errors };
  if (!rateOk(c, v.data.email, now)) return { ok: false, status: 429, error: 'rate_limited' };
  if (kind === 'contact') return saveContact(c, v.data, now);
  if (kind === 'newsletter') return subscribe(c, v.data, now);
  return book(c, v.data, now);
}

/* CacheService counters: per email address (hashed) per hour, and for the whole form per minute.
   Apps Script does not expose the visitor's IP address, so there is no per-IP limit. */
function rateOk(c, email, now) {
  var cache = CacheService.getScriptCache();
  var h = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, email)).slice(0, 22);
  var keys = [['rl-e-' + h + '-' + Math.floor(now / 3600000), c.ratePerEmail, 3600], ['rl-g-' + Math.floor(now / 60000), c.rateGlobal, 120]];
  for (var i = 0; i < keys.length; i++) {
    var n = parseInt(cache.get(keys[i][0]) || '0', 10);
    if (n >= keys[i][1]) return false;
  }
  keys.forEach(function (k) { var n = parseInt(cache.get(k[0]) || '0', 10); cache.put(k[0], String(n + 1), k[2]); });
  return true;
}

function slotsResponse(c, p, now) {
  if (!c.enabled) return { ok: true, status: 200, enabled: false, tz: c.tz };
  var today = localParts(now, c.offsetMin);
  var fromP = parseYmd(p.from) || today;
  if (fromLocal(fromP.y, fromP.m, fromP.d, 0, c.offsetMin) < fromLocal(today.y, today.m, today.d, 0, c.offsetMin)) fromP = today;
  fromP = addDays(fromP, 0);
  var days = Math.max(1, Math.min(31, parseInt(p.days, 10) || 14));
  var from = fromLocal(fromP.y, fromP.m, fromP.d, 0, c.offsetMin), to = from + days * DAY;
  var slots = generateSlots(c, fromP, days, now, busyBlocks(c, from, to, false), bookedBlocks(c, from, to));
  return {
    ok: true, status: 200, enabled: true, tz: c.tz, slotMinutes: c.slotMin, topics: c.topics, meeting: c.meetingType,
    from: ymd(fromP), days: days,
    slots: slots.map(function (s) { return { start: isoUtc(s.start), end: isoUtc(s.end) }; })
  };
}

function book(c, d, now) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(c.lockWaitMs); } catch (e) { return { ok: false, status: 503, error: 'busy' }; }
  var b;
  try {
    var p = localParts(d.start, c.offsetMin);
    var dayFrom = fromLocal(p.y, p.m, p.d, 0, c.offsetMin);
    // re-check this exact slot against fresh free/busy and the Sheet, inside the lock
    var free = generateSlots(c, { y: p.y, m: p.m, d: p.d }, 1, now,
      busyBlocks(c, dayFrom - DAY, dayFrom + 2 * DAY, true), bookedBlocks(c, dayFrom - DAY, dayFrom + 2 * DAY));
    if (!free.some(function (s) { return s.start === d.start; })) {
      var fresh = slotsResponse(c, {}, now);
      return { ok: false, status: 409, error: 'slot_taken', slots: fresh.slots || [] };
    }
    b = { id: 'WT-' + Utilities.getUuid().replace(/-/g, '').slice(0, 8).toUpperCase(), start: d.start, end: d.start + c.slotMin * MIN,
      topic: d.topic, name: d.name, email: d.email, phone: d.phone, message: d.message };
    b.eventId = createCalendarEvent(c, b);
    append(c, 'bookings', {
      booking_id: b.id, created_utc: isoUtc(now), start_utc: isoUtc(b.start), end_utc: isoUtc(b.end), start_sast: formatSast(b.start, c.offsetMin),
      topic: b.topic, name: b.name, email: b.email, phone: b.phone, message: b.message, status: 'confirmed', calendar_event_id: b.eventId, consent: 'yes'
    });
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  var ics = buildIcs({
    method: 'REQUEST', uid: b.eventId || (b.id + '@winonathompson.com'), sequence: 0, stamp: now, start: b.start, end: b.end,
    summary: 'Consultation with Winona Thompson: ' + b.topic,
    description: 'Topic: ' + b.topic + '\nBooking reference: ' + b.id + (c.location ? '\nWhere: ' + c.location : '') +
      '\n\nTo reschedule or cancel, reply to the confirmation email or send a WhatsApp message to ' + c.phone + '.',
    location: c.location, organizerEmail: c.organizer, organizerName: c.senderName, attendeeEmail: b.email, attendeeName: b.name, alarmMinutes: 60
  });
  sendBookingEmails(c, b, ics);
  return { ok: true, status: 200, bookingId: b.id, start: isoUtc(b.start), end: isoUtc(b.end), when: formatSast(b.start, c.offsetMin) };
}

function saveContact(c, d, now) {
  append(c, 'contacts', { created_utc: isoUtc(now), name: d.name, email: d.email, phone: d.phone, topic: d.topic, message: d.message, source: d.source || 'contact', consent: 'yes' });
  sendContactEmail(c, d);
  return { ok: true, status: 200 };
}

/* double opt-in (POPIA s69): stored as pending until the link in the email is clicked */
function subscribe(c, d, now) {
  var existing = rows(c, 'newsletter').filter(function (r) { return String(r.email).toLowerCase() === d.email; })[0];
  if (existing && existing.status === 'confirmed') return { ok: true, status: 200, already: true };
  var token = Utilities.getUuid().replace(/-/g, '');
  if (existing) setCells(c, 'newsletter', existing._row, { status: 'pending', token: token, source: d.source || existing.source, unsubscribed_utc: '' });
  else append(c, 'newsletter', { email: d.email, status: 'pending', token: token, source: d.source || 'newsletter', created_utc: isoUtc(now), consent: 'yes' });
  sendConfirmEmail(c, d.email, token);
  return { ok: true, status: 200, pending: true };
}

function findByToken(c, token) {
  if (!token || !/^[a-f0-9]{32}$/i.test(token)) return null;
  return rows(c, 'newsletter').filter(function (r) { return r.token === token; })[0] || null;
}

function confirmNewsletter(c, token) {
  var r = findByToken(c, token);
  if (!r || r.status === 'unsubscribed') return { title: 'Link not valid', text: 'This confirmation link is not valid any more. You can sign up again on the website.' };
  if (r.status !== 'confirmed') setCells(c, 'newsletter', r._row, { status: 'confirmed', confirmed_utc: isoUtc(Date.now()) });
  return { title: 'You’re subscribed', text: 'Thank you for confirming. You can unsubscribe at any time with the link in every email.' };
}

function unsubscribeNewsletter(c, token) {
  var r = findByToken(c, token);
  if (!r) return { title: 'Link not valid', text: 'This link is not valid. Reply to any email from Winona to unsubscribe.' };
  setCells(c, 'newsletter', r._row, { status: 'unsubscribed', unsubscribed_utc: isoUtc(Date.now()) });
  return { title: 'You’re unsubscribed', text: 'You will not get any more emails from this list.' };
}

/* replies for browsers without JavaScript */
function resultPage(c, type, res) {
  if (res.ok) {
    if (type === 'newsletter') return { title: 'Check your inbox', text: 'We have sent you an email. Click the link in it to confirm your subscription.' };
    if (type === 'booking') return { title: 'Booked', text: 'Your consultation is booked for ' + res.when + '. The confirmation and calendar invite are on their way to your inbox.' };
    return { title: 'Thank you', text: 'Thank you for your message. I will contact you shortly to discuss your query.' };
  }
  var msg = res.errors ? Object.keys(res.errors).map(function (k) { return res.errors[k]; }).join(' ') : 'Something went wrong.';
  return { title: 'Not sent', text: msg + ' You can also WhatsApp ' + c.phone + ' or email ' + c.notifyEmail + '.' };
}

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function page(c, o) {
  var html = '<!DOCTYPE html><html lang="en-ZA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><base target="_top">' +
    '<style>body{font:17px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;background:#F5F1EA;color:#17191A;margin:0;padding:48px 20px}main{max-width:560px;margin:0 auto}h1{font-family:Georgia,serif;font-weight:600;font-size:40px;line-height:1.1;margin:0 0 16px}a{color:#1F3B47;font-weight:600}</style>' +
    '<title>' + esc(o.title) + ' | Winona Thompson</title></head><body><main><h1>' + esc(o.title) + '</h1><p>' + esc(o.text) + '</p>' +
    '<p><a href="' + esc(c.siteUrl) + '">Back to winonathompson.com</a></p></main></body></html>';
  return HtmlService.createHtmlOutput(html).setTitle(o.title + ' | Winona Thompson');
}
