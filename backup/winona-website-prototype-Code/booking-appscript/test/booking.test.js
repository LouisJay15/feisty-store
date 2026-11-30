const test = require('node:test');
const assert = require('node:assert/strict');
const { load, post, get } = require('./harness');

// Friday 27 Nov 2026, 12:00 SAST (10:00 UTC)
const NOW = Date.UTC(2026, 10, 27, 10, 0, 0);
const MON = '2026-11-30';
const sast = (s) => new Date(Date.parse(s) + 2 * 3600e3).toISOString().slice(11, 16);

function booking(start, extra = {}) {
  return Object.assign({ type: 'booking', topic: 'My personal finances', start, name: 'Thandi Test', email: 'thandi@example.com', phone: '082 000 0000', message: 'Retirement', consent: true, hp: '' }, extra);
}

test('slots: working hours, weekends skipped, 24 h notice', () => {
  const ctx = load({ now: NOW });
  const r = get(ctx, { action: 'slots', from: '2026-11-27', days: 7 });
  assert.equal(r.ok, true);
  assert.equal(r.enabled, true);
  assert.equal(r.tz, 'Africa/Johannesburg');
  // Fri after 12:00 is inside the 24 h notice, Sat and Sun are not working days
  assert.equal(r.slots[0].start, '2026-11-30T07:00:00Z');
  assert.equal(r.slots.filter((s) => s.start.startsWith(MON)).length, 8);
  assert.ok(r.slots.every((s) => !s.start.startsWith('2026-11-28') && !s.start.startsWith('2026-11-29')));
});

test('slots: a busy 10:00-11:00 block removes every overlapping slot (buffer 0 and 15)', () => {
  for (const buffer of ['0', '15']) {
    const ctx = load({ now: NOW, props: { CALENDAR_SOURCE: 'google', CALENDAR_ID: 'winona@example.com', BUFFER_MINUTES: buffer },
      googleBusy: [{ start: '2026-11-30T08:00:00Z', end: '2026-11-30T09:00:00Z' }] });
    const r = get(ctx, { action: 'slots', from: MON, days: 1 });
    assert.ok(r.slots.length > 0);
    for (const s of r.slots) {
      const a = Date.parse(s.start), b = Date.parse(s.end);
      assert.ok(!(a < Date.parse('2026-11-30T09:00:00Z') && b > Date.parse('2026-11-30T08:00:00Z')), `buffer ${buffer}: ${s.start} overlaps the busy block`);
    }
    if (buffer === '0') assert.deepEqual(r.slots.map((s) => sast(s.start)), ['09:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00']);
    else assert.deepEqual(r.slots.map((s) => sast(s.start)), ['11:30', '12:45', '14:00', '15:15']);
  }
});

test('slots: South African public holidays are skipped, including the Monday after a Sunday holiday', () => {
  const ctx = load({ now: NOW, props: { HORIZON_DAYS: '400' } });
  const dec = get(ctx, { action: 'slots', from: '2026-12-14', days: 5 }).slots.map((s) => s.start.slice(0, 10));
  assert.ok(!dec.includes('2026-12-16'), 'Day of Reconciliation');
  assert.ok(dec.includes('2026-12-15') && dec.includes('2026-12-17'));
  const h = ctx.saPublicHolidays(2026);
  assert.ok(h['2026-08-10'], 'Women’s Day 9 Aug 2026 is a Sunday, so Monday 10 Aug is a holiday');
  assert.ok(h['2026-04-03'] && h['2026-04-06'], 'Good Friday and Family Day 2026');
  assert.ok(!h['2026-11-30']);
});

test('slots: booking closed until Winona confirms her hours', () => {
  const ctx = load({ now: NOW, props: { BOOKING_ENABLED: 'false' } });
  assert.deepEqual(get(ctx, { action: 'slots' }), { ok: true, status: 200, enabled: false, tz: 'Africa/Johannesburg' });
  assert.equal(post(ctx, booking('2026-11-30T07:00:00Z')).error, 'booking_closed');
});

