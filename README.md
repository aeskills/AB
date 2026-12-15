# White-Label Adobe Express for Education Portal Template

A reusable, zero-build, config-driven single-page web application (vanilla HTML + CSS + ES modules) ready to host on **GitHub Pages** or any static web host. Deploy portals for different states, districts, schools, or organisations by editing a single tenant config file and dropping assets into one folder.

---

## Project Structure

```text
/
├── index.html                  # App shell, Google Fonts, dynamic meta/PWA hooks, commented GA4 placeholder
├── manifest.webmanifest        # Static fallback PWA manifest (overridden at runtime per tenant)
├── sw.js                       # App-shell Service Worker (strictly excludes student/credential endpoints)
├── config/
│   ├── active.js               # One-line active tenant selector (supports ?tenant=<slug> override)
│   └── tenants/
│       ├── _template.js        # Fully commented blueprint with every configurable field
│       └── sample.js           # Neutral default tenant ("Your Region X Adobe Express for Education")
├── css/
│   ├── theme.css               # All design tokens (CSS custom properties), resets, keyframes
│   ├── components.css          # Reusable UI primitives (buttons, cards, modals, QR tiles, combobox, toast)
│   └── app.css                 # Shell, sticky header, drawer, mobile bottom nav, views, responsive rules
├── js/
│   ├── main.js                 # App bootstrap, service worker registration, router wiring
│   ├── router.js               # Hash SPA router, disabled-route redirects, document.title sync
│   ├── config-loader.js        # Tenant loader, theme overrides, dynamic OG/favicon/manifest, i18n, GA4
│   ├── components/             # Navbar, Footer, HeroBanner, Modal, VideoPlayer, ContentCard, AppDownload,
│   │                           # SearchableSelect, Toast, Skeleton, YoutubePromoModal
│   ├── views/                  # studentHome, studentLogin, studentActivities, appDownload,
│   │                           # educatorHome, educatorLogin, educatorCpd, notFound
│   ├── services/
│   │   ├── credentialsService.js       # Async API + client-side sliding-window rate limiter
│   │   └── adapters/
│   │       ├── mockAdapter.js          # Local JSON adapter (/data/mock/*.json)
│   │       └── sheetsAdapter.js        # Google Sheets / Apps Script Web App adapter (with TODOs)
│   └── utils/                  # dom.js, icons.js (inline SVG), brand.js, clipboard.js, analytics.js, i18n.js
├── data/
│   └── mock/
│       ├── schools.json        # 5 sample schools × 3 classes each
│       └── students.json       # 120 sample students (8 per class)
└── assets/
    ├── shared/                 # Generic fallback thumbnails & QR placeholders
    └── tenants/
        └── sample/             # Sample logo, favicon, OG image, portal thumbnails, QR images
```

---

## Local Preview

Because ES modules (`<script type="module">`) and `fetch()` require HTTP (not `file://`), start any static server from the project root:

```bash
# Using Node.js (zero install)
npx serve .

# Or using Python 3
python -m http.server 8080
```

Then open `http://localhost:8080/` (or `http://localhost:8080/?tenant=sample`).

---

## 1. Create a New Deployment from `_template.js`

1. Choose a lowercase URL-safe slug for your deployment (letters, numbers, hyphens, or underscores — for example `west-district` or `acme-edu`).
2. Copy `config/tenants/_template.js` to `config/tenants/<slug>.js`.
3. Update the `brand`, copy blocks, links, videos, and data source fields inside `config/tenants/<slug>.js`. Any omitted optional keys inherit safe defaults from `sample.js`.
4. Activate your tenant by editing the single line in `config/active.js`:
   ```js
   export const ACTIVE_TENANT = 'west-district';
   ```
5. **Preview without editing `active.js`:** append `?tenant=<slug>` to the URL (e.g. `https://your-site.github.io/portal/?tenant=west-district#/student`). If an unknown or invalid slug is requested, the app logs a console warning and falls back cleanly to `sample`.

---

## 2. Add Tenant Assets under `/assets/tenants/<slug>/`

