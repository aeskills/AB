import { h } from '../utils/dom.js';
import { icon } from '../utils/icons.js';
import { withX } from '../utils/brand.js';
import { copyText } from '../utils/clipboard.js';
import { trackEvent } from '../utils/analytics.js';
import { ContentCard, FeaturedContentCard } from '../components/ContentCard.js';
import { openModal } from '../components/Modal.js';
import { openVideoModal } from '../components/VideoPlayer.js';
import { toast } from '../components/Toast.js';
import {
  validateAdobeExpressLink,
  generateCompletionCertificate,
  downloadCertificateDataUrl,
  printCertificateDataUrl,
} from '../services/certificateGenerator.js';
import { submitActivityResponse } from '../services/activitySubmissionService.js';

const STORAGE_KEY_PREFIX = 'ab_participation_progress_v1_';

function loadSavedState(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveState(storageKey, data) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

function clearSavedState(storageKey) {
  try {
    localStorage.removeItem(storageKey);
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
}

function openImageLightbox(src, title, caption = '') {
  openModal({
    title: title || 'Demo Creation',
    badge: '🎨 Demo Creation',
    size: 'lg',
    content: h('div', { class: 'demo-lightbox' },
      h('img', { src, alt: title || 'Demo creation preview', class: 'demo-lightbox-img' }),
      caption ? h('p', { class: 'demo-lightbox-caption' }, caption) : null),
  });
}

function renderDemoColumn(activity) {
  const demo = activity.demo || {};
  const badge = demo.badge
    ? h('span', { class: 'demo-badge' }, icon(demo.type === 'video' ? 'video' : 'sparkles', { size: 13 }), demo.badge)
    : null;

  let mediaEl;
  if (demo.type === 'collage' && Array.isArray(demo.images) && demo.images.length) {
    mediaEl = h('div', { class: 'demo-collage-grid' },
      ...demo.images.map((item, idx) =>
        h('button', {
          type: 'button',
          class: 'demo-collage-tile',
          'aria-label': `Enlarge ${item.alt || `demo image ${idx + 1}`}`,
          onClick: () => openImageLightbox(item.src, item.alt || `${activity.title} — Demo ${idx + 1}`, demo.promptText || ''),
        },
        h('img', {
          src: item.src,
          alt: item.alt || `Demo image ${idx + 1}`,
          loading: 'lazy',
          decoding: 'async',
        }),
        h('span', { class: 'demo-tile-zoom', 'aria-hidden': 'true' }, icon('zoom-in', { size: 14 })))));
  } else if (demo.type === 'video') {
    if (demo.videoUrl) {
      mediaEl = h('div', { class: 'demo-video-frame' },
        h('video', {
          src: demo.videoUrl,
          poster: demo.poster || '',
          controls: true,
          preload: 'metadata',
          playsinline: true,
        }));
    } else {
      mediaEl = h('button', {
        type: 'button',
        class: 'demo-single-btn',
        'aria-label': `Enlarge ${demo.alt || activity.title} demo thumbnail`,
        onClick: () => openImageLightbox(
          demo.poster || 'assets/shared/placeholder-thumb.svg',
          `${activity.title} — Demo Guide`,
          demo.promptText || '',
        ),
      },
      h('img', {
        src: demo.poster || 'assets/shared/placeholder-thumb.svg',
        alt: demo.alt || `${activity.title} demo thumbnail`,
        loading: 'lazy',
        decoding: 'async',
      }),
      h('span', { class: 'demo-enlarge-pill', 'aria-hidden': 'true' },
        icon('zoom-in', { size: 13 }),
        'Click to enlarge'));
    }
  } else {
    mediaEl = h('button', {
      type: 'button',
      class: 'demo-single-btn',
      'aria-label': `Enlarge ${demo.alt || activity.title} demo`,
      onClick: () => openImageLightbox(demo.image, activity.title, demo.promptText || ''),
    },
    h('img', {
      src: demo.image || 'assets/shared/placeholder-thumb.svg',
      alt: demo.alt || `${activity.title} demo preview`,
      loading: 'lazy',
      decoding: 'async',
    }),
    h('span', { class: 'demo-enlarge-pill', 'aria-hidden': 'true' },
      icon('zoom-in', { size: 13 }),
      'Click to enlarge'));
  }

  const promptBox = demo.promptText
    ? h('div', { class: 'demo-prompt-box' },
        h('strong', null, demo.promptLabel || 'Prompt used for this demo: '),
        h('span', null, demo.promptText))
    : null;

  return h('aside', { class: 'activity-demo-panel', 'aria-label': `${activity.title} demo` },
    badge,
    mediaEl,
    promptBox);
}

function renderActivityProgram({ config, standalone }) {
  const prog = config.student.activityProgram;
  const activities = Array.isArray(prog.activities) ? prog.activities : [];
  const totalCount = activities.length;
  const storageKey = `${STORAGE_KEY_PREFIX}${config._slug || 'sample'}`;
  const saved = loadSavedState(storageKey) || {};

  const state = {
    studentName: saved.studentName || '',
    schoolName: saved.schoolName || '',
    grade: saved.grade || '',
    section: saved.section || '',
    consent: saved.consent !== undefined ? Boolean(saved.consent) : true,
    links: { ...(saved.links || {}) },      // draft text per activity id
    submitted: { ...(saved.submitted || {}) }, // validated URL per activity id
  };

  const persist = () => saveState(storageKey, state);

  /* ---------- 1. Header ---------- */
  const titleParts = prog.titleAccent && String(prog.title || '').includes(prog.titleAccent)
    ? (() => {
        const idx = prog.title.indexOf(prog.titleAccent);
        const before = prog.title.slice(0, idx);
        const after = prog.title.slice(idx + prog.titleAccent.length);
        return [before, h('span', { class: 'activities-title-accent' }, prog.titleAccent), after];
      })()
    : [prog.title || 'Earn Your Participation Certificate'];

  const header = standalone
    ? h('section', { class: 'page-header activities-header' },
        prog.badge ? h('span', { class: 'hero-badge' }, prog.badge) : null,
        h('h1', { class: 'page-title activities-program-title' }, ...titleParts),
        prog.description ? h('p', { class: 'page-lead' }, prog.description) : null,
        prog.statusPill
          ? h('div', { class: 'activities-status-pill' },
              h('span', { class: 'activities-status-dot', 'aria-hidden': 'true' }),
              icon('calendar', { size: 15 }),
              h('span', null, prog.statusPill))
          : null)
    : h('div', { class: 'stream-section-header activities-header' },
        prog.badge ? h('span', { class: 'hero-badge' }, prog.badge) : null,
        h('h2', { class: 'stream-section-title activities-program-title' }, ...titleParts),
        prog.description ? h('p', { class: 'stream-section-lead' }, prog.description) : null,
        prog.statusPill
          ? h('div', { class: 'activities-status-pill' },
              h('span', { class: 'activities-status-dot', 'aria-hidden': 'true' }),
              icon('calendar', { size: 15 }),
              h('span', null, prog.statusPill))
          : null);

  /* ---------- 2. Student Details Card ---------- */
  const detailsCfg = prog.detailsForm || {};
  const grades = Array.isArray(detailsCfg.grades) && detailsCfg.grades.length
    ? detailsCfg.grades
    : ['Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'];

  const nameInput = h('input', {
    id: 'activity-student-name',
    type: 'text',
    class: 'form-input',
    placeholder: detailsCfg.namePlaceholder || 'Enter your full name (for certificate)',
    value: state.studentName,
    autocomplete: 'name',
    required: true,
  });

  const schoolInput = h('input', {
    id: 'activity-school-name',
    type: 'text',
    class: 'form-input',
    placeholder: detailsCfg.schoolPlaceholder || 'e.g. The Aditya Birla Public School',
    value: state.schoolName,
    autocomplete: 'organization',
    required: true,
  });

  const gradeSelect = h('select', {
    id: 'activity-grade',
    class: 'form-select',
    required: true,
  },
  h('option', { value: '' }, detailsCfg.gradePlaceholder || 'Select Grade / Class...'),
  ...grades.map((g) => h('option', { value: g, selected: state.grade === g ? true : null }, g)));

  const sectionInput = h('input', {
    id: 'activity-section',
    type: 'text',
    class: 'form-input',
    placeholder: detailsCfg.sectionPlaceholder || 'e.g. A, B, C (optional)',
    value: state.section,
    maxlength: 12,
  });

  const consentCheck = h('input', {
    id: 'activity-consent',
    type: 'checkbox',
    class: 'form-checkbox',
    checked: state.consent ? true : null,
    required: true,
  });

  const detailsError = h('div', { class: 'activity-form-error', role: 'alert', hidden: true });

  const clearDetailsError = () => {
    detailsError.hidden = true;
    detailsError.replaceChildren();
    [nameInput, schoolInput, gradeSelect].forEach((el) => el.removeAttribute('aria-invalid'));
  };

  nameInput.addEventListener('input', () => { state.studentName = nameInput.value; clearDetailsError(); persist(); });
  schoolInput.addEventListener('input', () => { state.schoolName = schoolInput.value; clearDetailsError(); persist(); });
  gradeSelect.addEventListener('change', () => { state.grade = gradeSelect.value; clearDetailsError(); persist(); });
  sectionInput.addEventListener('input', () => { state.section = sectionInput.value; persist(); });
  consentCheck.addEventListener('change', () => { state.consent = consentCheck.checked; clearDetailsError(); persist(); });

  const detailsCard = h('section', {
    class: 'activity-details-card',
    id: 'student-activity-details',
    'aria-labelledby': 'activity-details-heading',
  },
  h('div', { class: 'details-card-head' },
    h('span', { class: 'details-star-icon', 'aria-hidden': 'true' }, icon('star', { size: 18 })),
    h('div', null,
      h('h3', { id: 'activity-details-heading', class: 'details-card-title' },
        ...withX(detailsCfg.heading || `${config.brand?.appName || 'Adobe Express for Education'} — Student Details`)),
      h('p', { class: 'details-card-sub' },
        detailsCfg.subtext || 'Enter your details carefully — your name and school will be printed on your participation certificate.'))),
  h('div', { class: 'details-form-grid' },
    h('div', { class: 'form-field' },
      h('label', { class: 'form-label', for: 'activity-student-name' },
        detailsCfg.nameLabel || 'Name of the Student', h('span', { class: 'req-star' }, ' *')),
      h('div', { class: 'form-input-wrap' },
        icon('user', { size: 16, cls: 'form-input-icon' }),
        nameInput)),
    h('div', { class: 'form-field' },
      h('label', { class: 'form-label', for: 'activity-school-name' },
        detailsCfg.schoolLabel || 'Name of the School', h('span', { class: 'req-star' }, ' *')),
      h('div', { class: 'form-input-wrap' },
        icon('school', { size: 16, cls: 'form-input-icon' }),
        schoolInput)),
    h('div', { class: 'form-field' },
      h('label', { class: 'form-label', for: 'activity-grade' },
        detailsCfg.gradeLabel || 'Class', h('span', { class: 'req-star' }, ' *')),
      gradeSelect),
    h('div', { class: 'form-field' },
      h('label', { class: 'form-label', for: 'activity-section' },
        detailsCfg.sectionLabel || 'Section (optional)'),
      sectionInput)),
  h('label', { class: 'consent-row', for: 'activity-consent' },
    consentCheck,
    h('span', null,
      detailsCfg.consentLabel || 'I agree that my name will be used for my participation certificate.',
      h('span', { class: 'req-star' }, ' *'))),
  detailsError);

  /* ---------- 3. Activity Cards + Submission Bars ---------- */
  const counterEl = h('span', { class: 'cert-progress-counter', 'aria-live': 'polite' });
  const getCertBtn = h('button', {
    type: 'button',
    class: 'btn btn-cert btn-pill',
  }, icon('award', { size: 18 }), h('span', null, prog.getCertificateLabel || 'Get Certificate'));

  const activityControllers = new Map();

  function updateProgressUi() {
    const done = activities.filter((a) => Boolean(state.submitted[a.id])).length;
    const parts = [
      h('strong', null, `${done} of ${totalCount}`),
      ' activities submitted',
    ];
    if (done === totalCount && totalCount > 0) {
      parts.push(h('span', { class: 'cert-ready-badge' }, icon('check', { size: 13 }), 'Ready!'));
    }
    counterEl.replaceChildren(...parts);
    getCertBtn.classList.toggle('is-ready', done === totalCount && totalCount > 0);
  }

  const activityCards = activities.map((act, index) => {
    const num = index + 1;
    const isLast = index === activities.length - 1;
    const initialVal = state.submitted[act.id] || state.links[act.id] || '';
    const isSubmitted = Boolean(state.submitted[act.id]);

    const linkInput = h('input', {
      id: `activity-link-${act.id}`,
      type: 'url',
      class: `activity-link-input ${isSubmitted ? 'is-valid' : ''}`.trim(),
      placeholder: act.linkPlaceholder || 'https://new.express.adobe.com/...',
      value: initialVal,
      autocomplete: 'off',
      spellcheck: 'false',
    });

    const submitBtn = h('button', {
      type: 'button',
      class: `btn btn-primary activity-submit-btn ${isSubmitted ? 'is-submitted' : ''}`.trim(),
    }, icon('check', { size: 16 }), h('span', null, isSubmitted ? 'Submitted' : 'Submit'));

    const feedbackEl = h('div', {
      class: 'activity-link-feedback',
      role: 'status',
      'aria-live': 'polite',
    });

    function paintSubmissionStatus(status, message) {
      feedbackEl.className = 'activity-link-feedback';
      linkInput.removeAttribute('aria-invalid');
      linkInput.classList.remove('is-valid', 'is-invalid');
      submitBtn.classList.remove('is-submitted');

      if (status === 'valid') {
        linkInput.classList.add('is-valid');
        submitBtn.classList.add('is-submitted');
        submitBtn.replaceChildren(icon('check', { size: 16 }), h('span', null, 'Submitted'));
        feedbackEl.classList.add('is-valid');
        feedbackEl.replaceChildren(
          icon('check', { size: 15 }),
          h('span', null, message || 'Valid Adobe Express link submitted!'));
      } else if (status === 'error') {
        linkInput.classList.add('is-invalid');
        linkInput.setAttribute('aria-invalid', 'true');
        submitBtn.replaceChildren(icon('check', { size: 16 }), h('span', null, 'Submit'));
        feedbackEl.classList.add('is-error');
        feedbackEl.replaceChildren(
          icon('alert-circle', { size: 15 }),
          h('span', null, message));
      } else {
        submitBtn.replaceChildren(icon('check', { size: 16 }), h('span', null, 'Submit'));
        feedbackEl.replaceChildren(
          h('span', { class: 'link-hint-text' },
            'Accepted links: https://go.adobe.com/, https://new.express.adobe.com/, or https://express.adobe.com/'));
      }
    }

    if (isSubmitted) {
      paintSubmissionStatus('valid', 'Valid Adobe Express link submitted!');
    } else {
      paintSubmissionStatus('idle');
    }

    function validateAndSubmit({ silentToast = false } = {}) {
      const check = validateAdobeExpressLink(linkInput.value);
      state.links[act.id] = linkInput.value.trim();
      if (!check.valid) {
        delete state.submitted[act.id];
        paintSubmissionStatus('error', check.error);
        persist();
        updateProgressUi();
        return { valid: false, error: check.error };
      }
      linkInput.value = check.url;
      state.links[act.id] = check.url;
      state.submitted[act.id] = check.url;
      paintSubmissionStatus('valid', 'Valid Adobe Express link submitted!');
      persist();
      updateProgressUi();
      trackEvent('activity_link_submit', { activity_id: act.id, activity_num: num });
      if (!silentToast) toast(`Activity ${num} link submitted!`);
      return { valid: true, url: check.url };
    }

    linkInput.addEventListener('input', () => {
      state.links[act.id] = linkInput.value;
      if (state.submitted[act.id] && state.submitted[act.id] !== linkInput.value.trim()) {
        delete state.submitted[act.id];
        paintSubmissionStatus('idle');
        updateProgressUi();
      } else if (linkInput.classList.contains('is-invalid')) {
        paintSubmissionStatus('idle');
      }
      persist();
    });

    linkInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        validateAndSubmit();
      }
    });

    submitBtn.addEventListener('click', () => validateAndSubmit());

    function reset() {
      linkInput.value = '';
      delete state.links[act.id];
      delete state.submitted[act.id];
      paintSubmissionStatus('idle');
    }

    activityControllers.set(act.id, {
      input: linkInput,
      validateAndSubmit,
      reset,
    });

    /* Prompts list with Copy button */
    const promptsList = Array.isArray(act.prompts) && act.prompts.length
      ? h('div', { class: 'activity-prompts-wrap' },
          act.promptsHeading ? h('p', { class: 'activity-prompts-heading' }, act.promptsHeading) : null,
          h('div', { class: 'activity-prompts-scroll', tabindex: '0', 'aria-label': act.promptsHeading || 'Ideas list' },
            ...act.prompts.map((p, idx) => {
              const copyBtn = h('button', {
                type: 'button',
                class: 'btn btn-secondary btn-xs prompt-copy-btn',
                'aria-label': `Copy idea: ${p.title}`,
              }, icon('copy', { size: 13 }), h('span', null, 'Copy'));

              copyBtn.addEventListener('click', async () => {
                const textToCopy = p.copyText || p.text || `${p.title}: ${p.text}`;
                const ok = await copyText(textToCopy);
                if (ok) toast('Copied!');
                else toast('Could not copy', { type: 'error' });
              });

              return h('div', { class: 'prompt-idea-item' },
                h('span', { class: 'prompt-idea-num', 'aria-hidden': 'true' }, String(idx + 1)),
                h('div', { class: 'prompt-idea-body' },
                  h('strong', null, `${p.title}: `),
                  h('span', null, p.text)),
                copyBtn);
            })))
      : null;

    /* Primary Adobe Express CTA + Optional Tutorial Video Button */
    const ctaRow = h('div', { class: 'activity-cta-row' },
      h('a', {
        href: act.ctaUrl || config.brand?.adobeExpressUrl || 'https://new.express.adobe.com/',
        target: '_blank',
        rel: 'noopener noreferrer',
        class: `btn btn-primary btn-pill activity-main-cta ${!act.tutorialLabel ? 'is-full' : ''}`.trim(),
        onClick: () => trackEvent('activity_launch_click', { activity_id: act.id }),
      }, act.ctaLabel || 'Create on Adobe Express', icon('external', { size: 16 })),
      act.tutorialLabel
        ? h('button', {
            type: 'button',
            class: 'btn btn-secondary btn-pill activity-tutorial-btn',
            onClick: () => openVideoModal({
              url: act.tutorialVideoUrl || '',
              title: `${act.title} — Video Tutorial`,
              modalTitle: `${act.title} — Video Tutorial`,
              placeholderText: 'Tutorial video coming soon',
              placeholderSub: 'A step-by-step video walkthrough for this activity will appear here shortly.',
            }),
          }, icon('play', { size: 14 }), act.tutorialLabel)
        : null);

    /* Submission Bar */
    const submissionBox = h('div', { class: 'activity-submit-bar' },
      h('label', { class: 'activity-submit-label', for: `activity-link-${act.id}` },
        h('span', { class: 'submit-dot', 'aria-hidden': 'true' }),
        act.linkLabel || `Paste Your Activity ${num} Adobe Express Link`,
        h('span', { class: 'req-star' }, ' *')),
      h('div', { class: 'activity-submit-row' }, linkInput, submitBtn),
      feedbackEl);

    /* Certificate bar mounted at the bottom of the final activity card (matching Image 3) */
    const certFooterRow = isLast
      ? h('div', { class: 'activity-cert-footer' }, counterEl, getCertBtn)
      : null;

    return h('article', {
      class: 'activity-card',
      id: `activity-card-${act.id}`,
      'aria-labelledby': `activity-title-${act.id}`,
    },
    h('div', { class: 'activity-card-grid' },
      h('div', { class: 'activity-info-col' },
        h('div', { class: 'activity-head-row' },
          h('span', { class: 'activity-num-badge', 'aria-hidden': 'true' }, String(num)),
          h('h3', { id: `activity-title-${act.id}`, class: 'activity-card-title' }, act.title)),
        Array.isArray(act.skills) && act.skills.length
          ? h('div', { class: 'activity-skills-row' },
              h('span', { class: 'activity-skills-label' }, 'Skills in focus:'),
              ...act.skills.map((sk) => h('span', { class: 'activity-skill-chip' }, sk)))
          : null,
        act.description ? h('p', { class: 'activity-card-desc' }, act.description) : null,
        promptsList,
        ctaRow),
      renderDemoColumn(act)),
    submissionBox,
    certFooterRow);
  });

  updateProgressUi();

  function resetForm() {
    state.studentName = '';
    state.schoolName = '';
    state.grade = '';
    state.section = '';
    state.consent = true;
    state.links = {};
    state.submitted = {};

    nameInput.value = '';
    schoolInput.value = '';
    gradeSelect.value = '';
    sectionInput.value = '';
    consentCheck.checked = true;
    clearDetailsError();

    for (const ctrl of activityControllers.values()) {
      ctrl.reset();
    }

    clearSavedState(storageKey);
    updateProgressUi();
  }

  /* ---------- 4. Get Certificate Click Handler ---------- */
  getCertBtn.addEventListener('click', async () => {
    // 1. Validate mandatory Student Details (Section is optional)
    clearDetailsError();
    const missingDetails = [];
    if (!state.studentName.trim()) {
      nameInput.setAttribute('aria-invalid', 'true');
      missingDetails.push('Name of the Student');
    }
    if (!state.schoolName.trim()) {
      schoolInput.setAttribute('aria-invalid', 'true');
      missingDetails.push('Name of the School');
    }
    if (!state.grade) {
      gradeSelect.setAttribute('aria-invalid', 'true');
      missingDetails.push('Class');
    }
    if (!state.consent) {
      missingDetails.push('certificate consent checkbox');
    }

    if (missingDetails.length) {
      const msg = `Please complete your Student Details first: ${missingDetails.join(', ')}.`;
      detailsError.hidden = false;
      detailsError.replaceChildren(icon('alert-circle', { size: 17 }), h('span', null, msg));
      detailsCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast('Please fill in your Student Details first.', { type: 'error' });
      return;
    }

    // 2. Strictly validate ALL 3 activity links against allowed Adobe Express prefixes
    let firstInvalidCtrl = null;
    for (const act of activities) {
      const ctrl = activityControllers.get(act.id);
      const res = ctrl.validateAndSubmit({ silentToast: true });
      if (!res.valid && !firstInvalidCtrl) {
        firstInvalidCtrl = ctrl;
      }
    }

    if (firstInvalidCtrl) {
      firstInvalidCtrl.input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      firstInvalidCtrl.input.focus({ preventScroll: true });
      toast('All 3 activity links must start with https://go.adobe.com/, https://new.express.adobe.com/, or https://express.adobe.com/.', { type: 'error' });
      return;
    }

    // 3. Generate Participation Certificate & save validated submission to Google Sheet
    getCertBtn.disabled = true;
    const prevBtnHtml = getCertBtn.innerHTML;
    getCertBtn.replaceChildren(icon('loader', { size: 17, cls: 'is-spinning' }), h('span', null, 'Generating…'));

    try {
      const certCfg = prog.certificate || {};
      const cleanStudentName = state.studentName.trim();
      const cleanSchoolName = state.schoolName.trim();
      const cleanGrade = state.grade;
      const cleanSection = state.section.trim();
      const cleanConsent = state.consent;
      const submittedLinks = activities.map((act) => state.submitted[act.id] || '');

      const cert = await generateCompletionCertificate({
        studentName: cleanStudentName,
        schoolName: cleanSchoolName,
        grade: cleanGrade,
        section: cleanSection,
        brandTitle: certCfg.brandTitle || config.brand?.appName || 'Aditya Birla X Adobe Express for Education',
        programSubtitle: certCfg.programSubtitle || 'Student Activities — Digital Creativity with Adobe Express',
        certificateTitle: certCfg.title || 'Certificate of Participation',
        completionStatement: certCfg.statement,
      });

      // Save validated form response + 3 links to Google Sheet (non-blocking if offline)
      await submitActivityResponse(prog.submissionEndpoint, {
        studentName: cleanStudentName,
        schoolName: cleanSchoolName,
        grade: cleanGrade,
        section: cleanSection,
        activity1Link: submittedLinks[0] || '',
        activity2Link: submittedLinks[1] || '',
        activity3Link: submittedLinks[2] || '',
        consent: cleanConsent,
        certificateId: cert.certificateId,
      });

      trackEvent('certificate_generated', { section: 'student', grade: cleanGrade });

      // Automatically reset the form so the previous student's details and links are cleared
      resetForm();

      openModal({
        title: certCfg.modalTitle || 'Your Participation Certificate',
        badge: '🏆 Participation Certificate',
        size: 'lg',
        className: 'modal-certificate',
        content: (modalApi) => h('div', { class: 'cert-modal-body' },
          h('div', { class: 'cert-preview-frame' },
            h('img', {
              src: cert.dataUrl,
              alt: `Participation Certificate for ${cleanStudentName}`,
              class: 'cert-preview-img',
            })),
          h('p', { class: 'cert-meta-note' },
            `Issued to `, h('strong', null, cleanStudentName),
            ` (${cleanSchoolName} • ${cleanGrade}${cleanSection ? ` - ${cleanSection}` : ''}) • ID: `,
            h('code', null, cert.certificateId)),
          h('div', { class: 'modal-actions-row' },
            h('button', {
              type: 'button',
              class: 'btn btn-primary btn-pill',
              onClick: () => {
                downloadCertificateDataUrl(cert.dataUrl, cert.filename);
                trackEvent('certificate_download', { section: 'student' });
                toast('Participation certificate downloaded!');
              },
            }, icon('download', { size: 17 }), 'Download Certificate (PNG)'),
            h('button', {
              type: 'button',
              class: 'btn btn-secondary btn-pill',
              onClick: () => {
                const ok = printCertificateDataUrl(cert.dataUrl, cert.filename);
                if (!ok) toast('Please allow pop-ups to print your certificate.', { type: 'error' });
              },
            }, icon('printer', { size: 17 }), 'Print / Save PDF'),
            h('button', {
              type: 'button',
              class: 'btn btn-ghost btn-pill',
              onClick: () => modalApi.close('button'),
            }, 'Close'))),
      });
    } finally {
      getCertBtn.disabled = false;
      getCertBtn.innerHTML = prevBtnHtml;
    }
  });

  /* ---------- 5. AIM Pill Capsule (Below Get Certificate) ---------- */
  const aim = prog.aimCapsule;
  const aimCapsuleEl = aim && aim.enabled !== false && aim.url
    ? h('div', { class: 'aim-capsule' },
        h('div', { class: 'aim-capsule-left' },
          h('span', { class: 'aim-star-badge', 'aria-hidden': 'true' }, icon('star', { size: 20 })),
          h('div', { class: 'aim-capsule-copy' },
            h('div', { class: 'aim-capsule-top' },
              h('span', { class: 'aim-capsule-title' },
                aim.prefix || 'To Explore more activities, ',
                h('strong', { class: 'aim-highlight' }, aim.highlight || 'Visit AIM')),
              aim.badge ? h('span', { class: 'aim-capsule-badge' }, aim.badge) : null),
            aim.subtitle ? h('p', { class: 'aim-capsule-sub' }, aim.subtitle) : null)),
        h('a', {
          href: aim.url,
          target: '_blank',
          rel: 'noopener noreferrer',
          class: 'btn btn-primary btn-pill aim-capsule-btn',
          onClick: () => trackEvent('aim_portal_click', { section: 'student' }),
        }, aim.buttonLabel || 'Click Here', icon('external', { size: 15 })))
    : null;

  return h('section', {
    class: `student-activities-view ${standalone ? '' : 'stream-section'}`.trim(),
    id: 'student-activities',
  },
  header,
  h('div', { class: 'activities-program-stack' },
    detailsCard,
    ...activityCards,
    aimCapsuleEl));
}