test('booking: confirmed, logged, and both people get an RFC 5545 invite', () => {
  const ctx = load({ now: NOW });
  const r = post(ctx, booking('2026-11-30T07:00:00Z'));
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.match(r.bookingId, /^WT-[0-9A-F]{8}$/);
  assert.equal(r.when, 'Mon 30 Nov 2026, 09:00 SAST');
  const rows = ctx._.sheets.books['sheet-1'].bookings.data;
  assert.equal(rows.length, 2); // header + 1
  assert.equal(rows[1][10], 'confirmed');
  assert.equal(ctx._.mail.length, 2);
  const [client, winona] = ctx._.mail;
  assert.equal(client.to, 'thandi@example.com');
  assert.equal(client.replyTo, 'winona@winonathompson.com');
  assert.equal(client.name, 'Winona Thompson');
  assert.equal(winona.to, 'winona@winonathompson.com');
  assert.equal(winona.replyTo, 'thandi@example.com');
  const ics = client.attachments[0].data;
  const flat = ics.replace(/\r\n /g, ''); // unfold continuation lines
  assert.equal(client.attachments[0].type, 'text/calendar; charset=UTF-8; method=REQUEST');
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /\r\nMETHOD:REQUEST\r\n/);
  assert.match(ics, /\r\nUID:WT-[0-9A-F]{8}@winonathompson\.com\r\n/);
  assert.match(ics, /\r\nDTSTART:20261130T070000Z\r\n/);
  assert.match(ics, /\r\nDTEND:20261130T080000Z\r\n/);
  assert.match(ics, /\r\nORGANIZER;CN="Winona Thompson":mailto:winona@winonathompson\.com\r\n/);
  assert.match(flat, /ATTENDEE;CN="Thandi Test";ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:thandi@example\.com/);
  assert.match(ics, /BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:[^\r]+\r\nTRIGGER:-PT60M\r\nEND:VALARM/);
  assert.ok(!/[^\r]\n/.test(ics), 'CRLF line endings only');
  for (const line of ics.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, 'folded at 75 octets: ' + line);
  // the booked slot is no longer offered
  assert.ok(!get(ctx, { action: 'slots', from: MON, days: 1 }).slots.some((s) => s.start === '2026-11-30T07:00:00Z'));
});

test('booking: the same slot twice gives 1 booking and 1 x 409 with fresh slots', () => {
  const ctx = load({ now: NOW });
  const a = post(ctx, booking('2026-11-30T07:00:00Z'));
  const b = post(ctx, booking('2026-11-30T07:00:00Z', { email: 'other@example.com', name: 'Other Person' }));
  assert.equal(a.ok, true);
  assert.equal(b.ok, false);
  assert.equal(b.status, 409);
  assert.equal(b.error, 'slot_taken');
  assert.ok(b.slots.length > 0 && !b.slots.some((s) => s.start === '2026-11-30T07:00:00Z'));
  assert.equal(ctx._.sheets.books['sheet-1'].bookings.data.length, 2);
  assert.equal(ctx._.mail.length, 2);
});

test('booking: while another booking holds the lock, the request is turned away, not double-booked', () => {
  const ctx = load({ now: NOW, lockHeld: true });
  const r = post(ctx, booking('2026-11-30T07:00:00Z'));
  assert.equal(r.status, 503);
  assert.equal(r.error, 'busy');
  assert.equal(ctx._.mail.length, 0);
});

test('booking: slots that are not real (outside hours, inside the notice period, wrong minute) are refused', () => {
  const ctx = load({ now: NOW });
  for (const start of ['2026-11-30T05:00:00Z', '2026-11-27T12:00:00Z', '2026-11-30T07:30:00Z', '2026-11-28T07:00:00Z']) {
    assert.equal(post(ctx, booking(start)).status, 409, start);
  }
});

test('validation: honeypot, missing consent, bad email, unknown topic', () => {
  const ctx = load({ now: NOW });
  const hp = post(ctx, booking('2026-11-30T07:00:00Z', { hp: 'https://spam.example' }));
  assert.equal(hp.status, 400);
  assert.equal(hp.error, 'rejected');
  const consent = post(ctx, booking('2026-11-30T07:00:00Z', { consent: false }));
  assert.equal(consent.status, 400);
  assert.ok(consent.errors.consent);
  assert.ok(post(ctx, booking('2026-11-30T07:00:00Z', { email: 'not-an-email' })).errors.email);
  assert.ok(post(ctx, booking('2026-11-30T07:00:00Z', { topic: 'Crypto tips' })).errors.topic);
  assert.equal(ctx._.mail.length, 0);
  assert.equal(ctx._.sheets.books['sheet-1'], undefined);
});

test('Google Calendar: the event is created on Winona’s calendar and the invite reuses its UID', () => {
  const ctx = load({ now: NOW, props: { CALENDAR_SOURCE: 'google', CALENDAR_ID: 'winona@example.com' } });
  const r = post(ctx, booking('2026-11-30T07:00:00Z'));
  assert.equal(r.ok, true);
  assert.equal(ctx._.events.length, 1);
  assert.equal(ctx._.events[0].opts.guests, 'thandi@example.com');
  assert.equal(ctx._.events[0].opts.sendInvites, false);
  assert.match(ctx._.mail[0].attachments[0].data, /\r\nUID:gcal-1@google\.com\r\n/);
});

