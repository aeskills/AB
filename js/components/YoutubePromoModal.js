import { h } from '../utils/dom.js';
import { icon } from '../utils/icons.js';
import { trackEvent } from '../utils/analytics.js';
import { lockScroll, unlockScroll, pushLayer, popLayer, trapTab, isTopLayer } from './Modal.js';

/**
 * Optional arrival modal promoting a tenant's YouTube learning channel.
 * Fires once per page load / browser reload when `config.youtubePromo.enabled === true`
 * and `channelUrl` is set, with a direct 1-click YouTube Subscribe CTA (?sub_confirmation=1).
 */
let shownThisLoad = false;

function buildSubscribeUrl(rawUrl) {
  const base = String(rawUrl || '').trim();
  if (!base) return '';
  return base.includes('?') ? `${base}&sub_confirmation=1` : `${base}?sub_confirmation=1`;
}

export function showYoutubeArrivalPromo(config, { delayMs = 450 } = {}) {
  const yt = config?.youtubePromo;
  if (!yt || yt.enabled !== true || !yt.channelUrl) return;
  if (shownThisLoad) return;
  shownThisLoad = true;

  const subscribeUrl = buildSubscribeUrl(yt.channelUrl);
  const channelHandle = yt.channelHandle || yt.handle || '';
  const modalTitle = yt.modalTitle || yt.title || 'Explore Adobe Express Independently!';
  const modalDescription = yt.modalDescription || yt.description || '';

  const show = () => {
    const previouslyFocused = document.activeElement;
    let closed = false;

    const closeBtn = h('button', {
      type: 'button',
      class: 'yt-promo-close',
      'aria-label': 'Close YouTube promotion',
    }, '×');

    const subBtn = h('a', {
      href: subscribeUrl,
      target: '_blank',
      rel: 'noopener noreferrer',
      class: 'yt-promo-sub-btn',
      onClick: () => {
        trackEvent('youtube_click', { location: 'arrival_modal' });
        setTimeout(() => close(true), 180);
      },
    },
    h('span', { class: 'yt-promo-btn-play', 'aria-hidden': 'true' }, icon('play', { size: 12 })),
    h('span', null, yt.ctaLabel || 'Subscribe on YouTube'),
    icon('external', { size: 15 }));

    const skipBtn = h('button', {
      type: 'button',
      class: 'yt-promo-skip-btn',
      onClick: () => close(false),
    }, yt.skipLabel || 'Continue to Portal →');

    const chips = Array.isArray(yt.chips) && yt.chips.length
      ? h('div', { class: 'yt-promo-chips' }, ...yt.chips.map((c) => h('span', { class: 'yt-promo-chip' }, c)))
      : null;

    const card = h('div', {
      class: 'yt-promo-card',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'yt-promo-title',
      tabindex: '-1',
    },
    h('div', { class: 'yt-promo-hero' },
      closeBtn,
      h('span', { class: 'yt-promo-pill' },
        h('span', { class: 'yt-promo-live-dot', 'aria-hidden': 'true' }),
        h('span', null, yt.pillLabel || 'YOUTUBE CHANNEL')),
      h('div', { class: 'yt-promo-brand-row' },
        h('span', { class: 'yt-promo-logo-badge', 'aria-hidden': 'true' }, icon('play', { size: 22 })),
        h('div', { class: 'yt-promo-brand-text' },
          h('strong', { class: 'yt-promo-channel-name' }, yt.channelName || config.brand?.shortName || 'Learning Channel'),
          channelHandle ? h('span', { class: 'yt-promo-handle' }, channelHandle) : null))),
    h('div', { class: 'yt-promo-body' },
      h('h2', { id: 'yt-promo-title', class: 'yt-promo-title' }, modalTitle),
      modalDescription ? h('p', { class: 'yt-promo-desc' }, modalDescription) : null,
      chips,
      h('div', { class: 'yt-promo-actions' }, subBtn, skipBtn)));

    const overlay = h('div', { class: 'yt-promo-overlay' }, card);

    function onKeydown(e) {
      if (!isTopLayer(overlay)) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        close(false);
        return;
      }
      trapTab(e, card);
    }

    function close(subscribed = false) {
      if (closed) return;
      closed = true;
      document.removeEventListener('keydown', onKeydown);
      overlay.classList.remove('is-open');
      popLayer(overlay);
      unlockScroll();
      setTimeout(() => overlay.remove(), 260);
      if (previouslyFocused && previouslyFocused.isConnected && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus({ preventScroll: true });
      }
      window.dispatchEvent(new CustomEvent('edu:yt-promo-closed', { detail: { subscribed } }));
    }

    closeBtn.addEventListener('click', () => close(false));
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close(false);
    });

    const overlayRoot = document.getElementById('overlay-root') || document.body;
    overlayRoot.append(overlay);
    lockScroll();
    pushLayer(overlay);
    document.addEventListener('keydown', onKeydown);

    requestAnimationFrame(() => {
      overlay.classList.add('is-open');
      subBtn.focus({ preventScroll: true });
    });
  };

  setTimeout(show, delayMs);
}
