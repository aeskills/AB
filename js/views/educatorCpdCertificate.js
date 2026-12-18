import { h } from '../utils/dom.js';
import { FeaturedContentCard } from '../components/ContentCard.js';

export default function renderEducatorCpdCertificate({ config, standalone = true }) {
  const copy = config.educator?.cpdCertificate || {};
  const card = copy.card;
  if (!card) return null;

  const header = standalone
    ? h('section', { class: 'page-header' },
        copy.badge ? h('span', { class: 'hero-badge' }, copy.badge) : null,
        h('h1', { class: 'page-title' }, copy.title || 'CPD Quick Certificate Guide'),
        copy.description ? h('p', { class: 'page-lead' }, copy.description) : null)
    : h('div', { class: 'stream-section-header' },
        copy.badge ? h('span', { class: 'hero-badge' }, copy.badge) : null,
        h('h2', { class: 'stream-section-title' }, copy.title || 'CPD Quick Certificate Guide'),
        copy.description ? h('p', { class: 'stream-section-lead' }, copy.description) : null);

  return h('section', {
    class: `educator-cpd-certificate-view ${standalone ? '' : 'stream-section'}`.trim(),
    id: 'teacher-cpd-certificate',
    'aria-label': copy.title || 'CPD Quick Certificate Guide',
  },
  header,
  h('div', { class: 'section-block' },
    FeaturedContentCard(card, { section: 'educator' })));
}