test('Google Calendar: if the event cannot be created, the booking still stands and Winona is told', () => {
  const ctx = load({ now: NOW, props: { CALENDAR_SOURCE: 'google', CALENDAR_ID: 'winona@example.com' }, calendarFails: true });
  assert.equal(post(ctx, booking('2026-11-30T07:00:00Z')).ok, true);
  assert.match(ctx._.mail[1].body, /could NOT be added to your Google Calendar/);
});

test('ICS feed: busy times from a secret calendar feed block slots', () => {
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0',
    'BEGIN:VEVENT', 'UID:weekly@x', 'DTSTART;TZID=South Africa Standard Time:20261102T100000', 'DTEND;TZID=South Africa Standard Time:20261102T110000',
    'RRULE:FREQ=WEEKLY;BYDAY=MO', 'EXDATE;TZID=South Africa Standard Time:20261207T100000', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:free@x', 'DTSTART:20261201T070000Z', 'DTEND:20261201T150000Z', 'TRANSP:TRANSPARENT', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:allday@x', 'DTSTART;VALUE=DATE:20261202', 'DTEND;VALUE=DATE:20261203', 'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');
  const ctx = load({ now: NOW, ics, props: { CALENDAR_SOURCE: 'ics', ICS_URL: 'https://example.com/secret.ics' } });
  const slots = get(ctx, { action: 'slots', from: MON, days: 8 }).slots.map((s) => s.start);
  assert.ok(!slots.includes('2026-11-30T08:00:00Z'), 'weekly Monday 10:00 SAST is busy');
  assert.ok(slots.includes('2026-12-07T08:00:00Z'), 'EXDATE frees 7 Dec');
  assert.ok(slots.includes('2026-12-01T07:00:00Z'), 'TRANSP:TRANSPARENT is free');
  assert.ok(!slots.some((s) => s.startsWith('2026-12-02')), 'an all-day event blocks the day');
});

test('contact form: logged, emailed to winona@, formula injection neutralised', () => {
  const ctx = load({ now: NOW });
  const r = post(ctx, { type: 'contact', name: '=HYPERLINK("http://x","y")', email: 'c@example.com', phone: '+27 82 000 0000', topic: 'Financial planning', message: 'Hi', consent: 'on', hp: '' });
  assert.equal(r.ok, true);
  const row = ctx._.sheets.books['sheet-1'].contacts.data[1];
  assert.equal(row[1], '\'=HYPERLINK("http://x","y")');
  assert.equal(row[3], "'+27 82 000 0000");
  assert.equal(ctx._.mail[0].to, 'winona@winonathompson.com');
  assert.equal(ctx._.mail[0].replyTo, 'c@example.com');
});

test('rate limit: the 6th message from one address in an hour is refused', () => {
  const ctx = load({ now: NOW });
  const msg = { type: 'contact', name: 'Sam', email: 'sam@example.com', message: 'Hi', consent: true };
  for (let i = 0; i < 5; i++) assert.equal(post(ctx, msg).ok, true);
  assert.equal(post(ctx, msg).status, 429);
});

test('newsletter: double opt-in, confirm, no duplicate, unsubscribe', () => {
  const ctx = load({ now: NOW });
  const r = post(ctx, { type: 'newsletter', email: 'News@Example.com', consent: true, source: 'insights' });
  assert.deepEqual(r, { ok: true, status: 200, pending: true });
  const tab = ctx._.sheets.books['sheet-1'].newsletter.data;
  assert.equal(tab[1][0], 'news@example.com');
  assert.equal(tab[1][1], 'pending');
  const token = tab[1][2];
  assert.match(ctx._.mail[0].body, new RegExp('\\?action=confirm&token=' + token));
  assert.match(get(ctx, { action: 'confirm', token }), /You’re subscribed/);
  assert.equal(tab[1][1], 'confirmed');
  assert.equal(post(ctx, { type: 'newsletter', email: 'news@example.com', consent: true }).already, true);
  assert.equal(ctx._.mail.length, 1);
  assert.match(get(ctx, { action: 'unsubscribe', token }), /unsubscribed/);
  assert.equal(tab[1][1], 'unsubscribed');
  assert.match(get(ctx, { action: 'confirm', token: 'not-a-token' }), /not valid/);
});

test('no-JavaScript form posts get an HTML page back, with dynamic text escaped', () => {
  const ctx = load({ now: NOW });
  const out = ctx.doPost({ postData: { type: 'application/x-www-form-urlencoded', contents: '' }, parameter: { type: 'contact', mode: 'html', name: '<b>x</b>', email: 'bad', consent: 'on' } });
  assert.match(out.html, /Not sent/);
  assert.match(out.html, /Enter a valid email address/);
  assert.ok(!out.html.includes('<b>x</b>'));
});
