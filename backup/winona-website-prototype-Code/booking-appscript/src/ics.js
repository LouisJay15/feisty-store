/* iCalendar (RFC 5545): build the invite we email, and read busy times from a calendar feed.
   Pure functions apart from ianaOffset(), which uses Utilities.formatDate when it exists. */

/* ---------- building ---------- */

function icsEscape(s) {
  return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n');
}

/* parameter values (e.g. CN) may not contain quotes or control characters; quote them */
function icsParam(s) {
  return '"' + String(s == null ? '' : s).replace(/["\u0000-\u001f\u007f]/g, '').slice(0, 120) + '"';
}

function utf8Len(ch) {
  var c = ch.codePointAt(0);
  return c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
}

/* fold content lines at 75 octets, continuation lines start with one space */
function icsFold(line) {
  var out = [], cur = '', bytes = 0;
  for (var ch of line) {
    var b = utf8Len(ch);
    if (bytes + b > 75) { out.push(cur); cur = ' ' + ch; bytes = 1 + b; } else { cur += ch; bytes += b; }
  }
  out.push(cur);
  return out.join('\r\n');
}

function icsUtc(ms) { return isoUtc(ms).replace(/[-:]/g, ''); }

/* ev: { method, uid, sequence, stamp, start, end, summary, description, location,
         organizerEmail, organizerName, attendeeEmail, attendeeName, alarmMinutes, status } */
function buildIcs(ev) {
  var method = ev.method || 'REQUEST';
  var L = [
    'BEGIN:VCALENDAR',
    'PRODID:-//Winona Thompson//Advice site booking//EN',
    'VERSION:2.0',
    'CALSCALE:GREGORIAN',
    'METHOD:' + method,
    'BEGIN:VEVENT',
    'UID:' + ev.uid,
    'SEQUENCE:' + (ev.sequence || 0),
    'DTSTAMP:' + icsUtc(ev.stamp),
    'DTSTART:' + icsUtc(ev.start),
    'DTEND:' + icsUtc(ev.end),
    'SUMMARY:' + icsEscape(ev.summary),
    'DESCRIPTION:' + icsEscape(ev.description)
  ];
  if (ev.location) L.push('LOCATION:' + icsEscape(ev.location));
  L.push('ORGANIZER;CN=' + icsParam(ev.organizerName) + ':mailto:' + ev.organizerEmail);
  L.push('ATTENDEE;CN=' + icsParam(ev.attendeeName) + ';ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:' + ev.attendeeEmail);
  L.push('STATUS:' + (method === 'CANCEL' ? 'CANCELLED' : (ev.status || 'CONFIRMED')));
  L.push('TRANSP:OPAQUE');
  if (ev.alarmMinutes && method !== 'CANCEL') {
    L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEscape(ev.summary), 'TRIGGER:-PT' + ev.alarmMinutes + 'M', 'END:VALARM');
  }
  L.push('END:VEVENT', 'END:VCALENDAR');
  return L.map(icsFold).join('\r\n') + '\r\n';
}

/* ---------- reading a feed (Outlook / Microsoft 365 / iCloud secret ICS URL) ---------- */

var FIXED_ZONES = {
  'africa/johannesburg': 120, 'south africa standard time': 120, 'sast': 120, 'africa/harare': 120, 'africa/maputo': 120,
  'utc': 0, 'etc/utc': 0, 'gmt': 0, 'etc/gmt': 0, 'z': 0, 'coordinated universal time': 0, 'utc+00:00': 0
};

function unfold(text) { return String(text).replace(/\r\n|\r/g, '\n').replace(/\n[ \t]/g, ''); }

function parseLine(line) {
  var q = false, i;
  for (i = 0; i < line.length; i++) {
    var ch = line[i];
    if (ch === '"') q = !q;
    else if (ch === ':' && !q) break;
  }
  var head = line.slice(0, i), value = line.slice(i + 1);
  var parts = head.split(';');
  var params = {};
  for (var k = 1; k < parts.length; k++) {
    var eq = parts[k].indexOf('=');
    if (eq > 0) params[parts[k].slice(0, eq).toUpperCase()] = parts[k].slice(eq + 1).replace(/^"|"$/g, '');
  }
  return { name: parts[0].toUpperCase(), params: params, value: value };
}

/* returns { events: [...], zones: { tzid: [components] } } */
function parseIcsText(text) {
  var lines = unfold(text).split('\n');
  var events = [], zones = {}, stack = [], cur = null, zone = null, comp = null;
  lines.forEach(function (raw) {
    if (!raw) return;
    var l = parseLine(raw);
    if (l.name === 'BEGIN') {
      stack.push(l.value.toUpperCase());
      if (l.value.toUpperCase() === 'VEVENT') cur = { props: {}, exdates: [] };
      else if (l.value.toUpperCase() === 'VTIMEZONE') zone = { id: null, comps: [] };
      else if (zone && (l.value.toUpperCase() === 'STANDARD' || l.value.toUpperCase() === 'DAYLIGHT')) comp = { type: l.value.toUpperCase() };
      return;
    }
    if (l.name === 'END') {
      var what = stack.pop();
      if (what === 'VEVENT' && cur) { events.push(cur); cur = null; }
      else if (what === 'VTIMEZONE' && zone) { if (zone.id) zones[zone.id.toLowerCase()] = zone.comps; zone = null; }
      else if ((what === 'STANDARD' || what === 'DAYLIGHT') && zone && comp) { zone.comps.push(comp); comp = null; }
      return;
    }
    if (stack[stack.length - 1] === 'VALARM') return;
    if (cur) {
      if (l.name === 'EXDATE') cur.exdates.push(l);
      else cur.props[l.name] = l;
    } else if (comp) {
      comp[l.name] = l.value;
    } else if (zone && l.name === 'TZID') {
      zone.id = l.value;
    }
  });
  return { events: events, zones: zones };
}

function offsetToMin(s) {
  var m = String(s || '').match(/^([+-])(\d{2})(\d{2})/);
  return m ? (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +m[3]) : 0;
}

function parseRrule(s) {
  var r = {};
  String(s || '').split(';').forEach(function (kv) { var p = kv.split('='); if (p.length === 2) r[p[0].toUpperCase()] = p[1]; });
  return r;
}

var WD = { MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6, SU: 7 };

function daysInMonth(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
function weekday(y, m, d) { var w = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); return w === 0 ? 7 : w; }

/* the n-th weekday of a month (n = -1 is the last); null if it does not exist */
function nthWeekday(y, m, wd, n) {
  var dim = daysInMonth(y, m);
  if (n > 0) { var first = weekday(y, m, 1); var d = 1 + ((wd - first + 7) % 7) + (n - 1) * 7; return d <= dim ? d : null; }
  var last = weekday(y, m, dim); var d2 = dim - ((last - wd + 7) % 7) + (n + 1) * 7; return d2 >= 1 ? d2 : null;
}

/* the days of a month an RRULE selects */
function monthDays(y, m, rr, defDay) {
  var dim = daysInMonth(y, m), out = [];
  if (rr.BYMONTHDAY) {
    rr.BYMONTHDAY.split(',').forEach(function (v) { var n = parseInt(v, 10); var d = n > 0 ? n : dim + n + 1; if (d >= 1 && d <= dim) out.push(d); });
  } else if (rr.BYDAY) {
    rr.BYDAY.split(',').forEach(function (v) {
      var mm = v.match(/^([+-]?\d+)?(MO|TU|WE|TH|FR|SA|SU)$/);
      if (!mm) return;
      if (mm[1]) { var d = nthWeekday(y, m, WD[mm[2]], parseInt(mm[1], 10)); if (d) out.push(d); }
      else for (var d2 = 1; d2 <= dim; d2++) if (weekday(y, m, d2) === WD[mm[2]]) out.push(d2);
    });
  } else if (defDay <= dim) out.push(defDay);
  return out.sort(function (a, b) { return a - b; });
}

/* Wall-clock time to UTC for a TZID. Fixed zones first, then the feed's own VTIMEZONE, then
   Apps Script's IANA database. Wall times are carried as "UTC" ms of the wall clock. */
function zoneOffset(tzid, wallMs, zones) {
  if (!tzid) return 120; // floating times: read as SAST
  var key = String(tzid).toLowerCase();
  if (FIXED_ZONES[key] !== undefined) return FIXED_ZONES[key];
  var comps = zones && zones[key];
  if (comps && comps.length) return vtimezoneOffset(comps, wallMs);
  return ianaOffset(tzid, wallMs);
}

function vtimezoneOffset(comps, wallMs) {
  if (comps.length === 1) return offsetToMin(comps[0].TZOFFSETTO);
  var y = new Date(wallMs).getUTCFullYear();
  var onsets = [];
  [y - 1, y].forEach(function (yy) {
    comps.forEach(function (c) {
      var st = c.DTSTART || '19700101T000000';
      var hh = +st.slice(9, 11) || 0, mi = +st.slice(11, 13) || 0;
      var rr = parseRrule(c.RRULE);
      var month = rr.BYMONTH ? +rr.BYMONTH.split(',')[0] : +st.slice(4, 6);
      var days = c.RRULE ? monthDays(yy, month, rr, +st.slice(6, 8)) : (yy === +st.slice(0, 4) ? [+st.slice(6, 8)] : []);
      if (!c.RRULE && yy !== +st.slice(0, 4)) return;
      days.forEach(function (d) { onsets.push({ t: Date.UTC(yy, month - 1, d, hh, mi), off: offsetToMin(c.TZOFFSETTO) }); });
    });
  });
  onsets.sort(function (a, b) { return a.t - b.t; });
  var off = offsetToMin(comps[0].TZOFFSETTO);
  onsets.forEach(function (o) { if (o.t <= wallMs) off = o.off; });
  return off;
}

function ianaOffset(tzid, wallMs) {
  try {
    if (typeof Utilities !== 'undefined' && Utilities.formatDate) {
      var guess = wallMs;
      for (var i = 0; i < 2; i++) { var z = Utilities.formatDate(new Date(guess), tzid, 'Z'); var off = offsetToMin(z); guess = wallMs - off * MIN; }
      return offsetToMin(Utilities.formatDate(new Date(guess), tzid, 'Z'));
    }
  } catch (e) { /* unknown zone */ }
  return 120;
}

/* "20261201T100000" -> wall ms; "20261201" -> date */
function parseIcsDate(prop, zones) {
  var v = prop.value.trim();
  if (prop.params.VALUE === 'DATE' || /^\d{8}$/.test(v)) {
    return { allDay: true, wall: Date.UTC(+v.slice(0, 4), +v.slice(4, 6) - 1, +v.slice(6, 8)), tzid: 'Africa/Johannesburg' };
  }
  var m = v.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/);
  if (!m) return null;
  var wall = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
  return { allDay: false, wall: wall, tzid: m[7] ? 'UTC' : (prop.params.TZID || null) };
}

