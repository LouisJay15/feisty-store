/* Winona's real availability. CALENDAR_SOURCE picks the source (brief, section 6, O1):
   - 'google': Calendar Advanced Service Freebusy on CALENDAR_ID. Winona shares free/busy (or
     "make changes", so events can be created) with the account that owns this script.
   - 'ics': her secret ICS feed (Outlook / Microsoft 365 / iCloud), read with UrlFetchApp and cached
     for ICS_CACHE_SECONDS. The URL is a Script Property only: it exposes her calendar.
   - 'none': working hours and existing bookings only (for testing). */

function horizonRange(c, nowMs) {
  var t = localParts(nowMs, c.offsetMin);
  var from = fromLocal(t.y, t.m, t.d, 0, c.offsetMin) - DAY;
  return { from: from, to: from + (c.horizonDays + 3) * DAY };
}

function busyBlocks(c, from, to, fresh) {
  var all;
  if (c.calendarSource === 'google') all = googleBusy(c, from, to);
  else if (c.calendarSource === 'ics') all = icsBusy(c, fresh);
  else all = [];
  return all.filter(function (b) { return b.end > from && b.start < to; });
}

function googleBusy(c, from, to) {
  if (!c.calendarId) throw new Error('calendar_unavailable: CALENDAR_ID not set');
  var res = Calendar.Freebusy.query({ timeMin: isoUtc(from), timeMax: isoUtc(to), timeZone: c.tz, items: [{ id: c.calendarId }] });
  var cal = res && res.calendars && res.calendars[c.calendarId];
  if (!cal || (cal.errors && cal.errors.length)) throw new Error('calendar_unavailable: ' + JSON.stringify(cal && cal.errors));
  return (cal.busy || []).map(function (b) { return { start: Date.parse(b.start), end: Date.parse(b.end) }; });
}

function icsBusy(c, fresh) {
  if (!c.icsUrl) throw new Error('calendar_unavailable: ICS_URL not set');
  var cache = CacheService.getScriptCache();
  var key = 'ics-busy-v1';
  if (!fresh) {
    var hit = cache.get(key);
    if (hit) return JSON.parse(hit);
  }
  var r = UrlFetchApp.fetch(c.icsUrl, { muteHttpExceptions: true, followRedirects: true });
  if (r.getResponseCode() !== 200) throw new Error('calendar_unavailable: feed returned ' + r.getResponseCode());
  var range = horizonRange(c, Date.now());
  var busy = busyFromIcs(r.getContentText(), range.from, range.to);
  try { cache.put(key, JSON.stringify(busy), c.icsCacheSeconds); } catch (e) { /* over 100 KB: skip the cache */ }
  return busy;
}

/* Puts the booking on Winona's Google Calendar so the slot is blocked there too.
   Returns the event's iCalUID (used as the invite UID, so Gmail merges the two), or '' on failure. */
function createCalendarEvent(c, b) {
  if (c.calendarSource !== 'google') return '';
  try {
    var ev = CalendarApp.getCalendarById(c.calendarId).createEvent(
      'Consultation: ' + b.name + ' (' + b.topic + ')', new Date(b.start), new Date(b.end),
      { description: 'Booked on winonathompson.com\nRef: ' + b.id + '\nEmail: ' + b.email + '\nPhone: ' + (b.phone || '-') + '\n\n' + (b.message || ''),
        location: c.location || '', guests: b.email, sendInvites: false });
    return ev.getId();
  } catch (e) {
    console.error('createEvent failed: ' + e);
    return '';
  }
}
