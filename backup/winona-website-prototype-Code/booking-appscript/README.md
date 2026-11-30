# Advice-site backend (Google Apps Script)

One Apps Script web app for winonathompson.com (brief, sections 6 and 7):

| Form | What it does | Sheet tab |
|---|---|---|
| Contact (`contact.html`) | Emails winona@winonathompson.com (reply goes to the client) | `contacts` |
| Newsletter and checklist (`index.html`, `insights.html`) | Double opt-in: stored as `pending`, confirmed by the link in the email (POPIA s69) | `newsletter` |
| Booking (`contact.html`) | Offers Winona's real free times, books one under a lock, emails an `.ics` invite to Winona and the client | `bookings` |

Every request is validated on the server: honeypot, POPIA consent, email format, lengths, topic list,
and a rate limit per email address (5 an hour) and for the whole app (30 a minute). Apps Script
doesn't expose the visitor's IP address, so there is no per-IP limit. Values that start with
`= + - @` are stored as text, so nobody can plant a formula in the Sheet.

**Never put a secret in this folder or anywhere in the repo (it is public):** the calendar ID, the
ICS feed URL and the Sheet ID go in Script Properties only.

## Set up (Louis, once)

Owner for now: louisjjnienaber@gmail.com (brief, O2). Emails go out from that account with the
sender name "Winona Thompson" and replies to winona@winonathompson.com.

1. Create a Google Sheet called "winonathompson.com forms". Share it only with Winona and Louis's
   team. Copy its ID from the URL.
2. Create the script and push this code:
   ```bash
   npm install -g @google/clasp
   clasp login
   clasp create --type webapp --title "winonathompson.com forms" --rootDir src
   clasp push
   ```
   `clasp create` writes `.clasp.json`, which git ignores. `.clasp.json.example` shows its shape.
3. In the Apps Script editor: Project Settings → Script Properties. Add at least `SHEET_ID`.
   The full list, with defaults, is at the top of `src/config.js`.
4. Deploy → New deployment → Web app. Execute as: **Me**. Who has access: **Anyone**.
   Authorise the scopes (Sheets, send mail, external requests for the ICS feed, Calendar).
5. Copy the `/exec` URL into the site build: `APPS_SCRIPT_URL=https://script.google.com/macros/s/…/exec`
   (see `improved/build/README.md`). The URL is public by design: it is in every page that has a form.
   A new deployment ID means a new URL, so prefer "Manage deployments → Edit → New version".

## Turning on booking (needs Winona, O1)

Booking stays off (`BOOKING_ENABLED=false`) until Winona confirms her hours. While it is off, the
contact page shows WhatsApp, phone and email instead of the time picker.

| Script Property | Example | Winona confirms |
|---|---|---|
| `WORK_DAYS` | `1,2,3,4,5` (Mon = 1) | which days |
| `WORK_HOURS` | `09:00-12:30,13:30-17:00` | bookable hours |
| `SLOT_MINUTES` | `60` | meeting length |
| `BUFFER_MINUTES` | `15` | gap around meetings |
| `MIN_NOTICE_HOURS` | `24` | notice |
| `HORIZON_DAYS` | `28` | how far ahead |
| `MEETING_TYPE`, `MEETING_LOCATION` | `Online (link by email)` | how and where you meet |
| `EXTRA_HOLIDAYS` | `2027-01-02` | days off on top of the public holidays |

South African public holidays (Public Holidays Act, including the Monday after a Sunday holiday)
are skipped automatically.

**Calendar source** (`CALENDAR_SOURCE`):
- `google`: Winona shares her calendar with louisjjnienaber@gmail.com ("See all event details" for
  free/busy, or "Make changes to events" so bookings also appear on her calendar). Set
  `CALENDAR_ID` to her calendar's ID (usually her Gmail address). Advanced Service "Calendar"
  is already enabled in `appsscript.json`.
- `ics`: for Outlook / Microsoft 365 / iCloud. Winona publishes her calendar and gives Louis the
  secret ICS link. Put it in `ICS_URL`. The feed is cached for 5 minutes and re-read when someone
  books, but Outlook can take minutes to hours to update it, so Sheet bookings are always checked too.
- `none`: working hours and existing bookings only (testing).

Then set `BOOKING_ENABLED=true`.

## API

| Request | Reply |
|---|---|
| `GET ?action=slots&from=YYYY-MM-DD&days=14` | `{ ok, status, enabled, tz:"Africa/Johannesburg", slotMinutes, topics, slots:[{start,end}] }` (UTC ISO times) |
| `POST` `Content-Type: text/plain`, body `{"type":"booking", topic, start, name, email, phone, message, consent, hp}` | `{ ok:true, bookingId, start, end, when }`, or `status` 400 / 409 (`slot_taken`, with fresh `slots`) / 429 / 503 |
| `POST` `{"type":"contact", name, email, phone, topic, message, consent, hp}` | `{ ok:true }` |
| `POST` `{"type":"newsletter", email, consent, source, hp}` | `{ ok:true, pending:true }` |
| `GET ?action=confirm&token=…` / `?action=unsubscribe&token=…` | HTML page |

Apps Script can't set HTTP status codes, so the status is in the JSON. `text/plain` avoids a CORS
preflight. A form posted without JavaScript (`mode=html`) gets a short HTML page back.

## Tests

```bash
cd booking-appscript
npm test
```

`test/harness.js` runs the real source files in a Node `vm` with in-memory Sheets, Cache, Lock,
Mail and Calendar services. 22 tests cover the brief's acceptance criteria: a busy 10:00–11:00 block
offers no overlapping slot; two posts for one slot give 1 booking and 1 × 409; the honeypot and
missing consent are refused; the invite is valid RFC 5545 (CRLF, 75-octet folding, escaping,
`METHOD:REQUEST`, UTC times, a 1-hour alarm). It also covers ICS feeds (time zones with daylight
saving, weekly/monthly recurrences, EXDATE, moved instances, free and cancelled events).

Still to check by hand before launch (see `docs/qa/mobile-checklist.md`): that the invite opens as an
event in Gmail, Outlook and Apple Calendar at the right SAST time.

## Cancellations (v1)

The email says "reply to reschedule"; Winona changes it by hand and sets the row's `status` to
`cancelled`, which frees the slot. `buildIcs({method:'CANCEL', sequence:1, …})` already builds a
cancellation for a v2 signed link.

## Retention (POPIA, O9)

The privacy policy says 5 years for transaction records. Winona still has to decide how long to
keep enquiries, bookings and newsletter sign-ups that never become clients. TODO(Winona).