function toUtc(d, zones) { return d.wall - zoneOffset(d.tzid, d.wall, zones) * MIN; }

function parseDuration(s) {
  var m = String(s || '').match(/^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);
  if (!m) return null;
  var ms = ((+m[2] || 0) * 7 * DAY) + ((+m[3] || 0) * DAY) + ((+m[4] || 0) * 60 * MIN) + ((+m[5] || 0) * MIN) + ((+m[6] || 0) * 1000);
  return m[1] === '-' ? -ms : ms;
}

function isFree(ev) {
  var p = ev.props;
  if (p.TRANSP && p.TRANSP.value.toUpperCase() === 'TRANSPARENT') return true;
  if (p.STATUS && p.STATUS.value.toUpperCase() === 'CANCELLED') return true;
  var ms = p['X-MICROSOFT-CDO-BUSYSTATUS'];
  if (ms && ms.value.toUpperCase() === 'FREE') return true;
  return false;
}

/* recurrence instances (wall ms of each start), limited to the range */
function expand(start, rr, rangeEndWall) {
  var out = [];
  var freq = (rr.FREQ || '').toUpperCase();
  var interval = Math.max(1, parseInt(rr.INTERVAL || '1', 10));
  var count = rr.COUNT ? parseInt(rr.COUNT, 10) : Infinity;
  var until = Infinity;
  if (rr.UNTIL) {
    var u = rr.UNTIL.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})Z?)?$/);
    if (u) until = Date.UTC(+u[1], +u[2] - 1, +u[3], +(u[4] || 23), +(u[5] || 59), +(u[6] || 59));
  }
  var s = new Date(start);
  var y = s.getUTCFullYear(), mo = s.getUTCMonth() + 1, d = s.getUTCDate();
  var tod = start - Date.UTC(y, mo - 1, d);
  var n = 0, guard = 0;
  function emit(t) {
    if (t < start) return true;
    if (t > until || n >= count) return false;
    n++;
    out.push(t);
    return true;
  }
  var go = true;
  if (freq === 'DAILY') {
    var byday = rr.BYDAY ? rr.BYDAY.split(',').map(function (x) { return WD[x.slice(-2)]; }) : null;
    for (var t = start; go && t <= rangeEndWall && guard++ < 5000; t += interval * DAY) {
      var dt = new Date(t);
      if (byday && byday.indexOf(weekday(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate())) < 0) continue;
      go = emit(t);
    }
  } else if (freq === 'WEEKLY') {
    var days = rr.BYDAY ? rr.BYDAY.split(',').map(function (x) { return WD[x.slice(-2)]; }).sort() : [weekday(y, mo, d)];
    var monday = Date.UTC(y, mo - 1, d) - (weekday(y, mo, d) - 1) * DAY;
    for (var w = monday; go && w <= rangeEndWall && guard++ < 2000; w += interval * 7 * DAY) {
      for (var i = 0; go && i < days.length; i++) go = emit(w + (days[i] - 1) * DAY + tod);
    }
  } else if (freq === 'MONTHLY' || freq === 'YEARLY') {
    var yy = y, mm = mo;
    while (go && Date.UTC(yy, mm - 1, 1) <= rangeEndWall && guard++ < 2000) {
      var months = freq === 'YEARLY' ? (rr.BYMONTH ? rr.BYMONTH.split(',').map(Number).sort(function (a, b) { return a - b; }) : [mo]) : [mm];
      for (var k = 0; go && k < months.length; k++) {
        var md = monthDays(yy, months[k], rr, d);
        for (var j = 0; go && j < md.length; j++) go = emit(Date.UTC(yy, months[k] - 1, md[j]) + tod);
      }
      if (freq === 'YEARLY') yy += interval; else { mm += interval; while (mm > 12) { mm -= 12; yy++; } }
    }
  } else {
    out.push(start);
  }
  return out;
}

