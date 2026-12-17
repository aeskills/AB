/**
 * Adobe Express Link Validator & Participation Certificate Generator.
 *
 * Link validation strictly enforces the three official Adobe Express prefixes:
 *   - https://go.adobe.com/
 *   - https://new.express.adobe.com/
 *   - https://express.adobe.com/
 *
 * Certificate rendering is isolated in `generateCompletionCertificate`
 * so a custom background image / official certificate template can be dropped in cleanly.
 */

export const ALLOWED_ADOBE_EXPRESS_HOSTS = [
  'go.adobe.com',
  'new.express.adobe.com',
  'express.adobe.com',
];

export const ALLOWED_ADOBE_EXPRESS_PREFIXES = [
  'https://go.adobe.com/',
  'https://new.express.adobe.com/',
  'https://express.adobe.com/',
];

/**
 * Validate that a submitted activity URL starts with one of the three allowed
 * Adobe Express link prefixes (`https://go.adobe.com/`, `https://new.express.adobe.com/`,
 * or `https://express.adobe.com/`).
 */
export function validateAdobeExpressLink(raw) {
  const value = String(raw || '').trim();
  if (!value) {
    return {
      valid: false,
      error: 'Please paste your Adobe Express creation link first.',
    };
  }

  let candidate = value;
  if (!/^https?:\/\//i.test(candidate)) {
    if (/^(go\.adobe\.com|new\.express\.adobe\.com|express\.adobe\.com)(\/|\?|#|$)/i.test(candidate)) {
      candidate = `https://${candidate}`;
    } else {
      return {
        valid: false,
        error: 'Link must start with https://go.adobe.com/, https://new.express.adobe.com/, or https://express.adobe.com/.',
      };
    }
  }

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    return {
      valid: false,
      error: 'Please enter a valid link starting with https://go.adobe.com/, https://new.express.adobe.com/, or https://express.adobe.com/.',
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      valid: false,
      error: 'Link must start with https:// (https://go.adobe.com/, https://new.express.adobe.com/, or https://express.adobe.com/).',
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_ADOBE_EXPRESS_HOSTS.includes(host)) {
    return {
      valid: false,
      error: 'Only links starting with https://go.adobe.com/, https://new.express.adobe.com/, or https://express.adobe.com/ are accepted.',
    };
  }

  if ((!parsed.pathname || parsed.pathname === '/') && !parsed.search) {
    return {
      valid: false,
      error: 'Please paste your shared creation link (not just the homepage URL).',
    };
  }

  return { valid: true, url: parsed.href };
}

function buildCertificateId(studentName) {
  const initials = String(studentName || 'AB')
    .trim()
    .split(/\s+/)
    .map((p) => p[0] || '')
    .join('')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 3) || 'AB';
  const ts = Date.now().toString(36).toUpperCase().slice(-5);
  return `AB-PART-${initials}-${ts}`;
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text || '').split(/\s+/);
  let line = '';
  let currY = y;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, currY);
      line = words[i];
      currY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, currY);
    currY += lineHeight;
  }
  return currY;
}

function sanitizeFilenamePart(str) {
  return String(str || 'Student')
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'Student';
}

/**
 * Render an A4-landscape (1600x1130) Participation Certificate PNG on an offscreen canvas.
 * Returns `{ dataUrl, filename, certificateId, issueDate }`.
 */
