/* Emails. They go out from the account that owns the script (louisjjnienaber@gmail.com for now,
   brief O2), with the sender name "Winona Thompson" and replies to winona@winonathompson.com.
   A consumer Gmail account can send to about 100 recipients a day. */

function webappUrl(c) {
  if (c.webappUrl) return c.webappUrl;
  try { return ScriptApp.getService().getUrl(); } catch (e) { return ''; }
}

function sendBookingEmails(c, b, ics) {
  var when = formatSast(b.start, c.offsetMin);
  var att = function () { return Utilities.newBlob(ics, 'text/calendar; charset=UTF-8; method=REQUEST', 'invite.ics'); };
  var where = c.location ? 'Where: ' + c.location + '\n' : '';
  var client = [
    'Hi ' + b.name + ',',
    '',
    'Your consultation with Winona Thompson is booked.',
    '',
    'When: ' + when + ' (' + c.slotMin + ' minutes)',
    'Topic: ' + b.topic,
    where + 'Booking reference: ' + b.id,
    '',
    'The calendar invite is attached. To reschedule or cancel, reply to this email or send a WhatsApp message to ' + c.phone + '.',
    '',
    'Winona Thompson',
    c.siteUrl,
    '',
    'How we use your details: ' + c.privacyUrl
  ].join('\n');
  MailApp.sendEmail({ to: b.email, subject: 'Booked: consultation with Winona Thompson, ' + when, body: client,
    name: c.senderName, replyTo: c.replyTo, attachments: [att()] });

  var winona = [
    'New booking from the website.',
    '',
    'When: ' + when + ' (' + c.slotMin + ' minutes)',
    'Topic: ' + b.topic,
    'Name: ' + b.name,
    'Email: ' + b.email,
    'Phone: ' + (b.phone || '-'),
    'Message: ' + (b.message || '-'),
    'Reference: ' + b.id,
    b.eventId ? 'It is on your Google Calendar.' : (c.calendarSource === 'google' ? 'It could NOT be added to your Google Calendar: please add it by hand.' : 'Open the attached invite to add it to your calendar.'),
    '',
    'Reply to this email to answer the client.'
  ].join('\n');
  MailApp.sendEmail({ to: c.notifyEmail, subject: 'New booking: ' + b.name + ', ' + when, body: winona,
    name: 'Website bookings', replyTo: b.email, attachments: [att()] });
}

function sendContactEmail(c, d) {
  var body = [
    'New message from the website contact form.',
    '',
    'Name: ' + d.name,
    'Email: ' + d.email,
    'Phone: ' + (d.phone || '-'),
    'Help with: ' + (d.topic || '-'),
    '',
    d.message || '-',
    '',
    'Reply to this email to answer.'
  ].join('\n');
  MailApp.sendEmail({ to: c.notifyEmail, subject: 'Website enquiry: ' + (d.topic || 'message') + ' from ' + d.name, body: body,
    name: 'Website contact form', replyTo: d.email });
}

function sendConfirmEmail(c, email, token) {
  var base = webappUrl(c);
  var body = [
    'Hi,',
    '',
    'Please confirm that you would like to receive emails from Winona Thompson:',
    base + '?action=confirm&token=' + encodeURIComponent(token),
    '',
    'If you did not ask for this, ignore this email and you will not be subscribed.',
    '',
    'Unsubscribe at any time: ' + base + '?action=unsubscribe&token=' + encodeURIComponent(token),
    'How we use your details: ' + c.privacyUrl
  ].join('\n');
  MailApp.sendEmail({ to: email, subject: 'Please confirm your subscription', body: body, name: c.senderName, replyTo: c.replyTo });
}
