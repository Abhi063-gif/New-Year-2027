/**
 * Best Property Agent: New Year 2027 wishes
 * Receives each finished wish, adds it as one row in the Google Sheet
 * this script is attached to, and emails the sender the copy they asked for.
 * Setup: docs/GOOGLE-SHEETS-SETUP.md
 *
 * The script belongs to the sheet, so no spreadsheet ID, password or key appears here or on the website.
 */

// The public address of the site, with no slash at the end. The emailed copy links to the wish here.
// Leave it empty and no emails are sent; everything else still works.
var SITE_URL = '';

var CAMPAIGN = 'New Year 2027';
var SHEET_NAME = 'Wishes';
var HEADINGS = ['Timestamp', 'Sender Name', 'Receiver Name', 'Sender Email', 'Personalised Message', 'Campaign Source', 'Asked To Be Contacted'];

var MIN_FILL_MS = 2500;       // people take longer than this to fill in the form, simple bots do not
var MAX_PER_EMAIL_HOUR = 12;  // cards one email address can create in an hour
var MAX_PER_MINUTE = 60;      // cards from everyone together in a minute
var MAX_COPIES = 5;           // copies emailed to one address in six hours

var NAME = /^[\p{L}\p{M}][\p{L}\p{M}\p{N}\u200c\u200d .,'’&()-]*$/u;
var EMAIL = /^[a-z0-9][a-z0-9._%+'-]*@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$/i;
var LINK = /https?:|www\.|\/\/|\b[a-z0-9-]+\.(?:com|net|org|au|io|co|me|info|biz|ru|cn|xyz|top|link|ly|app|site|online|shop)\b/i;
var INVISIBLE = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;

function doPost(e) {
  var data;
  try {
    var body = (e && e.postData && e.postData.contents) || '';
    if (!body || body.length > 9000) return reply({ ok: false, error: 'invalid' });
    data = JSON.parse(body);
  } catch (err) {
    return reply({ ok: false, error: 'invalid' });
  }
  if (!data || typeof data !== 'object') return reply({ ok: false, error: 'invalid' });

  // "website" is hidden from people, so only bots fill it in.
  if (data.website || !(Number(data.elapsed) >= MIN_FILL_MS)) return reply({ ok: false, error: 'rejected' });

  var id = String(data.id || '');
  if (!/^[a-f0-9-]{32,36}$/i.test(id)) return reply({ ok: false, error: 'invalid' });
  var sender = clean(data.sender), receiver = clean(data.receiver);
  var email = clean(data.email).toLowerCase(), message = clean(data.message);

  if (!sender || sender.length > 40 || !NAME.test(sender) || LINK.test(sender)) return reply({ ok: false, error: 'invalid', field: 'sender' });
  if (!receiver || receiver.length > 40 || !NAME.test(receiver) || LINK.test(receiver)) return reply({ ok: false, error: 'invalid', field: 'receiver' });
  if (email.length > 254 || email.indexOf('..') > -1 || !EMAIL.test(email)) return reply({ ok: false, error: 'invalid', field: 'email' });
  if (message.length > 400 || LINK.test(message)) return reply({ ok: false, error: 'invalid', field: 'message' });
  var contact = data.contact === true; // only ever a ticked box, never assumed

  // One at a time, so two people submitting together cannot overwrite each other.
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return reply({ ok: false, error: 'busy' });
  try {
    var cache = CacheService.getScriptCache();
    // A retry or double click carries the same id: confirm it without adding a second row.
    var before = cache.get('id:' + id);
    if (before) return reply({ ok: true, saved: true, id: id, duplicate: true, emailed: before === 'emailed' });

    var minuteKey = 'min:' + Math.floor(Date.now() / 60000), emailKey = 'em:' + email.slice(0, 200);
    var minute = Number(cache.get(minuteKey) || 0), byEmail = Number(cache.get(emailKey) || 0);
    if (minute >= MAX_PER_MINUTE || byEmail >= MAX_PER_EMAIL_HOUR) return reply({ ok: false, error: 'busy' });

    getSheet().appendRow([new Date(), safe(sender), safe(receiver), safe(email), safe(message || '(default message)'), CAMPAIGN, contact ? 'Yes' : 'No']);
    SpreadsheetApp.flush();

    cache.put('id:' + id, 'saved', 21600);
    cache.put(minuteKey, String(minute + 1), 120);
    cache.put(emailKey, String(byEmail + 1), 3600);

    var emailed = sendCopy(cache, email, sender, receiver, data.wish);
    if (emailed) cache.put('id:' + id, 'emailed', 21600);
    return reply({ ok: true, saved: true, id: id, emailed: emailed });
  } catch (err) {
    console.error(err);
    return reply({ ok: false, error: 'failed' });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Emails the sender a link to their own wish. It carries no advertising and no message text, and it can only ever
 * link to SITE_URL with a wish that passes isWish(), so nobody can use this to send other links or words.
 */
function sendCopy(cache, email, sender, receiver, wish) {
  if (!SITE_URL || !isWish(wish, sender, receiver)) return false;
  try {
    var key = 'cp:' + email.slice(0, 200), sent = Number(cache.get(key) || 0);
    if (sent >= MAX_COPIES || MailApp.getRemainingDailyQuota() < 1) return false;
    MailApp.sendEmail({
      to: email,
      name: 'Best Property Agent',
      subject: 'Your New Year wish for ' + receiver,
      body: 'Hi ' + sender + ',\n\nHere is the New Year wish you made for ' + receiver + '. Open it or send it again from this link:\n\n' + SITE_URL + '/#w=' + wish +
        '\n\nHappy New Year from all of us at Best Property Agent.\n\nYou got this email because this address was entered when the wish was made. We won\'t add you to a mailing list. If it wasn\'t you, you can ignore it.'
    });
    cache.put(key, String(sent + 1), 21600);
    return true;
  } catch (err) {
    console.error(err); // the wish is already saved, so a failed email never loses it
    return false;
  }
}

/** The part of the link after #w= holds the whole wish. It must decode to plain, link-free text with the same two names. */
function isWish(wish, sender, receiver) {
  if (typeof wish !== 'string' || !/^[A-Za-z0-9_-]{8,6000}$/.test(wish)) return false;
  try {
    var parts = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(wish + '==='.slice((wish.length + 3) % 4))).getDataAsString('UTF-8'));
    if (!Array.isArray(parts) || parts.length !== 12 || parts[0] !== 2 || clean(parts[1]) !== receiver || clean(parts[2]) !== sender) return false;
    return parts.slice(1).every(function (part) { return typeof part === 'string' && part.length <= 400 && !LINK.test(part); });
  } catch (err) {
    return false;
  }
}

/** Open the web app link in a browser to check that it is running. */
function doGet() {
  return reply({ ok: true, message: 'The New Year 2027 wish list is connected.' });
}

/** Run this once from the editor to create the tab with its headings. */
function setup() {
  getSheet();
}

function getSheet() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADINGS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function clean(value) {
  return String(value == null ? '' : value).normalize('NFC').replace(/\r\n?/g, '\n').replace(INVISIBLE, '').trim();
}

/** Stop a cell from ever being read as a formula. */
function safe(text) {
  return /^[=+\-@\t]/.test(text) ? "'" + text : text;
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
