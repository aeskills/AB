import sampleConfig from '../config/tenants/sample.js';
import { applyThemeOverrides } from './config-loader.js';
import { h, normalize, highlight } from './utils/dom.js';
import { icon } from './utils/icons.js';
import { brandLogo, brandName, withX } from './utils/brand.js';
import { copyText } from './utils/clipboard.js';
import { toast } from './components/Toast.js';
import { buildXlsxBlob, triggerBlobDownload } from './utils/xlsxWriter.js';

const DATA_BASE_URL = new URL('../data/ab-credentials/', import.meta.url);
const ROOT_ASSET_BASE = new URL('../', import.meta.url);

const studentCache = new Map();
const teacherCache = new Map();
let manifestPromise = null;
let comboUid = 0;

function resolveAssetUrl(relPath) {
  if (!relPath) return '';
  if (/^https?:\/\//i.test(relPath)) return relPath;
  return new URL(relPath.replace(/^\.?\//, ''), ROOT_ASSET_BASE).href;
}

async function fetchJson(relativePath) {
  const url = new URL(relativePath, DATA_BASE_URL);
  const res = await fetch(url.href, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} loading ${relativePath}`);
  }
  return res.json();
}

function loadManifest() {
  if (!manifestPromise) {
    manifestPromise = fetchJson('manifest.json').catch((err) => {
      manifestPromise = null;
      throw err;
    });
  }
  return manifestPromise;
}

async function loadSchoolStudents(slug) {
  if (studentCache.has(slug)) return studentCache.get(slug);
  const data = await fetchJson(`students/${encodeURIComponent(slug)}.json`);
  studentCache.set(slug, data);
  return data;
}

async function loadSchoolTeachers(slug) {
  if (teacherCache.has(slug)) return teacherCache.get(slug);
  const data = await fetchJson(`teachers/${encodeURIComponent(slug)}.json`);
  teacherCache.set(slug, data);
  return data;
}

function maskTeacherId(email) {
  const raw = String(email || '').trim();
  const atIdx = raw.indexOf('@');
  if (atIdx < 1) return raw;
  const local = raw.slice(0, atIdx);
  const domain = raw.slice(atIdx);
  if (local.length <= 5) {
    return `${local.slice(0, 2)}***${local.slice(-1)}${domain}`;
  }
  return `${local.slice(0, 4)}***${local.slice(-2)}${domain}`;
}

function safeFileSegment(text) {
  return String(text || '')
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Accessible searchable dropdown combobox with chevron toggle and clear action.
 */
function ComboDropdown({
  id,
  placeholder = 'Choose...',
  ariaLabel,
  prefix = null,
  minChars = 0,
  minCharsHint = '',
  emptyText = 'No matches found.',
  getOptions,
  onSelect,
  onClear,
  onQueryChange,
  disabled = false,
}) {
  const uid = `cred-combo-${++comboUid}`;
  const listId = `${uid}-list`;

  const input = h('input', {
    id: id || `${uid}-input`,
    class: 'cred-combo-input',
    type: 'text',
    role: 'combobox',
    'aria-autocomplete': 'list',
    'aria-expanded': 'false',
    'aria-controls': listId,
    'aria-label': ariaLabel || placeholder,
    autocomplete: 'off',
    autocapitalize: 'off',
    autocorrect: 'off',
    spellcheck: 'false',
    placeholder,
    disabled,
  });

  const clearBtn = h('button', {
    type: 'button',
    class: 'cred-combo-btn',
    'aria-label': `Clear ${ariaLabel || 'selection'}`,
    hidden: true,
  }, icon('x', { size: 16 }));

  const chevronBtn = h('button', {
    type: 'button',
    class: 'cred-combo-btn cred-chevron-btn',
    'aria-label': `Toggle ${ariaLabel || 'options'}`,
    tabindex: '-1',
    disabled,
  }, icon('chevron-down', { size: 18 }));

  const list = h('ul', { id: listId, class: 'cred-combo-list', role: 'listbox', 'aria-label': ariaLabel || placeholder });
  const emptyBox = h('div', { class: 'cred-combo-empty', hidden: true });
  const popup = h('div', { class: 'cred-combo-popup', hidden: true }, emptyBox, list);

  const control = h('div', { class: 'cred-combo-control' },
    prefix,
    input,
    h('span', { class: 'cred-combo-actions' }, clearBtn, chevronBtn));

  const root = h('div', { class: `cred-combo ${disabled ? 'is-disabled' : ''}`.trim() }, control, popup);

  let isOpen = false;
  let isDisabled = disabled;
  let selected = null;
  let options = [];
  let active = -1;

  function setOpen(open) {
    if (isDisabled && open) return;
    isOpen = open;
    popup.hidden = !open;
    input.setAttribute('aria-expanded', String(open));
    root.classList.toggle('is-open', open);
    if (!open) setActive(-1);
  }

  function setActive(index) {
    const items = list.children;
    if (active > -1 && items[active]) {
      items[active].classList.remove('is-active');
      items[active].setAttribute('aria-selected', 'false');
    }
    active = index;
    if (index > -1 && items[index]) {
      items[index].classList.add('is-active');
      items[index].setAttribute('aria-selected', 'true');
      input.setAttribute('aria-activedescendant', items[index].id);
      items[index].scrollIntoView({ block: 'nearest' });
    } else {
      input.removeAttribute('aria-activedescendant');
    }
  }

  function paint(queryOverride) {
    const rawQuery = queryOverride !== undefined ? queryOverride : input.value;
    const trimmed = String(rawQuery || '').trim();

    if (minChars > 0 && trimmed.length < minChars) {
      options = [];
      list.replaceChildren();
      emptyBox.replaceChildren(icon('search', { size: 16 }), h('span', null, minCharsHint || `Type at least ${minChars} characters…`));
      emptyBox.hidden = false;
      active = -1;
      input.removeAttribute('aria-activedescendant');
      return;
    }

    const listItems = getOptions(trimmed) || [];
    options = listItems;
    active = -1;
    input.removeAttribute('aria-activedescendant');

    if (!listItems.length) {
      list.replaceChildren();
      emptyBox.replaceChildren(icon('search', { size: 16 }), h('span', null, emptyText));
      emptyBox.hidden = false;
      return;
    }

    emptyBox.hidden = true;
    list.replaceChildren(
      ...listItems.map((opt, idx) => {
        const isSel = selected && selected.value === opt.value;
        const li = h('li', {
          id: `${uid}-opt-${idx}`,
          class: `cred-combo-option ${isSel ? 'is-selected' : ''}`.trim(),
          role: 'option',
          'aria-selected': isSel ? 'true' : 'false',
        },
        h('div', { class: 'cred-combo-opt-main' },
          h('span', { class: 'cred-combo-opt-label' }, highlight(opt.label, trimmed))),
        opt.meta ? h('span', { class: 'cred-combo-opt-meta' }, opt.meta) : null);

        li.addEventListener('click', () => choose(idx));
        return li;
      }),
    );
  }

  function choose(idx) {
    const opt = options[idx];
    if (!opt) return;
    selected = opt;
    input.value = opt.label;
    clearBtn.hidden = isDisabled;
    setOpen(false);
    onSelect?.(opt);
  }

  function setSelection(opt, { silent = false } = {}) {
    selected = opt || null;
    input.value = opt ? opt.label : '';
    clearBtn.hidden = !opt || isDisabled;
    if (isOpen) paint('');
    if (!silent && opt) onSelect?.(opt);
  }

  function clear({ focus = true, silent = false } = {}) {
    const had = selected || input.value;
    selected = null;
    input.value = '';
    clearBtn.hidden = true;
    if (!silent && had) onClear?.();
    if (focus && !isDisabled) {
      input.focus();
      setOpen(true);
      paint('');
    } else {
      setOpen(false);
    }
  }

  function setDisabled(nextDisabled, nextPlaceholder) {
    isDisabled = Boolean(nextDisabled);
    input.disabled = isDisabled;
    chevronBtn.disabled = isDisabled;
    clearBtn.hidden = isDisabled || !input.value;
    root.classList.toggle('is-disabled', isDisabled);
    if (nextPlaceholder !== undefined) input.placeholder = nextPlaceholder;
    if (isDisabled) setOpen(false);
  }

  input.addEventListener('focus', () => {
    if (isDisabled) return;
    setOpen(true);
    // When opening an already-selected combobox, show full list so user can switch effortlessly
    const query = selected && input.value === selected.label ? '' : input.value;
    paint(query);
  });

  input.addEventListener('click', () => {
    if (isDisabled || isOpen) return;
    setOpen(true);
    const query = selected && input.value === selected.label ? '' : input.value;
    paint(query);
  });

  input.addEventListener('input', () => {
    if (isDisabled) return;
    clearBtn.hidden = !input.value;
    if (selected && input.value !== selected.label) {
      selected = null;
      onClear?.();
    }
    if (!isOpen) setOpen(true);
    paint(input.value);
    onQueryChange?.(input.value);
  });

  input.addEventListener('keydown', (e) => {
    if (isDisabled) return;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (!isOpen) {
          setOpen(true);
          const query = selected && input.value === selected.label ? '' : input.value;
          paint(query);
        } else if (options.length) {
          setActive((active + 1) % options.length);
        }
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (isOpen && options.length) {
          setActive(active <= 0 ? options.length - 1 : active - 1);
        }
        break;
      case 'Enter':
        if (isOpen && active > -1) {
          e.preventDefault();
          choose(active);
        } else if (isOpen && options.length === 1) {
          e.preventDefault();
          choose(0);
        }
        break;
      case 'Escape':
        if (isOpen) {
          e.preventDefault();
          setOpen(false);
          if (selected) input.value = selected.label;
        } else if (input.value) {
          e.preventDefault();
          clear();
        }
        break;
      case 'Tab':
        setOpen(false);
        break;
      default:
    }
  });

  input.addEventListener('blur', () => {
    setTimeout(() => {
      if (document.activeElement !== input) {
        setOpen(false);
        if (selected && input.value !== selected.label) {
          input.value = selected.label;
          clearBtn.hidden = isDisabled;
        }
      }
    }, 120);
  });

  popup.addEventListener('mousedown', (e) => e.preventDefault());
  chevronBtn.addEventListener('mousedown', (e) => e.preventDefault());
  clearBtn.addEventListener('mousedown', (e) => e.preventDefault());

  chevronBtn.addEventListener('click', () => {
    if (isDisabled) return;
    if (isOpen) {
      setOpen(false);
    } else {
      input.focus();
      setOpen(true);
      const query = selected && input.value === selected.label ? '' : input.value;
      paint(query);
    }
  });

  clearBtn.addEventListener('click', () => {
    if (!isDisabled) clear({ focus: true });
  });

  return {
    el: root,
    input,
    setOpen,
    paint,
    setSelection,
    clear,
    setDisabled,
    getSelected: () => selected,
    getValue: () => input.value,
    focus: () => input.focus(),
  };
}

/**
 * Multi-select class dropdown. An empty selection means "All Classes".
 */
function MultiClassSelect({ ariaLabel, onChange }) {
  const uid = `cred-multi-${++comboUid}`;
  const listId = `${uid}-list`;
  let items = []; // [{ id, label, count }]
  let totalCount = 0;
  let selected = new Set();
  let isOpen = false;
  let isDisabled = true;

  const display = h('input', {
    id: 'student-class-select',
    class: 'cred-combo-input cred-multi-display',
    type: 'text',
    readonly: true,
    role: 'combobox',
    'aria-haspopup': 'listbox',
    'aria-expanded': 'false',
    'aria-controls': listId,
    'aria-label': ariaLabel,
    placeholder: 'Select a School first...',
    disabled: true,
  });

  const chevronBtn = h('button', {
    type: 'button',
    class: 'cred-combo-btn cred-chevron-btn',
    'aria-label': 'Toggle class list',
    tabindex: '-1',
    disabled: true,
  }, icon('chevron-down', { size: 18 }));

  const list = h('ul', { id: listId, class: 'cred-combo-list', role: 'listbox', 'aria-multiselectable': 'true', 'aria-label': ariaLabel });
  const hint = h('div', { class: 'cred-multi-hint' }, 'Tick one or more classes, or keep All Classes.');
  const popup = h('div', { class: 'cred-combo-popup', hidden: true }, hint, list);
  const control = h('div', { class: 'cred-combo-control' }, display, h('span', { class: 'cred-combo-actions' }, chevronBtn));
  const root = h('div', { class: 'cred-combo is-disabled' }, control, popup);

  function summary() {
    if (!selected.size) return 'All Classes';
    const labels = items.filter((it) => selected.has(it.id)).map((it) => it.label);
    if (labels.length <= 3) return labels.join(', ');
    return `${labels.length} classes selected`;
  }

  function syncDisplay() {
    display.value = isDisabled ? '' : summary();
  }

  function setOpen(open) {
    if (isDisabled && open) return;
    isOpen = open;
    popup.hidden = !open;
    display.setAttribute('aria-expanded', String(open));
    root.classList.toggle('is-open', open);
  }

  function optionRow({ id, label, meta, checked, onToggle }) {
    const cb = h('input', { type: 'checkbox', class: 'cred-multi-check', checked: checked ? true : null });
    cb.checked = checked;
    cb.addEventListener('change', onToggle);
    return h('li', { class: `cred-combo-option cred-multi-option ${checked ? 'is-selected' : ''}`.trim(), role: 'option', 'aria-selected': String(checked) },
      h('label', { class: 'cred-multi-label' },
        cb,
        h('span', { class: 'cred-combo-opt-label' }, label)),
      meta ? h('span', { class: 'cred-combo-opt-meta' }, meta) : null);
  }

  function paint() {
    const rows = [
      optionRow({
        id: 'ALL',
        label: 'All Classes',
        meta: `${totalCount} student${totalCount === 1 ? '' : 's'}`,
        checked: selected.size === 0,
        onToggle: () => {
          selected = new Set();
          commit();
        },
      }),
      ...items.map((it) => optionRow({
        id: it.id,
        label: it.label,
        meta: `${it.count} student${it.count === 1 ? '' : 's'}`,
        checked: selected.has(it.id),
        onToggle: () => {
          if (selected.has(it.id)) selected.delete(it.id);
          else selected.add(it.id);
          // Selecting every class is the same as All Classes
          if (selected.size === items.length) selected = new Set();
          commit();
        },
      })),
    ];
    list.replaceChildren(...rows);
  }

  function commit() {
    paint();
    syncDisplay();
    onChange?.(new Set(selected));
  }

  function toggleOpen() {
    if (isDisabled) return;
    setOpen(!isOpen);
  }

  display.addEventListener('click', toggleOpen);
  display.addEventListener('keydown', (e) => {
    if (isDisabled) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      list.querySelector('input')?.focus();
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  });
  chevronBtn.addEventListener('mousedown', (e) => e.preventDefault());
  chevronBtn.addEventListener('click', toggleOpen);

  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) {
      e.stopPropagation();
      setOpen(false);
      display.focus();
    }
  });
  root.addEventListener('focusout', (e) => {
    if (!root.contains(e.relatedTarget)) setOpen(false);
  });
  document.addEventListener('mousedown', (e) => {
    if (isOpen && !root.contains(e.target)) setOpen(false);
  });

  return {
    el: root,
    /** Load the class list for a school (resets selection to All Classes). */
    setItems(nextItems, total) {
      items = nextItems;
      totalCount = total;
      selected = new Set([...selected].filter((id) => items.some((it) => it.id === id)));
      isDisabled = false;
      display.disabled = false;
      chevronBtn.disabled = false;
      root.classList.remove('is-disabled');
      paint();
      syncDisplay();
    },
    reset() {
      selected = new Set();
      items = [];
      totalCount = 0;
      isDisabled = true;
      display.disabled = true;
      chevronBtn.disabled = true;
      root.classList.add('is-disabled');
      display.placeholder = 'Select a School first...';
      setOpen(false);
      list.replaceChildren();
      syncDisplay();
    },
    getSelected: () => new Set(selected),
  };
}

function renderStudentSection(manifestSchools) {
  const schools = manifestSchools.filter((s) => s.studentCount > 0);
  const state = {
    school: null,
    classIds: new Set(), // empty = All Classes
    batch: 'ALL',
    downloading: false,
  };

  const batchRow = h('div', { class: 'cred-batch-row', hidden: true });
  const helperNote = h('p', { class: 'cred-helper-note' });
  const statusBanner = h('div', { class: 'cred-inline-status', hidden: true });

  const downloadBtn = h('button', {
    type: 'button',
    class: 'btn btn-primary cred-cta-btn',
    disabled: true,
  }, icon('download', { size: 18 }), h('span', null, 'Download Student Credentials'));

  function setStatus(type, msg) {
    if (!msg) {
      statusBanner.hidden = true;
      statusBanner.replaceChildren();
      return;
    }
    statusBanner.className = `cred-inline-status is-${type}`;
    statusBanner.replaceChildren(
      icon(type === 'success' ? 'check' : type === 'error' ? 'alert-circle' : 'info', { size: 17 }),
      h('span', null, msg),
    );
    statusBanner.hidden = false;
  }

  function classCount(cls, batchKey) {
    if (!cls) return 0;
    if (batchKey === 'ALL') return cls.total;
    return cls.batches?.[batchKey] || 0;
  }

  function schoolTotal() {
    if (!state.school) return 0;
    return state.batch === 'ALL'
      ? state.school.studentCount
      : (state.school.batchCounts?.[state.batch] || 0);
  }

  function getSelectedCount() {
    if (!state.school) return 0;
    if (!state.classIds.size) return schoolTotal();
    return state.school.classes
      .filter((c) => state.classIds.has(c.id))
      .reduce((sum, c) => sum + classCount(c, state.batch), 0);
  }

  const classSelect = MultiClassSelect({
    ariaLabel: 'Select one or more classes, or all classes',
    onChange(ids) {
      state.classIds = ids;
      setStatus(null, '');
      updateUi();
    },
  });

  function refreshClassItems() {
    if (!state.school) return;
    const items = state.school.classes
      .map((c) => ({ id: c.id, label: c.label, count: classCount(c, state.batch) }))
      .filter((it) => it.count > 0);
    classSelect.setItems(items, schoolTotal());
    state.classIds = classSelect.getSelected();
  }

  const schoolSelect = ComboDropdown({
    id: 'student-school-select',
    placeholder: 'Choose a School...',
    ariaLabel: 'Select school for student credentials',
    emptyText: 'No Aditya Birla school found matching your search.',
    getOptions(query) {
      const q = normalize(query);
      const list = q
        ? schools.filter((s) => normalize(s.name).includes(q))
        : schools;
      return list.map((s) => ({
        value: s.slug,
        label: s.name,
        meta: `${s.studentCount} students`,
        data: s,
      }));
    },
    onSelect(opt) {
      state.school = opt.data;
      state.classIds = new Set();
      state.batch = 'ALL';
      setStatus(null, '');
      classSelect.reset();
      refreshClassItems();
      renderBatchPills();
      updateUi();
    },
    onClear() {
      resetStudentCard({ focusSchool: false });
    },
  });

  function renderBatchPills() {
    if (!state.school || !Array.isArray(state.school.batches) || state.school.batches.length <= 1) {
      batchRow.hidden = true;
      batchRow.replaceChildren();
      return;
    }

    const batchesDesc = [...state.school.batches].sort((a, b) => b.localeCompare(a));
    const options = [
      { key: 'ALL', label: `All Batches (${state.school.studentCount})` },
      ...batchesDesc.map((b) => ({
        key: b,
        label: `${b} Batch (${state.school.batchCounts?.[b] || 0})`,
      })),
    ];

    batchRow.replaceChildren(
      h('span', { class: 'cred-batch-label' }, 'Batch:'),
      h('div', { class: 'cred-batch-pills', role: 'group', 'aria-label': 'Filter student batch' },
        ...options.map((item) =>
          h('button', {
            type: 'button',
            class: `cred-batch-pill ${state.batch === item.key ? 'is-active' : ''}`.trim(),
            'aria-pressed': state.batch === item.key ? 'true' : 'false',
            onClick: () => {
              state.batch = item.key;
              setStatus(null, '');
              refreshClassItems(); // drops classes that have no students in this batch
              renderBatchPills();
              updateUi();
            },
          }, item.label))),
    );
    batchRow.hidden = false;
  }

  function updateUi() {
    if (!state.school) {
      helperNote.textContent = 'Select an Aditya Birla school to download student IDs and passwords for all classes or only the classes you choose (2 fields only: Student ID & Password).';
      downloadBtn.disabled = true;
      return;
    }

    const count = getSelectedCount();
    let scopeLabel = 'All Classes';
    if (state.classIds.size) {
      const labels = state.school.classes.filter((c) => state.classIds.has(c.id)).map((c) => c.label);
      scopeLabel = labels.length <= 3 ? labels.join(', ') : `${labels.length} classes`;
    }
    const batchSuffix = state.batch === 'ALL' ? '' : ` • ${state.batch} Batch`;

    helperNote.replaceChildren(
      'Ready to download ',
      h('strong', null, `${state.school.name} — ${scopeLabel}${batchSuffix}`),
      ` (${count} student${count === 1 ? '' : 's'}) as Excel (.xlsx) with 2 fields only: `,
      h('strong', null, 'Student ID & Password'),
      '.',
    );
    downloadBtn.disabled = state.downloading || count === 0;
  }

  function resetStudentCard({ focusSchool = true } = {}) {
    state.school = null;
    state.classIds = new Set();
    state.batch = 'ALL';
    state.downloading = false;
    setStatus(null, '');
    batchRow.hidden = true;
    batchRow.replaceChildren();
    schoolSelect.clear({ focus: focusSchool, silent: true });
    classSelect.reset();
    updateUi();
  }

  async function handleDownload() {
    if (!state.school || state.downloading) return;
    state.downloading = true;
    setStatus(null, '');
    downloadBtn.disabled = true;
    downloadBtn.replaceChildren(
      icon('loader', { size: 18, cls: 'is-spinning' }),
      h('span', null, 'Preparing Excel…'),
    );

    try {
      const schoolData = await loadSchoolStudents(state.school.slug);
      const rows = [];

      for (const cls of schoolData.classes || []) {
        if (state.classIds.size && !state.classIds.has(cls.id)) continue;
        for (const [batchKey, list] of Object.entries(cls.batches || {})) {
          if (state.batch !== 'ALL' && batchKey !== state.batch) continue;
          for (const pair of list) {
            // Strictly 2 fields only: Student ID and Password
            rows.push([pair[0], pair[1]]);
          }
        }
      }

      if (!rows.length) {
        setStatus('error', 'No student records matched the selected school and classes.');
        return;
      }

      const ids = [...state.classIds];
      const scopeSeg = !ids.length
        ? 'All_Classes'
        : ids.length <= 4
          ? `Class_${ids.map(safeFileSegment).join('_')}`
          : `${ids.length}_Classes`;
      const batchSeg = state.batch === 'ALL' ? '' : `_${state.batch}`;
      const filename = `${safeFileSegment(state.school.name)}_${scopeSeg}${batchSeg}_Student_Credentials.xlsx`;

      const blob = buildXlsxBlob({
        sheetName: 'Student Credentials',
        headers: ['Student ID', 'Password'],
        rows,
        colWidths: [38, 20],
      });
      triggerBlobDownload(blob, filename);

      setStatus('success', `Downloaded ${filename} (${rows.length} student${rows.length === 1 ? '' : 's'} — Student ID & Password only).`);
      toast(`Downloaded credentials (${rows.length} students)`);
    } catch (err) {
      console.error('[getCredentials] Student Excel export failed:', err);
      const msg = 'Could not load student credentials right now. Please check your connection and try again.';
      setStatus('error', msg);
      toast(msg, { type: 'error' });
    } finally {
      state.downloading = false;
      downloadBtn.replaceChildren(
        icon('download', { size: 18 }),
        h('span', null, 'Download Student Credentials'),
      );
      updateUi();
    }
  }

  downloadBtn.addEventListener('click', handleDownload);
  updateUi();

  return h('section', { class: 'cred-section', 'aria-labelledby': 'student-credentials-heading' },
    h('div', { class: 'cred-section-head' },
      h('h1', { id: 'student-credentials-heading', class: 'cred-section-title' },
        h('span', { class: 'cred-title-main' }, 'Student '),
        h('span', { class: 'cred-title-accent' }, 'Credentials')),
      h('div', { class: 'cred-title-bar', 'aria-hidden': 'true' })),

    h('div', { class: 'cred-card' },
      h('div', { class: 'cred-card-top-bar', 'aria-hidden': 'true' }),
      h('div', { class: 'cred-card-header' },
        h('span', { class: 'cred-card-kicker' }, 'Choose School & Classes'),
        h('button', {
          type: 'button',
          class: 'cred-reset-btn',
          onClick: () => resetStudentCard({ focusSchool: true }),
        }, icon('rotate-ccw', { size: 14 }), 'Reset')),

      h('div', { class: 'cred-field-group' },
        h('label', { class: 'cred-step-label', for: 'student-school-select' },
          h('span', { class: 'cred-step-badge', 'aria-hidden': 'true' }, '1'),
          h('span', null, 'Select School ', h('span', { class: 'req-star', 'aria-hidden': 'true' }, '*'))),
        schoolSelect.el),

      h('hr', { class: 'cred-dashed-sep', 'aria-hidden': 'true' }),

      h('div', { class: 'cred-field-group' },
        h('label', { class: 'cred-step-label', for: 'student-class-select' },
          h('span', { class: 'cred-step-badge', 'aria-hidden': 'true' }, '2'),
          h('span', null, 'Select Classes (all, or pick one or more) ', h('span', { class: 'req-star', 'aria-hidden': 'true' }, '*'))),
        h('div', { class: 'cred-action-row' },
          classSelect.el,
          downloadBtn),
        batchRow,
        helperNote,
        statusBanner)));
}

function renderTeacherSection(manifestSchools, adobeUrl) {
  const schools = manifestSchools.filter((s) => s.teacherCount > 0);
  const state = {
    school: null,
    teachers: [],
    loadingTeachers: false,
    selectedTeacher: null,
    revealedTeacher: null,
    passwordVisible: false,
  };
  let loadSeq = 0;

  const helperNote = h('p', { class: 'cred-helper-note' });
  const statusBanner = h('div', { class: 'cred-inline-status', hidden: true });
  const revealHost = h('div', { 'aria-live': 'polite' });

  const getCredsBtn = h('button', {
    type: 'button',
    class: 'btn btn-primary cred-cta-btn',
    disabled: true,
  }, icon('key', { size: 17 }), h('span', null, 'Get Credentials'));

  function setStatus(type, msg) {
    if (!msg) {
      statusBanner.hidden = true;
      statusBanner.replaceChildren();
      return;
    }
    statusBanner.className = `cred-inline-status is-${type}`;
    statusBanner.replaceChildren(
      icon(type === 'error' ? 'alert-circle' : 'info', { size: 17 }),
      h('span', null, msg),
    );
    statusBanner.hidden = false;
  }

  function matchTeachers(query) {
    const q = normalize(query);
    if (!state.teachers.length) return [];
    if (!q) return state.teachers;
    const tokens = q.split(' ').filter(Boolean);
    return state.teachers.filter((t) => {
      const hay = normalize(`${t.n} ${t.d || ''}`);
      return tokens.every((tok) => hay.includes(tok));
    });
  }

  function renderRevealedCredentials(teacher) {
    if (!teacher || !state.school) {
      revealHost.replaceChildren();
      return;
    }
    state.passwordVisible = false;
    const pwdDisplay = h('div', { class: 'credential-display is-masked' }, '••••••••••••');

    const togglePwdBtn = h('button', {
      type: 'button',
      class: 'btn btn-secondary btn-sm',
      'aria-label': 'Show password',
      'aria-pressed': 'false',
    }, icon('eye', { size: 17 }));

    togglePwdBtn.addEventListener('click', () => {
      state.passwordVisible = !state.passwordVisible;
      if (state.passwordVisible) {
        pwdDisplay.textContent = teacher.p;
        pwdDisplay.classList.remove('is-masked');
        togglePwdBtn.replaceChildren(icon('eye-off', { size: 17 }));
        togglePwdBtn.setAttribute('aria-label', 'Hide password');
        togglePwdBtn.setAttribute('aria-pressed', 'true');
      } else {
        pwdDisplay.textContent = '••••••••••••';
        pwdDisplay.classList.add('is-masked');
        togglePwdBtn.replaceChildren(icon('eye', { size: 17 }));
        togglePwdBtn.setAttribute('aria-label', 'Show password');
        togglePwdBtn.setAttribute('aria-pressed', 'false');
      }
    });

    const copyIdBtn = h('button', {
      type: 'button',
      class: 'btn btn-secondary btn-sm',
    }, icon('copy', { size: 15 }), 'Copy ID');

    copyIdBtn.addEventListener('click', async () => {
      const ok = await copyText(teacher.i);
      toast(ok ? 'Teacher ID copied!' : 'Could not copy Teacher ID.', { type: ok ? 'success' : 'error' });
    });

    const copyPwdBtn = h('button', {
      type: 'button',
      class: 'btn btn-secondary btn-sm',
    }, icon('copy', { size: 15 }), 'Copy Password');

    copyPwdBtn.addEventListener('click', async () => {
      const ok = await copyText(teacher.p);
      toast(ok ? 'Password copied!' : 'Could not copy password.', { type: ok ? 'success' : 'error' });
    });

    const card = h('div', { class: 'cred-reveal-box' },
      h('div', { class: 'cred-reveal-top' },
        h('div', { class: 'cred-reveal-identity' },
          h('strong', null, teacher.d || teacher.n),
          h('span', null, state.school.name)),
        h('span', { class: 'cred-role-badge' }, icon('user', { size: 13 }), teacher.r || 'Teacher')),

      h('div', { class: 'cred-reveal-fields' },
        h('div', { class: 'credential-field' },
          h('label', { class: 'field-label' }, 'Teacher ID (Login Email)'),
          h('div', { class: 'credential-row' },
            h('div', { class: 'credential-display' }, teacher.i),
            copyIdBtn)),
        h('div', { class: 'credential-field' },
          h('label', { class: 'field-label' }, 'Password'),
          h('div', { class: 'credential-row' },
            pwdDisplay,
            togglePwdBtn,
            copyPwdBtn))),

      h('div', { class: 'cred-reveal-actions' },
        h('span', { class: 'cred-reveal-privacy' },
          icon('lock', { size: 15 }),
          'Confidential: For your personal use only. Do not share with anyone.'),
        h('a', {
          href: adobeUrl,
          target: '_blank',
          rel: 'noopener noreferrer',
          class: 'btn btn-primary btn-sm',
        }, 'Open Adobe Express Login', icon('external', { size: 15 }))));

    revealHost.replaceChildren(card);
  }

  const teacherSelect = ComboDropdown({
    id: 'teacher-search-input',
    placeholder: 'Select your name...',
    ariaLabel: 'Select teacher name',
    prefix: h('span', { class: 'cred-teacher-prefix' }, 'Teacher'),
    emptyText: 'No matching teacher found in this school.',
    disabled: true,
    getOptions(query) {
      return matchTeachers(query).map((t) => ({
        value: t.i,
        label: t.d || t.n,
        meta: t.r && t.r !== 'Teacher' ? t.r : '',
        data: t,
      }));
    },
    onSelect(opt) {
      state.selectedTeacher = opt.data;
      setStatus(null, '');
      updateTeacherUi();
      resolveAndRevealTeacher();
    },
    onClear() {
      state.selectedTeacher = null;
      state.revealedTeacher = null;
      revealHost.replaceChildren();
      setStatus(null, '');
      updateTeacherUi();
    },
    onQueryChange() {
      state.selectedTeacher = null;
      state.revealedTeacher = null;
      revealHost.replaceChildren();
      setStatus(null, '');
      updateTeacherUi();
    },
  });

  const schoolSelect = ComboDropdown({
    id: 'teacher-school-select',
    placeholder: 'Choose a School...',
    ariaLabel: 'Select school for teacher credentials',
    emptyText: 'No Aditya Birla school found matching your search.',
    getOptions(query) {
      const q = normalize(query);
      const list = q
        ? schools.filter((s) => normalize(s.name).includes(q))
        : schools;
      return list.map((s) => ({
        value: s.slug,
        label: s.name,
        meta: `${s.teacherCount} educator${s.teacherCount === 1 ? '' : 's'}`,
        data: s,
      }));
    },
    async onSelect(opt) {
      const seq = ++loadSeq;
      state.school = opt.data;
      state.teachers = [];
      state.selectedTeacher = null;
      state.revealedTeacher = null;
      state.loadingTeachers = true;
      revealHost.replaceChildren();
      setStatus(null, '');
      teacherSelect.clear({ focus: false, silent: true });
      teacherSelect.setDisabled(true, 'Loading educators…');
      updateTeacherUi();

      try {
        const data = await loadSchoolTeachers(state.school.slug);
        if (seq !== loadSeq) return;
        state.teachers = data.teachers || [];
        state.loadingTeachers = false;
        teacherSelect.setDisabled(false, 'Select your name...');
        updateTeacherUi();
        requestAnimationFrame(() => teacherSelect.focus());
      } catch (err) {
        if (seq !== loadSeq) return;
        state.loadingTeachers = false;
        teacherSelect.setDisabled(true, 'Could not load teachers');
        setStatus('error', 'Could not load teacher records right now. Please try again.');
        updateTeacherUi();
      }
    },
    onClear() {
      resetTeacherCard({ focusSchool: false });
    },
  });

  function resolveAndRevealTeacher() {
    if (!state.school || state.loadingTeachers) return;

    if (state.selectedTeacher) {
      state.revealedTeacher = state.selectedTeacher;
      setStatus(null, '');
      renderRevealedCredentials(state.revealedTeacher);
      return;
    }

    const rawQuery = String(teacherSelect.getValue() || '').trim();
    const q = normalize(rawQuery);
    if (!q) {
      setStatus('error', 'Please select your name from the dropdown first.');
      teacherSelect.focus();
      return;
    }

    const matches = matchTeachers(rawQuery);
    if (matches.length === 1) {
      const only = matches[0];
      teacherSelect.setSelection({
        value: only.i,
        label: only.d || only.n,
        data: only,
      }, { silent: true });
      state.selectedTeacher = only;
      state.revealedTeacher = only;
      setStatus(null, '');
      renderRevealedCredentials(only);
      return;
    }

    if (matches.length > 1) {
      setStatus('info', `${matches.length} educators match "${rawQuery}" in ${state.school.name}. Please choose your name from the dropdown list above.`);
      teacherSelect.focus();
      teacherSelect.setOpen(true);
      teacherSelect.paint(rawQuery);
      return;
    }

    setStatus('error', `No matching educator found for "${rawQuery}" in ${state.school.name}. Please pick your name from the dropdown list.`);
    teacherSelect.focus();
  }

  function updateTeacherUi() {
    if (!state.school) {
      helperNote.textContent = 'Select a School first, then choose your name from the teacher list.';
      getCredsBtn.disabled = true;
      return;
    }
    if (state.loadingTeachers) {
      helperNote.textContent = `Loading educators for ${state.school.name}…`;
      getCredsBtn.disabled = true;
      return;
    }
    helperNote.replaceChildren(
      'Choose your name from the ',
      h('strong', null, state.school.name),
      ` list (${state.teachers.length} teachers). You can also type to filter the list.`,
    );
    const hasQueryOrPick = Boolean(state.selectedTeacher || String(teacherSelect.getValue() || '').trim().length >= 1);
    getCredsBtn.disabled = !hasQueryOrPick;
  }

  function resetTeacherCard({ focusSchool = true } = {}) {
    loadSeq++;
    state.school = null;
    state.teachers = [];
    state.loadingTeachers = false;
    state.selectedTeacher = null;
    state.revealedTeacher = null;
    setStatus(null, '');
    revealHost.replaceChildren();
    schoolSelect.clear({ focus: focusSchool, silent: true });
    teacherSelect.clear({ focus: false, silent: true });
    teacherSelect.setDisabled(true, 'Select a School first...');
    updateTeacherUi();
  }

  getCredsBtn.addEventListener('click', resolveAndRevealTeacher);
  teacherSelect.input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.defaultPrevented) {
      e.preventDefault();
      resolveAndRevealTeacher();
    }
  });

  teacherSelect.setDisabled(true, 'Select a School first...');
  updateTeacherUi();

  return h('section', { class: 'cred-section', 'aria-labelledby': 'teacher-credentials-heading' },
    h('div', { class: 'cred-section-head' },
      h('h2', { id: 'teacher-credentials-heading', class: 'cred-section-title' },
        h('span', { class: 'cred-title-main' }, 'Teacher '),
        h('span', { class: 'cred-title-accent' }, 'Credentials')),
      h('div', { class: 'cred-title-bar', 'aria-hidden': 'true' })),

    h('div', { class: 'cred-card' },
      h('div', { class: 'cred-card-top-bar', 'aria-hidden': 'true' }),
      h('div', { class: 'cred-card-header' },
        h('span', { class: 'cred-card-kicker' }, 'Choose School & Teacher'),
        h('button', {
          type: 'button',
          class: 'cred-reset-btn',
          onClick: () => resetTeacherCard({ focusSchool: true }),
        }, icon('rotate-ccw', { size: 14 }), 'Reset')),

      h('div', { class: 'cred-field-group' },
        h('label', { class: 'cred-step-label', for: 'teacher-school-select' },
          h('span', { class: 'cred-step-badge', 'aria-hidden': 'true' }, '1'),
          h('span', null, 'Select School ', h('span', { class: 'req-star', 'aria-hidden': 'true' }, '*'))),
        schoolSelect.el),

      h('hr', { class: 'cred-dashed-sep', 'aria-hidden': 'true' }),

      h('div', { class: 'cred-field-group' },
        h('label', { class: 'cred-step-label', for: 'teacher-search-input' },
          h('span', { class: 'cred-step-badge', 'aria-hidden': 'true' }, '2'),
          h('span', null, 'Select Teacher Name ', h('span', { class: 'req-star', 'aria-hidden': 'true' }, '*'))),
        h('div', { class: 'cred-action-row' },
          teacherSelect.el,
          getCredsBtn),
        helperNote,
        statusBanner,
        revealHost)));
}

function buildHeader(config) {
  const brand = {
    ...(config.brand || {}),
    logo: resolveAssetUrl(config.brand?.logo),
  };
  const appName = brand.appName || 'Aditya Birla X Adobe Express for Education';
  const ytCfg = config.youtubePromo;

  const ytBtn = ytCfg && ytCfg.enabled !== false && ytCfg.channelUrl
    ? h('a', {
        class: 'header-yt-btn',
        href: ytCfg.channelUrl,
        target: '_blank',
        rel: 'noopener noreferrer',
        'aria-label': `${ytCfg.navButtonLabel || 'YouTube Tutorials'} (opens in a new tab)`,
      },
      h('span', { class: 'header-yt-icon', 'aria-hidden': 'true' }, icon('play', { size: 11 })),
      h('span', null, ytCfg.navButtonLabel || 'YouTube Tutorials'))
    : null;

  return h('header', { class: 'app-header' },
    h('div', { class: 'header-container' },
      h('div', { class: 'brand cred-brand-static' },
        brand.hideNavbarLogo !== true ? brandLogo(brand, 'brand-logo', 38) : null,
        brandName(appName)),
      h('div', { class: 'header-right' },
        ytBtn)));
}

function buildFooter(config) {
  const appName = config.brand?.appName || 'Aditya Birla X Adobe Express for Education';
  return h('footer', { class: 'app-footer minimal-footer is-simple-footer' },
    h('div', { class: 'footer-container' },
      h('div', { class: 'minimal-footer-content' },
        h('span', { class: 'footer-brand-name' }, ...withX(appName)))));
}

async function initCredentialsPage() {
  applyThemeOverrides(sampleConfig.theme || {});

  const appName = sampleConfig.brand?.appName || 'Aditya Birla X Adobe Express for Education';
  document.title = `Get Credentials | ${appName}`;

  const headerRoot = document.getElementById('header-root');
  const mainRoot = document.getElementById('cred-view-root');
  const footerRoot = document.getElementById('footer-root');

  headerRoot.replaceChildren(buildHeader(sampleConfig));
  footerRoot.replaceChildren(buildFooter(sampleConfig));

  const adobeUrl = sampleConfig.brand?.adobeExpressUrl || 'https://new.express.adobe.com/';

  try {
    const manifest = await loadManifest();
    const schools = Array.isArray(manifest?.schools) ? manifest.schools : [];

    const divider = h('div', { class: 'cred-divider-wrap', 'aria-hidden': 'true' },
      h('span', { class: 'cred-divider-pill' },
        icon('presentation', { size: 14 }),
        'For Educators'));

    const securityBanner = h('div', { class: 'cred-security-footer-note', role: 'note' },
      icon('lock', { size: 18 }),
      h('span', null,
        h('strong', null, 'Confidential School Access: '),
        'This dedicated credentials portal is strictly for authorized Aditya Birla Schools teachers and administrators. Handle downloaded student credentials responsibly and never share login passwords publicly.'));

    mainRoot.replaceChildren(
      renderStudentSection(schools),
      divider,
      renderTeacherSection(schools, adobeUrl),
      securityBanner,
    );
  } catch (err) {
    console.error('[getCredentials] Failed to initialize:', err);
    mainRoot.replaceChildren(
      h('div', { class: 'cred-card', style: { textAlign: 'center', padding: '2.5rem 1.5rem' } },
        h('div', { class: 'cred-card-top-bar', 'aria-hidden': 'true' }),
        h('div', { class: 'cred-inline-status is-error', style: { justifyContent: 'center' } },
          icon('alert-circle', { size: 18 }),
          h('span', null, 'Could not load Aditya Birla school directory. Please refresh the page to try again.')),
        h('button', {
          type: 'button',
          class: 'btn btn-primary',
          style: { marginTop: '1.25rem' },
          onClick: () => window.location.reload(),
        }, icon('rotate-ccw', { size: 16 }), 'Retry')));
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCredentialsPage);
} else {
  initCredentialsPage();
}
