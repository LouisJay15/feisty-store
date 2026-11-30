/* Configuration for the advice-site backend (contact form, newsletter, booking).
   Every value can be overridden in Apps Script: Project Settings → Script Properties.
   Values marked TODO(Winona) are examples until Winona confirms them (brief, section 6).
   SECRETS: CALENDAR_ID, ICS_URL and SHEET_ID live in Script Properties ONLY, never in this file
   or anywhere else in the repo (the repo is public). */

var DEFAULTS = {
  // Booking is off until Winona confirms her hours. While off, the site shows WhatsApp and email instead.
  BOOKING_ENABLED: 'false',
  TIMEZONE: 'Africa/Johannesburg',          // South Africa has no daylight saving: UTC+2 all year
  TZ_OFFSET_MINUTES: '120',
  WORK_DAYS: '1,2,3,4,5',                   // TODO(Winona): ISO weekdays, Monday = 1
  WORK_HOURS: '09:00-17:00',                // TODO(Winona): one or more windows, e.g. "09:00-12:30,13:30-17:00"
  SLOT_MINUTES: '60',                       // TODO(Winona)
  BUFFER_MINUTES: '15',                     // TODO(Winona): gap kept free before and after every meeting
  MIN_NOTICE_HOURS: '24',                   // TODO(Winona)
  HORIZON_DAYS: '28',                       // TODO(Winona): how far ahead people can book
  MEETING_TYPE: '',                         // TODO(Winona): e.g. online, phone or office
  MEETING_LOCATION: '',                     // TODO(Winona): address or "Online: link sent by email"
  TOPICS: 'My personal finances|My business|Not sure yet',
  EXTRA_HOLIDAYS: '',                       // dates declared by the President on top of the Public Holidays Act, YYYY-MM-DD,YYYY-MM-DD
  CALENDAR_SOURCE: 'none',                  // 'google' (Freebusy + create event), 'ics' (secret feed URL) or 'none'
  CALENDAR_ID: '',                          // Script Property only
  ICS_URL: '',                              // Script Property only: it exposes Winona's calendar
  ICS_CACHE_SECONDS: '300',
  SHEET_ID: '',                             // Script Property only
  NOTIFY_EMAIL: 'winona@winonathompson.com',
  REPLY_TO: 'winona@winonathompson.com',
  ORGANIZER_EMAIL: 'winona@winonathompson.com',
  SENDER_NAME: 'Winona Thompson',
  ADVICE_PHONE: '083 200 2648',
  SITE_URL: 'https://winonathompson.com/',
  PRIVACY_URL: 'https://winonathompson.com/privacy.html',
  WEBAPP_URL: '',                           // optional override for links in emails; defaults to this deployment's /exec URL
  RATE_PER_EMAIL_PER_HOUR: '5',
  RATE_GLOBAL_PER_MINUTE: '30',
  LOCK_WAIT_MS: '20000'
};

function cfg() {
  var props = {};
  try { props = PropertiesService.getScriptProperties().getProperties() || {}; } catch (e) { props = {}; }
  var c = {};
  for (var k in DEFAULTS) c[k] = (props[k] !== undefined && props[k] !== '') ? String(props[k]) : DEFAULTS[k];
  return {
    raw: c,
    enabled: c.BOOKING_ENABLED === 'true',
    tz: c.TIMEZONE,
    offsetMin: parseInt(c.TZ_OFFSET_MINUTES, 10),
    workDays: c.WORK_DAYS.split(',').map(function (d) { return parseInt(d, 10); }).filter(function (d) { return d >= 1 && d <= 7; }),
    windows: parseWindows(c.WORK_HOURS),
    slotMin: parseInt(c.SLOT_MINUTES, 10),
    bufferMin: parseInt(c.BUFFER_MINUTES, 10),
    noticeMin: Math.round(parseFloat(c.MIN_NOTICE_HOURS) * 60),
    horizonDays: parseInt(c.HORIZON_DAYS, 10),
    meetingType: c.MEETING_TYPE,
    location: c.MEETING_LOCATION || c.MEETING_TYPE,
    topics: c.TOPICS.split('|').map(function (t) { return t.trim(); }).filter(String),
    extraHolidays: c.EXTRA_HOLIDAYS.split(',').map(function (d) { return d.trim(); }).filter(String),
    calendarSource: c.CALENDAR_SOURCE,
    calendarId: c.CALENDAR_ID,
    icsUrl: c.ICS_URL,
    icsCacheSeconds: parseInt(c.ICS_CACHE_SECONDS, 10),
    sheetId: c.SHEET_ID,
    notifyEmail: c.NOTIFY_EMAIL,
    replyTo: c.REPLY_TO,
    organizer: c.ORGANIZER_EMAIL,
    senderName: c.SENDER_NAME,
    phone: c.ADVICE_PHONE,
    siteUrl: c.SITE_URL,
    privacyUrl: c.PRIVACY_URL,
    webappUrl: c.WEBAPP_URL,
    ratePerEmail: parseInt(c.RATE_PER_EMAIL_PER_HOUR, 10),
    rateGlobal: parseInt(c.RATE_GLOBAL_PER_MINUTE, 10),
    lockWaitMs: parseInt(c.LOCK_WAIT_MS, 10)
  };
}

/* "09:00-12:30,13:30-17:00" -> [[540, 750], [810, 1020]] (minutes after local midnight) */
function parseWindows(s) {
  return String(s).split(',').map(function (w) {
    var m = w.trim().match(/^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    var a = +m[1] * 60 + +m[2], b = +m[3] * 60 + +m[4];
    return b > a ? [a, b] : null;
  }).filter(Boolean);
}
