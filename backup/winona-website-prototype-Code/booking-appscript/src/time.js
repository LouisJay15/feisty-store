/* Date helpers. South Africa keeps UTC+2 all year (no daylight saving), so local SAST time is a
   fixed offset from UTC. cfg().offsetMin holds it (120). */

var MIN = 60 * 1000;
var DAY = 24 * 60 * MIN;

/* local date parts of a UTC timestamp */
function localParts(ms, offsetMin) {
  var d = new Date(ms + offsetMin * MIN);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), hh: d.getUTCHours(), mm: d.getUTCMinutes(), wd: d.getUTCDay() === 0 ? 7 : d.getUTCDay() };
}

/* UTC timestamp of a local wall-clock time */
function fromLocal(y, m, d, minutes, offsetMin) {
  return Date.UTC(y, m - 1, d, 0, 0, 0) + (minutes - offsetMin) * MIN;
}

function pad2(n) { return (n < 10 ? '0' : '') + n; }

function ymd(p) { return p.y + '-' + pad2(p.m) + '-' + pad2(p.d); }

function parseYmd(s) {
  var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  var t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  var c = new Date(t);
  if (c.getUTCMonth() !== +m[2] - 1 || c.getUTCDate() !== +m[3]) return null;
  return { y: +m[1], m: +m[2], d: +m[3] };
}

function addDays(p, n) {
  var t = new Date(Date.UTC(p.y, p.m - 1, p.d) + n * DAY);
  var wd = t.getUTCDay();
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), wd: wd === 0 ? 7 : wd };
}

function isoUtc(ms) { return new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z'); }

/* "Tue 1 Dec 2026, 10:00 SAST" */
function formatSast(ms, offsetMin) {
  var p = localParts(ms, offsetMin);
  var days = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return days[p.wd] + ' ' + p.d + ' ' + months[p.m - 1] + ' ' + p.y + ', ' + pad2(p.hh) + ':' + pad2(p.mm) + ' SAST';
}

/* Easter Sunday (Gregorian, anonymous algorithm) */
function easter(y) {
  var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4,
    f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return { y: y, m: month, d: day };
}

/* South African public holidays (Public Holidays Act 36 of 1994): the 12 fixed and Easter-based
   days, plus the following Monday when one falls on a Sunday (section 2(1)). Days the President
   declares on top of these go in the EXTRA_HOLIDAYS Script Property. */
function saPublicHolidays(y) {
  var fixed = [[1, 1], [3, 21], [4, 27], [5, 1], [6, 16], [8, 9], [9, 24], [12, 16], [12, 25], [12, 26]];
  var e = easter(y);
  var days = fixed.map(function (md) { return { y: y, m: md[0], d: md[1] }; });
  days.push(addDays(e, -2)); // Good Friday
  days.push(addDays(e, 1));  // Family Day
  var out = {};
  days.forEach(function (p) {
    out[ymd(p)] = true;
    var wd = new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay();
    if (wd === 0) out[ymd(addDays(p, 1))] = true;
  });
  return out;
}

function isHoliday(p, extra) {
  var key = ymd(p);
  if (saPublicHolidays(p.y)[key]) return true;
  return (extra || []).indexOf(key) >= 0;
}
