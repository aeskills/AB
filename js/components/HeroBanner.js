import { h } from '../utils/dom.js';
import { icon } from '../utils/icons.js';
import { withX } from '../utils/brand.js';
import { trackEvent } from '../utils/analytics.js';

/**
 * Reusable Hero Banner component.
 * - Default (centered): clean white card with animated gradient top border,
 *   pill badge, gradient title, subtitle, and pill CTA buttons.
 * - Split visual (when `brand.heroVisual` sets `bannerImage` or `mapImage`):
 *   two-column banner with optional full-bleed background or right artwork.
 */
export function HeroBanner({
  config,
  section = 'student',
  badge = '',
  title = '',
  subtitle = '',
  actions = [],
  bottomLink = null,
} = {}) {
  const heroVisual = config.brand?.heroVisual || null;
  const appName = config.brand?.appName || 'Adobe Express for Education';

  const renderAction = (act) => {
    const cls = `btn btn-pill hero-action-btn ${act.primary ? 'btn-primary' : 'btn-secondary'}`;
    if (act.href) {
      return h('a', {
        class: cls,
        href: act.href,
        target: '_blank',
        rel: 'noopener noreferrer',
        onClick: () => trackEvent('hero_cta_click', { section, label: act.label, link_type: 'external' }),
      },
      icon(act.icon || 'external', { size: 17 }),
      h('span', null, act.label));
    }
    return h('a', {
      class: cls,
      href: `#${act.route}`,
      onClick: (e) => {
        trackEvent('hero_cta_click', { section, label: act.label, link_type: 'internal' });
        if (act.targetId) {
          const el = document.getElementById(act.targetId);
          if (el) {
            e.preventDefault();
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      },
    },
    icon(act.icon || 'arrow-right', { size: 17 }),
    h('span', null, act.label));
  };

  if (!heroVisual || (!heroVisual.mapImage && !heroVisual.bannerImage)) {
    return h('section', {
      class: 'home-hero-banner',
      id: `${section}-hero`,
      'aria-label': title || appName,
    },
    badge ? h('span', { class: 'hero-badge' }, badge) : null,
    h('h1', { class: 'hero-title' }, ...withX(title || appName)),
    subtitle ? h('p', { class: 'hero-subtitle' }, subtitle) : null,
    actions.length ? h('div', { class: 'hero-ctas' }, ...actions.map(renderAction)) : null);
  }

  const textCol = h('div', { class: 'hero-text-col' },
    badge ? h('div', { class: 'hero-badge-row' }, h('span', { class: 'hero-badge' }, badge)) : null,
    h('h1', { class: 'hero-split-title' }, ...withX(title || appName)),
    subtitle ? h('p', { class: 'hero-tagline' }, subtitle) : null,
    actions.length
      ? h('div', {
          class: 'hero-actions',
          role: 'group',
          'aria-label': section === 'educator' ? 'Educator quick links' : 'Student quick links',
        }, ...actions.map(renderAction))
      : null,
    bottomLink?.href
      ? h('div', { class: 'hero-bottom-link-row' },
          h('a', {
            class: 'hero-bottom-login-link',
            href: bottomLink.href,
            target: '_blank',
            rel: 'noopener noreferrer',
            onClick: () => trackEvent('adobe_login_click', { section, location: 'hero_bottom_link' }),
          }, bottomLink.label || 'Login to Adobe Express →'))
      : null);

  const imgSrc = heroVisual.mapImage || heroVisual.bannerImage;
  const mapCol = h('div', { class: 'hero-map-col', 'aria-hidden': 'true' },
    h('div', { class: 'hero-map-glow' }),
    h('div', { class: 'hero-map-frame' },
      h('img', {
        src: imgSrc,
        alt: heroVisual.mapAlt || '',
        class: 'hero-map-img',
        loading: 'eager',
        decoding: 'async',
      })));

  const hasBg = Boolean(heroVisual.bannerImage);
  let resolvedBannerBg = '';
  if (hasBg) {
    try {
      resolvedBannerBg = new URL(heroVisual.bannerImage, window.location.href).href;
    } catch {
      resolvedBannerBg = heroVisual.bannerImage;
    }
  }
  const style = hasBg ? { '--hero-banner-bg': `url("${resolvedBannerBg}")` } : null;

  return h('section', {
    class: `hero-split-banner ${hasBg ? 'has-bg-image' : ''}`.trim(),
    id: `${section}-hero`,
    style,
    'aria-label': `Welcome to ${title || appName}`,
  },
  h('div', { class: 'hero-split-container' }, textCol, mapCol));
}