export default function renderStudentActivities({ config, standalone = true }) {
  if (config.student?.activityProgram?.enabled) {
    return renderActivityProgram({ config, standalone });
  }

  const copy = config.student?.activities || {};
  const cards = Array.isArray(config.portals?.studentActivities)
    ? config.portals.studentActivities
    : [];

  const header = standalone
    ? h('section', { class: 'page-header' },
        copy.badge ? h('span', { class: 'hero-badge' }, copy.badge) : null,
        h('h1', { class: 'page-title' }, copy.title || 'Student Activities'),
        copy.description ? h('p', { class: 'page-lead' }, copy.description) : null)
    : h('div', { class: 'stream-section-header' },
        copy.badge ? h('span', { class: 'hero-badge' }, copy.badge) : null,
        h('h2', { class: 'stream-section-title' }, copy.title || 'Student Activities'),
        copy.description ? h('p', { class: 'stream-section-lead' }, copy.description) : null);

  let body;
  if (!cards.length) {
    body = h('div', { class: 'flow-empty' },
      icon('sparkles', { size: 30 }),
      h('p', null, copy.emptyMessage || 'Activities will be listed here soon.'));
  } else if (cards.length === 1) {
    body = h('div', { class: 'section-block' },
      FeaturedContentCard(cards[0], { section: 'student' }));
  } else {
    const gridClass = cards.length === 2 || cards.length === 4 ? 'cards-grid-2' : 'cards-grid-3';
    body = h('div', { class: `section-block ${gridClass}` },
      ...cards.map((card) => ContentCard(card, { section: 'student' })));
  }

  return h('section', {
    class: `student-activities-view ${standalone ? '' : 'stream-section'}`.trim(),
    id: 'student-activities',
  }, header, body);
}
