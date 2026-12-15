/**
 * ============================================================================
 *  TENANT CONFIGURATION TEMPLATE
 * ============================================================================
 *  How to create a new deployment for a state, organisation, or client:
 *    1. Duplicate this file to `/config/tenants/<slug>.js` (lowercase letters,
 *       numbers, hyphens or underscores — e.g. `acme-edu.js`).
 *    2. Add tenant assets (logo, favicon, og-image, card thumbnails, QR codes)
 *       under `/assets/tenants/<slug>/`.
 *    3. Point `/config/active.js` to your slug:
 *         export const ACTIVE_TENANT = '<slug>';
 *       Or preview immediately without changing active.js by opening:
 *         index.html?tenant=<slug>
 *
 *  Any omitted optional keys inherit sensible defaults from `sample.js`.
 *  Leave `theme: {}` empty to keep the exact default reference look.
 * ============================================================================
 */

export default {
  /* --------------------------------------------------------------------------
   * 1. BRANDING & METADATA
   * ----------------------------------------------------------------------- */
  brand: {
    // Full title shown in the navbar, footer, browser tab, and PWA manifest.
    // Using " X " highlights the separator in red automatically.
    appName: 'Your Region X Adobe Express for Education',

    // Short label used for mobile homescreen / PWA install icon.
    shortName: 'Your Region X Express',

    // Human-readable region, state, or organisation name.
    regionName: 'Your Region',

    // Meta description & Open Graph summary.
    tagline: 'Help for students and educators in Your Region: find your Adobe Express login, explore creative activities, train with CPD and download the app.',

    // Path to logo image inside /assets/tenants/<slug>/.
    // If empty or missing, renders an automatic initials monogram badge.
    logo: 'assets/tenants/sample/logo.svg',
    logoLabel: 'Your Region X Adobe Express Logo',

    // Set true to hide the logo tile in the header and show text-only brand name.
    hideNavbarLogo: false,

    // Favicon & touch icon (SVG or PNG) and Open Graph preview image (1200x630).
    favicon: 'assets/tenants/sample/favicon.svg',
    ogImage: 'assets/tenants/sample/og-image.svg',

    // Footer tagline and optional legal / support details.
    footerText: 'Bringing Adobe Express creativity to every student and teacher in Your Region.',
    legalText: 'Adobe and Adobe Express are trademarks of Adobe.',
    supportEmail: 'helpdesk@yourregion-edu.example', // Optional: leave '' to hide
    supportPhone: '',                                // Optional: e.g. '+91 1800 000 000'
    simpleFooter: false,                             // Set true for a compact single-line footer

    // Target URL for "Open Adobe Express Login" buttons.
    adobeExpressUrl: 'https://new.express.adobe.com/',

    // Optional visual split-hero configuration (omit or leave null for the default centered hero):
    // heroVisual: {
    //   bannerImage: 'assets/tenants/<slug>/hero-banner.png', // Optional full-bleed background banner
    //   mapImage: 'assets/tenants/<slug>/region-visual.svg',  // Optional right-column artwork
    //   mapAlt: 'Regional schools illustration',
    // },
  },

  /* --------------------------------------------------------------------------
   * 2. THEME OVERRIDES (Optional CSS Custom Properties)
   *    Leave `{}` for the exact default Academic Navy / Civic Teal / Amber UI.
   *    Supported shorthands:
   *      navy, navyDeep, primary, primaryHover, accent, accentHover,
   *      bgMain, bgAmbient, surface, surfaceMuted, textPrimary, textSecondary,
   *      border, radiusSm, radiusMd, radiusLg, radiusTile, radiusXl,
   *      font, fontHeading, fontBody, headerBg, themeColor
   *    You can also pass any raw CSS variable key starting with `--`.
   * ----------------------------------------------------------------------- */
  theme: {
    // primary: '#D97706',
    // accent: '#0F766E',
    // navy: '#1E3A8A',
    // headerBg: '#1E3A8A',
    // bgMain: '#F8FAFC',
    // radiusXl: '12px',
    // fontHeading: "'Plus Jakarta Sans', sans-serif",
    // fontBody: "'Inter', sans-serif",
  },

  /* --------------------------------------------------------------------------
   * 3. SECTIONS & NAVIGATION TOGGLES
   *    Turning a section or nav item `enabled: false` removes it from the
   *    navbar, Student/Educator switch, mobile drawer, bottom tab bar, home
   *    page stream, and automatically redirects direct URLs to the first
   *    enabled route.
   * ----------------------------------------------------------------------- */
  sections: {
    student: {
      enabled: true,
      label: 'Student',
      groupLabel: 'For Students',
      items: {
        login: { enabled: true, label: 'How to Login', short: 'Login', icon: 'log-in' },
        activities: { enabled: true, label: 'Student Activities', short: 'Activities', icon: 'sparkles' },
        app: { enabled: true, label: 'Download the App', short: 'Get App', icon: 'smartphone' },
      },
    },
    educator: {
      enabled: true,
      label: 'Educator',
      groupLabel: 'For Educators',
      items: {
        login: { enabled: true, label: 'Teacher Login', short: 'Login', icon: 'log-in' },
        cpd: { enabled: true, label: 'Teacher Training / CPD', short: 'Training', icon: 'presentation' },
        app: { enabled: true, label: 'Download the App', short: 'Get App', icon: 'smartphone' },
      },
    },
  },

  /* --------------------------------------------------------------------------
   * 4. TUTORIAL VIDEOS
   *    Leave any URL empty (`''`) to render the polished "Tutorial video
   *    coming soon" placeholder slot automatically.
   *    Supported URL formats:
   *      - YouTube (watch?v=, youtu.be/, shorts/, embed/)
   *      - Google Drive (drive.google.com/file/d/<ID>/view)
   *      - Vimeo (vimeo.com/<ID>)
   *      - Direct MP4 / WebM / OGG video URLs
   * ----------------------------------------------------------------------- */
  videos: {
    studentLogin: '',
    studentApp: '',
    educatorLogin: '',
    educatorCpd: '',
    educatorApp: '',
  },

  /* --------------------------------------------------------------------------
   * 5. STUDENT COPY BLOCKS
   * ----------------------------------------------------------------------- */
  student: {
    home: {
      badge: 'For Students',
      title: 'Your Region X Adobe Express for Education',
      subtitle: 'Design posters, make videos and build presentations with Adobe Express. Find your login details, explore creative activities and download the app, all in one place.',
      primaryCtaLabel: 'Get my login details',
      secondaryCtaLabel: 'Explore Activities',
      bottomLoginLabel: 'Login to Adobe Express →',
    },
    login: {
      badge: 'Student Login',
      title: 'How to Login',
      description: 'Watch the walkthrough, follow the sign-in steps, and look up your school Student ID and password in three quick steps.',
      videoHeading: 'Watch the tutorial',
      videoSub: 'A quick walkthrough of signing in to Adobe Express.',
      videoTitle: 'Student Adobe Express Login Walkthrough',
      videoLabel: 'Step-by-Step Tutorial',
      videoBadge: 'Must Watch',
      videoPlaceholderTitle: 'Tutorial video coming soon',
      videoPlaceholderSub: 'A step-by-step video guide for signing in on school computers and mobile devices will appear here shortly.',
      videoPoster: '',
      loginCtaLabel: 'Open Adobe Express Login',
      stepsHeading: 'Steps to log in',
      stepsSub: 'Takes under two minutes.',
      lookupHeading: 'Get your login details',
      lookupSub: 'Find your Student ID and password in three quick steps.',
      stepLabels: ['School', 'Class', 'Find yourself'],
      schoolTitle: 'Select your school',
      schoolLabel: 'School',
      schoolPlaceholder: 'e.g. Sample Government High School, Central Town',
      schoolHelp: 'Type your school name, town or code. Use ↑ ↓ and Enter to choose.',
      schoolEmpty: 'No school found. Check the spelling or try a shorter word.',
      classTitle: 'Select your class',
      classHelp: 'Choose your class and section.',
      classEmpty: 'No classes found for this school. Please contact your teacher.',
      findTitle: 'Find yourself',
      findHelp: 'Search by your name, or enter your Roll No / Admission No.',
      nameTab: 'Search by name',
      rollTab: 'Roll / Admission No',
      nameLabel: 'Your name',
      namePlaceholder: 'Start typing your name…',
      nameMinChars: 'Type at least 2 letters of your name.',
      rollLabel: 'Roll No or Admission No',
      rollPlaceholder: 'e.g. 1 or SCH01-6A-01',
      rollRequired: 'Please enter your Roll No or Admission No.',
      findButton: 'Find me',
      studentEmpty: 'No student found, please contact your teacher.',
      backButton: 'Back',
      startOverButton: 'Start over',
      fetchingText: 'Fetching your login details…',
      modalBadge: 'Login details',
      modalTitle: 'Your login details',
      studentIdLabel: 'Student ID (Login Email)',
      passwordLabel: 'Password',
      copyIdLabel: 'Copy ID',
      copyPasswordLabel: 'Copy Password',
      copiedToast: 'Copied!',
      closeLabel: 'Close',
      errorMessage: 'We could not load this right now. Please check your internet connection and try again.',
    },
    activities: {
      badge: 'Learn by Creating',
      title: 'Student Activities',
      description: 'Explore creative learning portals, weekly design challenges and hands-on digital projects built on Adobe Express.',
      emptyMessage: 'Student activity portals will appear here soon.',
    },
    app: {},
  },

  /* --------------------------------------------------------------------------
   * 6. EDUCATOR COPY BLOCKS
   * ----------------------------------------------------------------------- */
  educator: {
    home: {
      badge: 'For Educators',
      title: 'Your Region X Adobe Express for Education',
      subtitle: 'Everything teachers need to sign in, complete certified CPD courses and bring Adobe Express creativity into every classroom.',
      primaryCtaLabel: 'Teacher Login',
      secondaryCtaLabel: 'Teacher Training / CPD',
      bottomLoginLabel: 'Sign in to Adobe Express →',
    },
    login: {
      badge: 'For Teachers',
      title: 'Teacher Login',
      description: 'Watch the quick walkthrough and follow the steps below to sign in to Adobe Express for Education.',
      lead: 'Empowering teachers in Your Region to bring creative learning into every classroom.',
      body: 'Follow this step-by-step guide to sign in with your official educator account and unlock ready-to-use lesson templates, classroom worksheets and classroom-safe generative AI tools.',
      ctaLabel: 'Go to Adobe Express Login',
      ctaUrl: '', // Defaults to brand.adobeExpressUrl when empty
      videoHeading: 'Video guide',
      videoSub: 'See every step of the teacher sign-in.',
      videoTitle: 'Teacher Login Tutorial — Adobe Express for Education',
      videoLabel: 'Teacher Walkthrough',
      videoBadge: 'Must Watch',
      videoPlaceholderTitle: 'Tutorial video coming soon',
      videoPlaceholderSub: 'The educator sign-in video tutorial will appear here shortly.',
      videoPoster: '',
      stepsHeading: 'Steps to log in',
      stepsSub: 'Takes about two minutes.',
      helpNote: 'Trouble signing in? Contact your school coordinator or the regional education help desk.',
    },
    cpd: {
      badge: 'Professional Development',
      title: 'Teacher Training / CPD',
      description: 'Build your digital creativity skills and bring Adobe Express into your teaching practice.',
      videoHeading: 'Teacher tutorial',
      videoSub: 'An introduction to teaching with Adobe Express.',
      videoTitle: 'Teacher CPD Overview Video',
      videoLabel: 'CPD Overview Video',
      videoBadge: 'Recommended',
      videoPlaceholderTitle: 'Tutorial video coming soon',
      videoPlaceholderSub: 'An introduction to the educator training programme will appear here shortly.',
      videoPoster: '',
      portalsHeading: 'CPD Courses & Portals',
      portalsSub: 'Self-paced courses that you can take anytime.',
      emptyMessage: 'CPD training portals will appear here soon.',
    },
    app: {},
  },

  /* --------------------------------------------------------------------------
   * 7. PORTAL CARDS (Any number of cards, names, and links with query strings)
   *    1 card automatically renders as a wide featured showcase card;
   *    2 or 4 cards render in a balanced 2-column grid;
   *    3, 5, 6+ cards render in a 3-column grid.
   * ----------------------------------------------------------------------- */
  portals: {
    studentActivities: [
      {
        title: 'Activity Implementation Plan Portal',
        description: 'A creative learning space with weekly activities built on Adobe Express. Explore grade-wise tracks, build digital storytelling skills and earn participation certificates.',
        thumbnail: 'assets/tenants/sample/activities-thumb.svg',
        thumbnailAlt: 'Activity Implementation Plan Portal preview',
        link: 'https://new.express.adobe.com/?portal=activities&region=sample',
        buttonLabel: 'Open Activities Portal',
        badge: 'Weekly Activities',
        badgeVariant: 'red', // 'red' | 'blue' | 'teal' | 'amber'
        tags: ['Activity of the Month', 'ICT Projects (Grades 3–5)', 'Creative AI (Grades 6–10)'],
      },
    ],
    educatorCpd: [
      {
        title: 'Elevate your teaching practice with structured, certified CPD learning.',
        description: 'A self-paced professional development course designed to help educators bring digital creativity into everyday teaching through guided lessons and applied classroom projects.',
        thumbnail: 'assets/tenants/sample/cpd-thumb.svg',
        thumbnailAlt: 'Educator CPD Portal preview',
        link: 'https://new.express.adobe.com/?portal=cpd&region=sample',
        buttonLabel: 'Open CPD Portal',
        badge: 'For Teachers',
        badgeVariant: 'blue',
        tags: ['Official CPD Certification', 'Interactive Digital Pedagogy', 'Certificate on Completion'],
      },
    ],
  },

  /* --------------------------------------------------------------------------
   * 8. APP DOWNLOAD SECTIONS (Per Audience)
   * ----------------------------------------------------------------------- */
  appDownload: {
    student: {
      badge: 'Empowering Digital Creativity',
      heading: 'Create Beautiful Classroom Work With Adobe Express',
      paragraph: 'Adobe Express for Education gives students access to classroom-safe generative AI tools, ready-to-use presentation templates, poster designs, video editing features and creative worksheets.',
      playStorePrefix: 'Get it on',
      playStoreLabel: 'Google Play',
      playStoreUrl: 'https://play.google.com/store/apps/details?id=com.adobe.spark.post',
      appStorePrefix: 'Download on the',
      appStoreLabel: 'App Store',
      appStoreUrl: 'https://apps.apple.com/app/adobe-express-ai-photo-video/id1051937863',
      qrTitle: 'Scan to Download App',
      qrText: 'Point your phone camera at a code to open the store.',
      qrHint: 'Tap a code to enlarge it',
      qrAndroid: 'assets/tenants/sample/qr-android.svg',
      qrAndroidLabel: 'Android QR',
      qrAndroidAlt: 'QR code: download Adobe Express on Google Play',
      qrIos: 'assets/tenants/sample/qr-ios.svg',
      qrIosLabel: 'iOS QR',
      qrIosAlt: 'QR code: download Adobe Express on the App Store',
      loginHelpTitle: 'Need login help?',
      loginHelpText: 'Watch our step-by-step video guide to sign in easily.',
      loginHelpButton: 'Watch Login Tutorial Video',
      loginHelpModalTitle: 'Student Login Tutorial',
      loginHelpVideo: '',
    },
    educator: {
      badge: 'Empowering Digital Creativity',
      heading: 'Create Engaging Classroom Resources With Adobe Express',
      paragraph: 'Adobe Express for Education gives educators access to classroom-safe generative AI tools, ready-to-use lesson presentation templates, posters, video explainers and classroom worksheets.',
      playStorePrefix: 'Get it on',
      playStoreLabel: 'Google Play',
      playStoreUrl: 'https://play.google.com/store/apps/details?id=com.adobe.spark.post',
      appStorePrefix: 'Download on the',
      appStoreLabel: 'App Store',
      appStoreUrl: 'https://apps.apple.com/app/adobe-express-ai-photo-video/id1051937863',
      qrTitle: 'Scan to Download App',
      qrText: 'Point your phone camera at a code to open the store.',
      qrHint: 'Tap a code to enlarge it',
      qrAndroid: 'assets/tenants/sample/qr-android.svg',
      qrAndroidLabel: 'Android QR',
      qrAndroidAlt: 'QR code: download Adobe Express on Google Play',
      qrIos: 'assets/tenants/sample/qr-ios.svg',
      qrIosLabel: 'iOS QR',
      qrIosAlt: 'QR code: download Adobe Express on the App Store',
      loginHelpTitle: 'Need teacher login help?',
      loginHelpText: 'Watch our step-by-step video guide for educators.',
      loginHelpButton: 'Watch Login Tutorial Video',
      loginHelpModalTitle: 'Teacher Login Tutorial',
      loginHelpVideo: '',
    },
  },

  /* --------------------------------------------------------------------------
   * 9. EDITABLE "STEPS TO LOG IN" LISTS (Per Audience)
   * ----------------------------------------------------------------------- */
  loginSteps: {
    student: [
      { title: 'Open Adobe Express', text: 'Go to new.express.adobe.com in your browser, or open the Adobe Express app on your phone or tablet.' },
      { title: 'Tap “Log in”', text: 'Select Log in, then choose “Continue with email”.' },
      { title: 'Enter your Student ID', text: 'Type the official Student ID email provided by your school or looked up above.' },
      { title: 'Choose your school account', text: 'If prompted, pick “Company or School Account” instead of “Personal Account”.' },
      { title: 'Enter your password', text: 'Type your assigned password carefully and sign in.' },
      { title: 'Start creating', text: 'You are in! Pick a template and create your first poster, presentation or video.' },
    ],
    educator: [
      { title: 'Open Adobe Express', text: 'Go to new.express.adobe.com in your browser, or open the Adobe Express app on your device.' },
      { title: 'Tap “Log in”', text: 'Choose Log in, then select “Continue with email”.' },
      { title: 'Enter your school email', text: 'Use the official teacher email ID registered for this programme.' },
      { title: 'Choose your school account', text: 'If asked, pick “Company or School Account” rather than “Personal Account”.' },
      { title: 'Enter your password', text: 'Use the password shared by your school coordinator. Update it if prompted on first login.' },
      { title: 'Start creating', text: 'You are in! Explore education templates and set up your first class activity.' },
    ],
  },

  /* --------------------------------------------------------------------------
   * 10. CREDENTIAL LOOKUP CONFIGURATION
   *     Set `enabled: false` if your region does not use self-service lookup;
   *     the Student Login view will automatically show only the video & steps.
   * ----------------------------------------------------------------------- */
  credentials: {
    enabled: true,
    dataSource: 'mock', // 'mock' | 'sheets'
    sheetsEndpoint: '', // Paste deployed Google Apps Script Web App /exec URL when dataSource === 'sheets'
    mockData: {
      schoolsUrl: 'data/mock/schools.json',
      studentsUrl: 'data/mock/students.json',
      latencyMs: [120, 260],
    },
    searchDebounceMs: 250,
    minNameChars: 2,
    maxResults: 50,
    rateLimit: {
      max: 10,           // Max credential reveals per rolling window
      windowMinutes: 10, // Sliding window length in minutes
      searchMax: 60,     // Max search queries per rolling window
      message: 'For your safety, login details can only be looked up {max} times in {window} minutes. Please try again in {retry}.',
      searchMessage: 'Too many searches in a short time. Please wait {retry} and try again.',
    },
    privacyNote: 'Your credentials are only for your personal use. Do not share them with anyone.',
  },

  /* --------------------------------------------------------------------------
   * 11. OPTIONAL YOUTUBE CHANNEL PROMOTION (Header Button + Arrival Modal)
   *     Disabled by default. Enable and set `channelUrl` to activate.
   * ----------------------------------------------------------------------- */
  youtubePromo: {
    enabled: false,
    channelName: '',
    channelHandle: '',
    channelUrl: '',
    navButtonLabel: 'YouTube Tutorials',
    navCalloutText: 'Subscribe on YouTube to explore Adobe Express independently.',
    pillLabel: 'YOUTUBE CHANNEL',
    modalTitle: 'Explore Adobe Express Independently!',
    modalDescription: 'Subscribe to our YouTube channel for quick tutorials, AI design tips, and live learning sessions.',
    chips: ['Quick Tutorials', 'AI Creativity Tips', 'Live Sessions'],
    ctaLabel: 'Subscribe on YouTube',
    skipLabel: 'Continue to Portal →',
  },

  /* --------------------------------------------------------------------------
   * 12. ANALYTICS (Google Analytics 4)
   *     Leave empty (`''`) to disable analytics completely.
   *     Setting a valid Measurement ID (e.g. 'G-XXXXXXXXXX') injects gtag.js
   *     dynamically at runtime with privacy-first K-12 settings.
   * ----------------------------------------------------------------------- */
  analytics: {
    ga4MeasurementId: '',
  },

  /* --------------------------------------------------------------------------
   * 13. PWA / SERVICE WORKER
   * ----------------------------------------------------------------------- */
  pwa: {
    enabled: true,
    registerOnLocalhost: false,
  },

  /* --------------------------------------------------------------------------
   * 14. NOT FOUND (404) COPY
   * ----------------------------------------------------------------------- */
  notFound: {
    emoji: '🧭',
    title: 'Page not found',
    text: 'We could not find that page. It may have moved, or the link may be incomplete.',
    buttonLabel: 'Go home',
  },

  /* --------------------------------------------------------------------------
   * 15. INTERNATIONALISATION (Optional i18n Key -> String Maps)
   *     Add additional locale blocks (e.g. `hi`, `mr`, `ta`) and preview via
   *     `?lang=<code>`. Defaults to `en`.
   * ----------------------------------------------------------------------- */
  i18n: {
    defaultLocale: 'en',
    locales: {
      en: {
        'nav.skipToContent': 'Skip to main content',
        'nav.openMenu': 'Open menu',
        'nav.closeMenu': 'Close menu',
        'nav.homeShort': 'Home',
        'nav.switchLabel': 'Choose Student or Educator',
        'modal.close': 'Close',
        'modal.scanBadge': 'Scan to download',
        'modal.qrCaption': 'Open your phone camera and point it at the code.',
        'modal.openStorePrefix': 'Or open',
        'modal.videoBadge': 'Video guide',
        'card.opensNewTab': 'opens in a new tab',
        'cred.viewLogin': 'View login',
        'cred.showPassword': 'Show password',
        'cred.hidePassword': 'Hide password',
        'cred.copyError': 'Could not copy',
      },
    },
  },
};