export async function generateCompletionCertificate({
  studentName = '',
  schoolName = '',
  grade = '',
  section = '',
  brandTitle = 'Aditya Birla X Adobe Express for Education',
  programSubtitle = 'Student Activities — Digital Creativity with Adobe Express',
  certificateTitle = 'Certificate of Participation',
  completionStatement = 'has successfully participated in and completed all three Adobe Express for Education creative activities (Make a Comic Strip, Generate an Image, and Animate a Character) under the Aditya Birla X Adobe Express for Education initiative.',
} = {}) {
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }

  const width = 1600;
  const height = 1130;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // 1. Warm Ivory Parchment Base + Subtle Sunburst Radial Glow
  ctx.fillStyle = '#FAF9F6';
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width / 2, 230, 40, width / 2, 260, 620);
  glow.addColorStop(0, 'rgba(245, 211, 79, 0.22)');
  glow.addColorStop(0.6, 'rgba(246, 133, 41, 0.06)');
  glow.addColorStop(1, 'rgba(250, 249, 246, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // 2. Top & Bottom Heritage Maroon Structural Bars
  const topBar = ctx.createLinearGradient(0, 0, width, 0);
  topBar.addColorStop(0, '#740B0B');
  topBar.addColorStop(0.5, '#991010');
  topBar.addColorStop(1, '#B70F1B');
  ctx.fillStyle = topBar;
  ctx.fillRect(0, 0, width, 24);
  ctx.fillRect(0, height - 24, width, 24);

  // 3. Double Ornamental Border (Heritage Maroon + Fresh Gold)
  ctx.strokeStyle = '#991010';
  ctx.lineWidth = 5;
  ctx.strokeRect(48, 48, width - 96, height - 96);

  ctx.strokeStyle = '#F5D34F';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(64, 64, width - 128, height - 128);

  // Corner Gold Accents
  const corners = [
    [64, 64],
    [width - 64, 64],
    [64, height - 64],
    [width - 64, height - 64],
  ];
  ctx.fillStyle = '#991010';
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Top Brand Pill
  const pillW = 680;
  const pillH = 48;
  const pillX = (width - pillW) / 2;
  const pillY = 104;
  ctx.fillStyle = '#991010';
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 24);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FAF9F6';
  ctx.font = '700 22px "Plus Jakarta Sans", "Inter", sans-serif';
  ctx.fillText(brandTitle.toUpperCase(), width / 2, pillY + pillH / 2 + 1);

  // 5. Certificate Heading
  ctx.fillStyle = '#991010';
  ctx.font = '800 66px "Plus Jakarta Sans", Georgia, serif';
  ctx.fillText(certificateTitle, width / 2, 232);

  // Gold Decorative Divider
  const divGrad = ctx.createLinearGradient(width / 2 - 220, 0, width / 2 + 220, 0);
  divGrad.addColorStop(0, 'rgba(245, 211, 79, 0)');
  divGrad.addColorStop(0.5, '#F68529');
  divGrad.addColorStop(1, 'rgba(245, 211, 79, 0)');
  ctx.fillStyle = divGrad;
  ctx.fillRect(width / 2 - 220, 276, 440, 4);

  ctx.fillStyle = '#5C534E';
  ctx.font = '700 22px "Inter", sans-serif';
  ctx.fillText(programSubtitle, width / 2, 316);

  // 6. Presented To
  ctx.fillStyle = '#5C534E';
  ctx.font = '600 24px "Inter", sans-serif';
  ctx.fillText('This is proudly presented to', width / 2, 396);

  // 7. Student Name
  const cleanName = String(studentName || '').trim();
  const nameFontSize = cleanName.length > 28 ? 50 : 62;
  ctx.fillStyle = '#231F20';
  ctx.font = `800 ${nameFontSize}px "Plus Jakarta Sans", Georgia, serif`;
  ctx.fillText(cleanName, width / 2, 474);

  // Underline under Student Name
  const measuredW = Math.min(900, Math.max(420, ctx.measureText(cleanName).width + 80));
  ctx.fillStyle = '#F5D34F';
  ctx.fillRect((width - measuredW) / 2, 514, measuredW, 5);

  // 8. School & Grade Meta Line
  const classPart = [grade, section ? `Section ${section}` : ''].filter(Boolean).join(' • ');
  const metaLine = [schoolName, classPart].filter(Boolean).join('   |   ');
  ctx.fillStyle = '#B70F1B';
  ctx.font = '700 25px "Inter", sans-serif';
  ctx.fillText(metaLine, width / 2, 566);

  // 9. Completion Statement
  ctx.fillStyle = '#231F20';
  ctx.font = '500 24px "Inter", sans-serif';
  wrapCanvasText(ctx, completionStatement, width / 2, 646, 1140, 38);

  // 10. Gold Achievement Seal (Bottom Center)
  const sealX = width / 2;
  const sealY = 890;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 64, 0, Math.PI * 2);
  ctx.fillStyle = '#F5D34F';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#991010';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(sealX, sealY, 52, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#D96B14';
  ctx.stroke();

  ctx.fillStyle = '#991010';
  ctx.font = '800 14px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('ADITYA BIRLA', sealX, sealY - 14);
  ctx.fillStyle = '#231F20';
  ctx.font = '800 13px "Inter", sans-serif';
  ctx.fillText('PARTICIPATION', sealX, sealY + 10);
  ctx.fillStyle = '#991010';
  ctx.font = '700 14px "Inter", sans-serif';
  ctx.fillText('★ ★ ★', sealX, sealY + 32);

  // 11. Date & Certificate ID (Bottom Left & Bottom Right)
  const issueDate = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const certificateId = buildCertificateId(cleanName);

  ctx.strokeStyle = '#E5DFD5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(170, 916);
  ctx.lineTo(490, 916);
  ctx.moveTo(width - 490, 916);
  ctx.lineTo(width - 170, 916);
  ctx.stroke();

  ctx.fillStyle = '#231F20';
  ctx.font = '700 21px "Inter", sans-serif';
  ctx.fillText(issueDate, 330, 892);
  ctx.fillText(certificateId, width - 330, 892);

  ctx.fillStyle = '#5C534E';
  ctx.font = '600 17px "Inter", sans-serif';
  ctx.fillText('DATE OF ISSUE', 330, 946);
  ctx.fillText('CERTIFICATE ID', width - 330, 946);

  // 12. Footer Note
  ctx.fillStyle = '#5C534E';
  ctx.font = '500 15px "Inter", sans-serif';
  ctx.fillText('Issued under Aditya Birla X Adobe Express for Education', width / 2, 1028);

  const dataUrl = canvas.toDataURL('image/png');
  const filename = `Aditya-Birla-Participation-Certificate-${sanitizeFilenamePart(cleanName)}.png`;

  return { dataUrl, filename, certificateId, issueDate };
}

/** Trigger immediate PNG download of the generated certificate. */
export function downloadCertificateDataUrl(dataUrl, filename) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename || 'Participation-Certificate.png';
  document.body.append(link);
  link.click();
  link.remove();
}

/** Open a clean print window for saving as PDF or printing. */
export function printCertificateDataUrl(dataUrl, title = 'Participation Certificate') {
  const win = window.open('', '_blank', 'noopener');
  if (!win) return false;
  win.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${String(title).replace(/[<>]/g, '')}</title>
  <style>
    @page { size: landscape; margin: 0; }
    html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: #FAF9F6; display: flex; align-items: center; justify-content: center; }
    img { max-width: 100%; max-height: 100vh; width: auto; height: auto; display: block; }
  </style>
</head>
<body>
  <img src="${dataUrl}" alt="Participation Certificate" onload="setTimeout(function(){ window.print(); }, 200)" />
</body>
</html>`);
  win.document.close();
  return true;
}