/* Busy blocks [{start, end}] (UTC ms) from an ICS feed, between rangeStart and rangeEnd. */
function busyFromIcs(text, rangeStart, rangeEnd) {
  var parsed = parseIcsText(text);
  var zones = parsed.zones;
  var overrides = {}; // uid -> { utcStartOfReplacedInstance: true }
  var busy = [];
  function add(s, e) { if (e > s && s < rangeEnd && e > rangeStart) busy.push({ start: s, end: e }); }

  parsed.events.forEach(function (ev) {
    var rid = ev.props['RECURRENCE-ID'];
    var uid = ev.props.UID ? ev.props.UID.value : '';
    if (rid) {
      var r = parseIcsDate(rid, zones);
      if (r) { overrides[uid] = overrides[uid] || {}; overrides[uid][r.allDay ? 'd' + r.wall : toUtc(r, zones)] = true; }
    }
  });

  parsed.events.forEach(function (ev) {
    if (!ev.props.DTSTART) return;
    var ds = parseIcsDate(ev.props.DTSTART, zones);
    if (!ds) return;
    var length;
    if (ev.props.DTEND) {
      var de = parseIcsDate(ev.props.DTEND, zones);
      length = de ? (ds.allDay ? de.wall - ds.wall : toUtc(de, zones) - toUtc(ds, zones)) : 0;
    } else if (ev.props.DURATION) {
      length = parseDuration(ev.props.DURATION.value) || 0;
    } else {
      length = ds.allDay ? DAY : 0;
    }
    if (isFree(ev) || length <= 0) return;
    var uid = ev.props.UID ? ev.props.UID.value : '';
    var isOverride = !!ev.props['RECURRENCE-ID'];
    var ex = {};
    ev.exdates.forEach(function (p) {
      p.value.split(',').forEach(function (v) {
        var d = parseIcsDate({ name: 'EXDATE', params: p.params, value: v }, zones);
        if (d) ex[d.allDay ? 'd' + d.wall : toUtc(d, zones)] = true;
      });
    });
    var rangeEndWall = rangeEnd + 14 * 60 * MIN + DAY;
    var starts = (!isOverride && ev.props.RRULE) ? expand(ds.wall, parseRrule(ev.props.RRULE.value), rangeEndWall) : [ds.wall];
    starts.forEach(function (wall) {
      var inst = { allDay: ds.allDay, wall: wall, tzid: ds.tzid };
      var key = ds.allDay ? 'd' + wall : toUtc(inst, zones);
      if (ex[key]) return;
      if (!isOverride && overrides[uid] && overrides[uid][key]) return;
      if (ds.allDay) {
        var s = wall - 120 * MIN; // all-day events block the whole SAST day(s)
        add(s, s + length);
      } else {
        var su = toUtc(inst, zones);
        add(su, su + length);
      }
    });
  });
  busy.sort(function (a, b) { return a.start - b.start; });
  return busy;
}