Create `/assets/tenants/<slug>/` and place all organisation-specific media there (never reference another tenant's folder):

| File (recommended name) | Recommended Size / Format | Config Field |
| --- | --- | --- |
| `logo.svg` or `logo.png` | Square (`>= 128×128`), SVG or transparent PNG | `brand.logo` |
| `favicon.svg` or `favicon.png` | Square (`>= 192×192` for PNG PWA icon, or SVG) | `brand.favicon` |
| `og-image.png` or `og-image.svg` | `1200×630` social share card | `brand.ogImage` |
| `activities-thumb.png` (etc.) | `16:9` (`>= 640×360`), WebP / PNG / SVG | `portals.studentActivities[i].thumbnail` |
| `cpd-thumb.png` (etc.) | `16:9` (`>= 640×360`), WebP / PNG / SVG | `portals.educatorCpd[i].thumbnail` |
| `qr-android.png` or `.svg` | Square (`>= 512×512`) crisp QR code | `appDownload.<audience>.qrAndroid` |
| `qr-ios.png` or `.svg` | Square (`>= 512×512`) crisp QR code | `appDownload.<audience>.qrIos` |

> Missing logos automatically fall back to an initials monogram tile; missing thumbnails or QR images fall back to placeholders in `/assets/shared/`.

---

## 3. Switch Sections & Navigation Items On/Off

Everything in `sections` dynamically controls the header switcher, mobile drawer, mobile bottom tab bar, home hero CTAs, scrollable page sections, and hash router:

```js
sections: {
  student: {
    enabled: true,
    label: 'Student',
    items: {
      login: { enabled: true, label: 'How to Login', short: 'Login', icon: 'log-in' },
      activities: { enabled: true, label: 'Student Activities', short: 'Activities', icon: 'sparkles' },
      app: { enabled: false, label: 'Download the App', short: 'Get App', icon: 'smartphone' },
    },
  },
  educator: {
    enabled: false, // Hides the Student/Educator switcher & redirects #/educator -> #/student
  },
},
```

- Disabling `educator` (or `student`) hides the top segmented switcher automatically and redirects direct visits to that section to the first enabled route.
- Disabling an individual item (e.g. `activities`, `cpd`, or `app`) removes it from navigation and redirects direct deep links (e.g. `#/student/app`) to the first enabled route.
- Disabling `credentials.enabled: false` removes the 3-step school/class/student lookup wizard from **How to Login**, leaving only the tutorial video and editable login steps.

---

## 4. Add Portal Cards, Videos, QR Codes & Store Links

### Portal Cards (`portals.studentActivities` & `portals.educatorCpd`)
Add any number of cards with any labels and external URLs (query strings are preserved cleanly). Each card is fully clickable and opens in a new tab with `rel="noopener noreferrer"`:

```js
portals: {
  studentActivities: [
    {
      title: 'Weekly Design Challenges',
      description: 'Guided poster, video, and presentation briefs.',
      thumbnail: 'assets/tenants/west-district/challenges-thumb.png',
      link: 'https://example.org/challenges?state=west&term=2026',
      buttonLabel: 'Open Challenges',
      badge: 'Featured',        // Optional top-right corner badge
      badgeVariant: 'teal',     // 'red' | 'blue' | 'teal' | 'amber'
      tags: ['Posters', 'Video', 'Certificates'], // Optional pills
    },
  ],
  educatorCpd: [ /* ... */ ],
},
```

- **1 card** automatically renders in a wide two-column featured showcase layout.
- **2 or 4 cards** render in a 2-column grid; **3, 5, 6+ cards** render in a 3-column grid.

### Tutorial Videos (`videos`)
Leave a key empty (`''`) to display the polished **"Tutorial video coming soon"** slot. Set any supported URL to auto-render a lazy-loaded responsive `16:9` player:

- **YouTube:** `https://www.youtube.com/watch?v=...`, `https://youtu.be/...`, `/shorts/...`, or `/embed/...` (embedded via privacy-enhanced `youtube-nocookie.com`)
- **Google Drive:** `https://drive.google.com/file/d/<FILE_ID>/view`
- **Vimeo:** `https://vimeo.com/<VIDEO_ID>`
- **Direct video file:** `https://.../tutorial.mp4` (or `.webm` / `.ogg`)

### QR Codes & Store Links (`appDownload.student` & `appDownload.educator`)
Configure `playStoreUrl`, `appStoreUrl`, `qrAndroid`, `qrIos`, `loginHelpText`, and `loginHelpVideo` independently for students and educators. Clicking any QR tile opens an enlarged scan modal; clicking the login help button opens the tutorial video modal.

---

## 5. Change Theme Colours Safely

All colours, gradients, typography, radii, and shadows are defined as CSS custom properties in `css/theme.css`. To keep the exact default design, leave `theme: {}` empty.

To customise a tenant safely, override only high-level semantic tokens in `config/tenants/<slug>.js`:

```js
theme: {
  navy: '#1E3A8A',      // Sticky header, headings, store buttons (auto-derives navyDeep & navySoft)
  primary: '#D97706',   // Primary CTA buttons & focus ring (auto-derives primaryHover)
  accent: '#0F766E',    // Active switcher tab, step progress, badges (auto-derives soft/border/ink)
  bgMain: '#F8FAFC',    // Page background
  radiusXl: '12px',     // Card/modal corner radius
  fontHeading: "'Plus Jakarta Sans', sans-serif",
  fontBody: "'Inter', sans-serif",
},
```

**Contrast & Accessibility Guidelines:**
- Ensure `navy` and `primary` maintain at least **4.5:1** contrast against `#FFFFFF` text.
- Ensure `accent` maintains at least **4.5:1** contrast against `#FFFFFF` (active switch pill, step bubbles) and soft `#F0FDFA` badge backgrounds.
- You can also pass any raw CSS variable from `css/theme.css` directly (e.g. `'--shadow-panel': '...'`).

---

## 6. Connect Real Student Data

All credential lookups are isolated inside `js/services/credentialsService.js` with two adapters:
- `mockAdapter` (`dataSource: 'mock'`) — reads `/data/mock/schools.json` and `/data/mock/students.json`
- `sheetsAdapter` (`dataSource: 'sheets'`) — calls a deployed Google Apps Script Web App (`credentials.sheetsEndpoint`)

### Mock JSON Data Shape

**`data/mock/schools.json`**
```json
[
  {
    "id": "SCH01",
    "code": "SCH01",
    "name": "Sample Government High School",
    "town": "Central Town",
    "district": "Central District",
    "classes": [
      { "id": "SCH01-6A", "label": "Class 6 - A", "grade": "6", "section": "A", "studentCount": 8 }
    ]
  }
]
```

**`data/mock/students.json`**
```json
[
  {
    "id": "STU-SCH01-6A-01",
    "schoolId": "SCH01",
    "classId": "SCH01-6A",
    "className": "Class 6 - A",
    "rollNo": 1,
    "admissionNo": "SCH01-6A-01",
    "name": "Aarav Sharma",
    "loginId": "aarav.sharma01@sch01.edu.example",
    "password": "Express#6011"
  }
]
```

### Google Sheets Columns & Apps Script Endpoint Contract

Create a Google Sheet with three tabs:

1. **`Schools`** columns: `id` | `code` | `name` | `town` | `district`
2. **`Classes`** columns: `id` | `schoolId` | `label` | `grade` | `section` | `studentCount`
3. **`Students`** columns: `id` | `schoolId` | `classId` | `className` | `rollNo` | `admissionNo` | `name` | `loginId` | `password`

Deploy a Google Apps Script Web App whose `doGet(e)` returns JSON `{ "ok": true, "data": ... }` for four actions:

| Query Parameters | Expected `data` Payload | Security Rule |
| --- | --- | --- |
| `?action=getSchools&q=<query>` | `[{ id, name, district, town, code }]` | Filter server-side |
| `?action=getClasses&schoolId=<id>` | `[{ id, label, grade, section, studentCount }]` | Match `schoolId` |
| `?action=getStudents&schoolId=<id>&classId=<id>&q=<query>` | `[{ id, name, rollNo, admissionNo, classId, className }]` | **NEVER return `loginId` or `password`** |
| `?action=getCredentials&studentId=<id>` | `{ id, name, schoolName, className, rollNo, studentId, password }` | Fetch single student on demand; rate-limit server-side too |

Then update your tenant config:
```js
credentials: {
  enabled: true,
  dataSource: 'sheets',
  sheetsEndpoint: 'https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec',
  rateLimit: { max: 10, windowMinutes: 10 },
  privacyNote: 'Your credentials are only for your personal use. Do not share them with anyone.',
},
```

> **Service Worker & Privacy Guarantee:** `sw.js` caches only the static app shell and explicitly bypasses cache for `/data/`, `schools.json`, `students.json`, `credentials`, `script.google.com`, and Google Analytics URLs. GA4 analytics (`js/utils/analytics.js`) never transmits student names, school names, roll numbers, or credentials.

---

## 7. Deploy to GitHub Pages

No build step is needed — GitHub Pages serves the repository directly.

### Option A — One Repository per Tenant (Recommended for Clean Branded URLs)
1. Create a new GitHub repository (e.g. `west-district-express`) and push this template.
2. Add `config/tenants/west-district.js` and `/assets/tenants/west-district/`.
3. Set `export const ACTIVE_TENANT = 'west-district';` in `config/active.js`.
4. Optionally remove `data/mock/students.json` if using live Google Sheets (`dataSource: 'sheets'`).
5. In GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch → `main` / `(root)` → Save**.
6. Your portal is live at `https://<org>.github.io/west-district-express/`.

### Option B — One Shared Repository for Multiple Tenants (`?tenant=`)
1. Keep all tenant files under `/config/tenants/<slug>.js` and `/assets/tenants/<slug>/`.
2. Leave `config/active.js` set to your default tenant (e.g. `'sample'`).
3. Enable GitHub Pages on the repository (`main` / `(root)`).
4. Share tenant-specific URLs with query overrides:
   - `https://<org>.github.io/portal/?tenant=region-a#/student`
   - `https://<org>.github.io/portal/?tenant=region-b#/educator`

---

## Routes Reference

| Hash Route | View Module | Purpose |
| --- | --- | --- |
| `#/student` | `js/views/studentHome.js` | Student Home stream (Hero → Login → Activities → App) |
| `#/student/login` | `js/views/studentLogin.js` | Deep link to How to Login (Credentials + Video + Steps) |
| `#/student/activities` | `js/views/studentActivities.js` | Deep link to Student Activities portal cards |
| `#/student/app` | `js/views/appDownload.js` | Deep link to Student App Download & QR tiles |
| `#/educator` | `js/views/educatorHome.js` | Educator Home stream (Hero → Teacher Login → CPD → App) |
| `#/educator/login` | `js/views/educatorLogin.js` | Deep link to Teacher Login (Video + Steps) |
| `#/educator/cpd` | `js/views/educatorCpd.js` | Deep link to Teacher Training / CPD cards & video |
| `#/educator/app` | `js/views/appDownload.js` | Deep link to Educator App Download & QR tiles |
| Any unknown hash | `js/views/notFound.js` | Friendly 404 screen with "Go home" CTA |
