/* The Sheet: tabs `bookings`, `contacts` and `newsletter` (brief, section 6). Only Winona and
   Louis's team should have access to it (POPIA). */

var TABS = {
  bookings: ['booking_id', 'created_utc', 'start_utc', 'end_utc', 'start_sast', 'topic', 'name', 'email', 'phone', 'message', 'status', 'calendar_event_id', 'consent'],
  contacts: ['created_utc', 'name', 'email', 'phone', 'topic', 'message', 'source', 'consent'],
  newsletter: ['email', 'status', 'token', 'source', 'created_utc', 'confirmed_utc', 'unsubscribed_utc', 'consent']
};

function sheet(c, name) {
  if (!c.sheetId) throw new Error('SHEET_ID is not set in Script Properties');
  var ss = SpreadsheetApp.openById(c.sheetId);
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(TABS[name]);
    sh.setFrozenRows(1);
  }
  return sh;
}

function rows(c, name) {
  var values = sheet(c, name).getDataRange().getValues();
  var head = values.shift() || TABS[name];
  return values.map(function (r, i) {
    var o = { _row: i + 2 };
    head.forEach(function (h, j) { o[h] = r[j]; });
    return o;
  });
}

function append(c, name, obj) {
  sheet(c, name).appendRow(TABS[name].map(function (h) { return cell(obj[h]); }));
}

function setCells(c, name, rowNum, obj) {
  var sh = sheet(c, name);
  TABS[name].forEach(function (h, j) { if (obj[h] !== undefined) sh.getRange(rowNum, j + 1).setValue(cell(obj[h])); });
}

/* confirmed bookings that overlap [from, to], as busy blocks */
function bookedBlocks(c, from, to) {
  return rows(c, 'bookings').filter(function (r) { return r.status === 'confirmed'; }).map(function (r) {
    return { start: Date.parse(r.start_utc), end: Date.parse(r.end_utc) };
  }).filter(function (b) { return isFinite(b.start) && b.end > from && b.start < to; });
}
