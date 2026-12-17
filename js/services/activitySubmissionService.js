/**
 * Student Activities Google Sheet Submission Service.
 *
 * Posts validated student details and the 3 Adobe Express activity links
 * to the deployed Google Apps Script Web App (/exec) URL configured in
 * `config.student.activityProgram.submissionEndpoint`.
 *
 * Uses `text/plain;charset=utf-8` so Google Apps Script accepts cross-origin
 * POST requests cleanly without a CORS preflight OPTIONS failure.
 */

const submittedSignatures = new Set();

function makeSignature(payload) {
  return [
    payload.studentName,
    payload.schoolName,
    payload.grade,
    payload.section,
    payload.activity1Link,
    payload.activity2Link,
    payload.activity3Link,
  ].map((v) => String(v || '').trim().toLowerCase()).join('|');
}

export async function submitActivityResponse(endpoint, payload) {
  const url = String(endpoint || '').trim();
  if (!url) {
    return { status: 'skipped', reason: 'no_endpoint' };
  }

  const sig = makeSignature(payload);
  if (submittedSignatures.has(sig)) {
    return { status: 'duplicate_skipped' };
  }

  const body = JSON.stringify({
    studentName: String(payload.studentName || '').trim(),
    schoolName: String(payload.schoolName || '').trim(),
    grade: String(payload.grade || '').trim(),
    section: String(payload.section || '').trim(),
    activity1Link: String(payload.activity1Link || '').trim(),
    activity2Link: String(payload.activity2Link || '').trim(),
    activity3Link: String(payload.activity3Link || '').trim(),
    consent: Boolean(payload.consent),
    certificateId: String(payload.certificateId || '').trim(),
  });

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body,
      redirect: 'follow',
    });

    if (res.ok) {
      let json = null;
      try {
        json = await res.json();
      } catch {
        // Non-JSON redirect response still succeeded
      }
      if (json && json.ok === false) {
        return { status: 'error', error: json.error || 'Sheet rejected submission.' };
      }
      submittedSignatures.add(sig);
      return { status: 'saved', data: json };
    }
  } catch {
    // Retry with no-cors fallback for strict browser/Apps Script redirect combinations
  }

  try {
    await fetch(url, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body,
      keepalive: true,
    });
    submittedSignatures.add(sig);
    return { status: 'saved_opaque' };
  } catch (err) {
    return { status: 'error', error: err?.message || 'Network error while saving response.' };
  }
}
