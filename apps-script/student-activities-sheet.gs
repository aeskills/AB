/**
 * ============================================================================
 *  Aditya Birla X Adobe Express for Education
 *  Student Activities — Google Sheets Apps Script Backend
 * ============================================================================
 *
 *  SETUP INSTRUCTIONS (2 minutes):
 *  1. Sign in to Chrome with the Google account where you want the sheet.
 *  2. Create a new Google Sheet (https://sheets.new) and name it, e.g.:
 *     "Aditya Birla X Adobe Express — Student Activities Responses"
 *  3. In the Google Sheet menu, click: Extensions -> Apps Script.
 *  4. Delete any existing code in Code.gs and paste this entire script.
 *  5. Click Save (Ctrl+S).
 *  6. (Optional) Select "setupSheet" from the top function dropdown and click
 *     "Run" once to pre-create and style the header row immediately.
 *  7. Click: Deploy -> New deployment -> Select type: Web app.
 *     - Description: Aditya Birla Student Activities v1
 *     - Execute as: Me
 *     - Who has access: Anyone
 *     - Click Deploy -> Authorize access -> Copy the Web App URL (ends with /exec).
 *  8. Paste that /exec URL into `ADITYA_BIRLA_SUBMISSION_SHEET_URL` in:
 *     config/tenants/sample.js
 * ============================================================================
 */

var SHEET_NAME = 'Responses';
var TIMEZONE = 'Asia/Kolkata';

var HEADERS = [
  'Timestamp',
  'Name of the Student',
  'Name of the School (Aditya Birla campus)',
  'Class',
  'Section',
  'Activity 1: Comic Strip Link',
  'Activity 2: Generated Image Link',
  'Activity 3: Animated Character Link',
  'Consent Agreed',
  'Certificate ID',
];

var ALLOWED_LINK_PREFIXES = [
  'https://go.adobe.com/',
  'https://new.express.adobe.com/',
  'https://express.adobe.com/',
];

/**
 * Run once (or called automatically on first POST) to create & format the sheet.
 */
function setupSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    var headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange
      .setBackground('#991010')
      .setFontColor('#FFFFFF')
      .setFontWeight('bold')
      .setVerticalAlignment('middle');
    sheet.setRowHeight(1, 34);
    sheet.setFrozenRows(1);

    var widths = [175, 220, 280, 110, 95, 310, 310, 310, 125, 190];
    for (var i = 0; i < widths.length; i++) {
      sheet.setColumnWidth(i + 1, widths[i]);
    }
  }

  return sheet;
}

function isValidAdobeLink_(url) {
  var str = String(url || '').trim();
  if (!str) return false;
  var lower = str.toLowerCase();
  for (var i = 0; i < ALLOWED_LINK_PREFIXES.length; i++) {
    var prefix = ALLOWED_LINK_PREFIXES[i];
    if (lower.indexOf(prefix) === 0 && str.length > prefix.length) {
      return true;
    }
  }
  return false;
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Quick health check: open the deployed /exec URL in a browser to confirm it is live.
 */
function doGet() {
  return jsonResponse_({
    ok: true,
    service: 'Aditya Birla X Adobe Express — Student Activities Responses',
    sheetName: SHEET_NAME,
  });
}

/**
 * Receives student form + 3 validated activity links and appends one row with Timestamp first.
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);

    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var data = JSON.parse(raw);

    var studentName = String(data.studentName || '').trim();
    var schoolName = String(data.schoolName || '').trim();
    var grade = String(data.grade || '').trim();
    var section = String(data.section || '').trim(); // Optional
    var activity1Link = String(data.activity1Link || '').trim();
    var activity2Link = String(data.activity2Link || '').trim();
    var activity3Link = String(data.activity3Link || '').trim();
    var consent = Boolean(data.consent);
    var certificateId = String(data.certificateId || '').trim();

    if (!studentName || !schoolName || !grade || !consent) {
      return jsonResponse_({
        ok: false,
        error: 'Missing required fields: studentName, schoolName, grade, or consent.',
      });
    }

    if (
      !isValidAdobeLink_(activity1Link) ||
      !isValidAdobeLink_(activity2Link) ||
      !isValidAdobeLink_(activity3Link)
    ) {
      return jsonResponse_({
        ok: false,
        error: 'All three activity links must start with https://go.adobe.com/, https://new.express.adobe.com/, or https://express.adobe.com/.',
      });
    }

    var sheet = setupSheet();
    var timestamp = Utilities.formatDate(new Date(), TIMEZONE, 'dd-MMM-yyyy HH:mm:ss');

    sheet.appendRow([
      timestamp,
      studentName,
      schoolName,
      grade,
      section,
      activity1Link,
      activity2Link,
      activity3Link,
      'Yes',
      certificateId,
    ]);

    return jsonResponse_({
      ok: true,
      timestamp: timestamp,
      certificateId: certificateId,
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: String(err && err.message ? err.message : err),
    });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}
