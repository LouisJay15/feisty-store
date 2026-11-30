const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./harness');

const ctx = load();
const H = 3600e3;
// values from the vm context come from another realm; compare them as plain JSON
const plain = (v) => JSON.parse(JSON.stringify(v));

test('escaping and folding', () => {
  assert.equal(ctx.icsEscape('a,b;c\\d\ne'), 'a\\,b\\;c\\\\d\\ne');
  const long = 'DESCRIPTION:' + 'Ünïcödé text, with commas; and more '.repeat(6) + '🙂';
  const folded = ctx.icsFold(long);
  for (const l of folded.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75);
  assert.equal(folded.split('\r\n').map((l, i) => (i ? l.slice(1) : l)).join(''), long);
});

test('time zones: UTC, SAST names, floating, all-day', () => {
  const ics = ['BEGIN:VCALENDAR',
    'BEGIN:VEVENT', 'UID:a', 'DTSTART:20261201T080000Z', 'DTEND:20261201T090000Z', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:b', 'DTSTART;TZID=Africa/Johannesburg:20261201T120000', 'DURATION:PT30M', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:c', 'DTSTART:20261201T150000', 'DTEND:20261201T160000', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:d', 'DTSTART;VALUE=DATE:20261203', 'END:VEVENT',
    'END:VCALENDAR'].join('\r\n');
  const busy = ctx.busyFromIcs(ics, Date.UTC(2026, 11, 1), Date.UTC(2026, 11, 5));
  assert.deepEqual(plain(busy.map((b) => [new Date(b.start).toISOString(), (b.end - b.start) / 60000])), [
    ['2026-12-01T08:00:00.000Z', 60],
    ['2026-12-01T10:00:00.000Z', 30],
    ['2026-12-01T13:00:00.000Z', 60],
    ['2026-12-02T22:00:00.000Z', 1440]
  ]);
});

test('VTIMEZONE with daylight saving (London): summer and winter offsets', () => {
  const ics = ['BEGIN:VCALENDAR',
    'BEGIN:VTIMEZONE', 'TZID:GMT Standard Time',
    'BEGIN:STANDARD', 'DTSTART:16010101T020000', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0000', 'RRULE:FREQ=YEARLY;BYDAY=-1SU;BYMONTH=10', 'END:STANDARD',
    'BEGIN:DAYLIGHT', 'DTSTART:16010101T010000', 'TZOFFSETFROM:+0000', 'TZOFFSETTO:+0100', 'RRULE:FREQ=YEARLY;BYDAY=-1SU;BYMONTH=3', 'END:DAYLIGHT',
    'END:VTIMEZONE',
    'BEGIN:VEVENT', 'UID:s', 'DTSTART;TZID=GMT Standard Time:20260701T100000', 'DTEND;TZID=GMT Standard Time:20260701T110000', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:w', 'DTSTART;TZID=GMT Standard Time:20261201T100000', 'DTEND;TZID=GMT Standard Time:20261201T110000', 'END:VEVENT',
    'END:VCALENDAR'].join('\r\n');
  const busy = ctx.busyFromIcs(ics, Date.UTC(2026, 0, 1), Date.UTC(2027, 0, 1));
  assert.deepEqual(plain(busy.map((b) => new Date(b.start).toISOString())), ['2026-07-01T09:00:00.000Z', '2026-12-01T10:00:00.000Z']);
});

test('IANA zone without VTIMEZONE falls back to the time-zone database', () => {
  const ics = ['BEGIN:VCALENDAR', 'BEGIN:VEVENT', 'UID:ny', 'DTSTART;TZID=America/New_York:20260701T100000', 'DTEND;TZID=America/New_York:20260701T110000', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  assert.equal(new Date(ctx.busyFromIcs(ics, Date.UTC(2026, 0, 1), Date.UTC(2027, 0, 1))[0].start).toISOString(), '2026-07-01T14:00:00.000Z');
});

test('recurrence: weekly with COUNT, monthly by weekday, overrides, cancelled and free events', () => {
  const ics = ['BEGIN:VCALENDAR',
    'BEGIN:VEVENT', 'UID:w', 'DTSTART;TZID=Africa/Johannesburg:20261102T090000', 'DTEND;TZID=Africa/Johannesburg:20261102T093000', 'RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE;COUNT=5', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:m', 'DTSTART;TZID=Africa/Johannesburg:20261110T140000', 'DTEND;TZID=Africa/Johannesburg:20261110T150000', 'RRULE:FREQ=MONTHLY;BYDAY=2TU', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:m', 'RECURRENCE-ID;TZID=Africa/Johannesburg:20261208T140000', 'DTSTART;TZID=Africa/Johannesburg:20261209T160000', 'DTEND;TZID=Africa/Johannesburg:20261209T170000', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:x', 'DTSTART:20261105T080000Z', 'DTEND:20261105T090000Z', 'STATUS:CANCELLED', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:y', 'DTSTART:20261106T080000Z', 'DTEND:20261106T090000Z', 'X-MICROSOFT-CDO-BUSYSTATUS:FREE', 'END:VEVENT',
    'END:VCALENDAR'].join('\r\n');
  const got = ctx.busyFromIcs(ics, Date.UTC(2026, 10, 1), Date.UTC(2027, 0, 31)).map((b) => new Date(b.start + 2 * H).toISOString().slice(0, 16));
  assert.deepEqual(plain(got), [
    '2026-11-02T09:00', '2026-11-04T09:00', '2026-11-10T14:00', '2026-11-16T09:00', '2026-11-18T09:00', '2026-11-30T09:00',
    '2026-12-09T16:00', // the 8 Dec instance moved to 9 Dec
    '2027-01-12T14:00'
  ]);
});

test('build: a CANCEL keeps the UID and has no alarm', () => {
  const out = ctx.buildIcs({ method: 'CANCEL', uid: 'WT-1@winonathompson.com', sequence: 1, stamp: 0, start: 0, end: H, summary: 'S', description: 'D', organizerEmail: 'o@x', organizerName: 'O', attendeeEmail: 'a@x', attendeeName: 'A', alarmMinutes: 60 });
  assert.match(out, /METHOD:CANCEL\r\n/);
  assert.match(out, /SEQUENCE:1\r\n/);
  assert.match(out, /STATUS:CANCELLED\r\n/);
  assert.ok(!out.includes('VALARM'));
});
