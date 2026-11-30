/* Slot generation: working windows minus busy calendar blocks minus existing bookings.
   Pure functions (no Apps Script services), so test/slots.test.js can run them in Node. */

function overlaps(aStart, aEnd, bStart, bEnd) { return aStart < bEnd && bStart < aEnd; }

/* c: cfg(); fromP: {y,m,d}; days: number of days; nowMs; busy and booked: [{start, end}] in ms.
   Returns [{start, end}] in ms, sorted. */
function generateSlots(c, fromP, days, nowMs, busy, booked) {
  var out = [];
  var earliest = nowMs + c.noticeMin * MIN;
  var todayP = localParts(nowMs, c.offsetMin);
  var lastDay = fromLocal(todayP.y, todayP.m, todayP.d, 0, c.offsetMin) + (c.horizonDays + 1) * DAY;
  var buf = c.bufferMin * MIN;
  var blocks = (busy || []).concat(booked || []);
  for (var i = 0; i < days; i++) {
    var p = addDays(fromP, i);
    var dayStart = fromLocal(p.y, p.m, p.d, 0, c.offsetMin);
    if (dayStart >= lastDay) break;
    if (c.workDays.indexOf(p.wd) < 0 || isHoliday(p, c.extraHolidays)) continue;
    c.windows.forEach(function (w) {
      for (var t = w[0]; t + c.slotMin <= w[1]; t += c.slotMin + c.bufferMin) {
        var s = fromLocal(p.y, p.m, p.d, t, c.offsetMin), e = s + c.slotMin * MIN;
        if (s < earliest) continue;
        var clash = blocks.some(function (b) { return overlaps(s - buf, e + buf, b.start, b.end); });
        if (!clash) out.push({ start: s, end: e });
      }
    });
  }
  out.sort(function (a, b) { return a.start - b.start; });
  return out;
}
