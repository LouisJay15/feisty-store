/* Loads the Apps Script source files into a Node vm context with in-memory stand-ins for the
   Google services they use, so the real code runs unchanged in tests. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const SRC = path.join(__dirname, '..', 'src');

function makeSheets() {
  const books = {};
  function makeSheet(name) {
    const data = [];
    const sh = {
      name, data,
      appendRow(r) { data.push(r.slice()); },
      setFrozenRows() {},
      getDataRange() { return { getValues: () => data.map((r) => r.slice()) }; },
      getRange(row, col) { return { setValue(v) { while (data.length < row) data.push([]); data[row - 1][col - 1] = v; } }; }
    };
    return sh;
  }
  return {
    books,
    SpreadsheetApp: {
      openById(id) {
        if (!books[id]) books[id] = {};
        const tabs = books[id];
        return {
          getSheetByName: (n) => tabs[n] || null,
          insertSheet: (n) => (tabs[n] = makeSheet(n))
        };
      },
      flush() {}
    }
  };
}

function load(opts = {}) {
  const props = Object.assign({ SHEET_ID: 'sheet-1', BOOKING_ENABLED: 'true', BUFFER_MINUTES: '0', CALENDAR_SOURCE: 'none' }, opts.props || {});
  const cache = new Map();
  const mail = [];
  const events = [];
  const sheets = makeSheets();
  const lockState = { held: !!opts.lockHeld, waits: 0 };
  const ctx = {
    console: { log() {}, error() {}, warn() {} },
    Date: opts.now ? fixedDate(opts.now) : Date,
    PropertiesService: { getScriptProperties: () => ({ getProperties: () => props, getProperty: (k) => props[k] }) },
    CacheService: { getScriptCache: () => ({ get: (k) => (cache.has(k) ? cache.get(k) : null), put: (k, v) => cache.set(k, String(v)) }) },
    LockService: {
      getScriptLock: () => ({
        waitLock() { lockState.waits++; if (lockState.held) throw new Error('Lock timeout'); lockState.held = true; },
        releaseLock() { lockState.held = false; }
      })
    },
    SpreadsheetApp: sheets.SpreadsheetApp,
    MailApp: { sendEmail: (o) => mail.push(o) },
    CalendarApp: {
      getCalendarById: () => ({
        createEvent(title, s, e, o) { if (opts.calendarFails) throw new Error('no access'); const ev = { title, start: s, end: e, opts: o, id: 'gcal-' + (events.length + 1) + '@google.com' }; events.push(ev); return { getId: () => ev.id }; }
      })
    },
    Calendar: { Freebusy: { query: (req) => ({ calendars: { [props.CALENDAR_ID]: { busy: (opts.googleBusy || []) } } }) } },
    UrlFetchApp: { fetch: () => ({ getResponseCode: () => (opts.icsStatus || 200), getContentText: () => opts.ics || '' }) },
    ScriptApp: { getService: () => ({ getUrl: () => 'https://script.google.com/macros/s/TEST/exec' }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (s) => ({ content: s, setMimeType() { return this; }, getContent() { return s; } }) },
    HtmlService: { createHtmlOutput: (h) => ({ html: h, setTitle() { return this; }, getContent() { return h; } }) },
    Utilities: {
      getUuid: () => crypto.randomUUID(),
      newBlob: (data, type, name) => ({ data, type, name, getDataAsString: () => data }),
      DigestAlgorithm: { SHA_256: 'sha256' },
      computeDigest: (alg, s) => Array.from(crypto.createHash('sha256').update(s).digest()),
      base64EncodeWebSafe: (bytes) => Buffer.from(bytes).toString('base64url'),
      formatDate: (d, tz, fmt) => {
        if (fmt !== 'Z') throw new Error('mock supports Z only');
        const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'longOffset' }).formatToParts(d);
        const off = (parts.find((p) => p.type === 'timeZoneName') || {}).value || 'GMT';
        const m = off.match(/GMT([+-])(\d{2}):(\d{2})/);
        return m ? m[1] + m[2] + m[3] : '+0000';
      }
    }
  };
  vm.createContext(ctx);
  for (const f of fs.readdirSync(SRC).filter((f) => f.endsWith('.js')).sort()) {
    vm.runInContext(fs.readFileSync(path.join(SRC, f), 'utf8'), ctx, { filename: f });
  }
  ctx._ = { props, cache, mail, events, sheets, lockState };
  return ctx;
}

/* a Date whose now() is fixed, so tests do not depend on the clock */
function fixedDate(nowMs) {
  const RealDate = Date;
  function D(...a) { return a.length ? new RealDate(...a) : new RealDate(nowMs); }
  D.now = () => nowMs;
  D.UTC = RealDate.UTC;
  D.parse = RealDate.parse;
  D.prototype = RealDate.prototype;
  return D;
}

function post(ctx, body) {
  return JSON.parse(ctx.doPost({ postData: { type: 'text/plain', contents: JSON.stringify(body) }, parameter: {} }).getContent());
}

function get(ctx, params) {
  const out = ctx.doGet({ parameter: params });
  return out.html !== undefined ? out.html : JSON.parse(out.getContent());
}

module.exports = { load, post, get };
