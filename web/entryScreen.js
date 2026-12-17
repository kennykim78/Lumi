import { t } from './i18nClient.js';
import { Mascot } from './ui/mascot.js';

/** Shared artwork and tokens from design_1215; loaded only by the gated entries. */
export function ensureEntryStyles(doc = document) {
  if (!doc.head || typeof doc.querySelector !== 'function') return false;
  if (doc.querySelector('link[data-entry-style]')) return true;
  const link = doc.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('../public/assets/entry-screens.css', import.meta.url).href;
  link.setAttribute('data-entry-style', 'true');
  doc.head.appendChild(link);
  return true;
}

export function entryHero(kind, titleKey) {
  const hero = document.createElement('div');
  hero.className = 'entry-hero';
  hero.appendChild(Mascot({ kind, size: 80 }));
  const heading = document.createElement('h2');
  heading.className = 't-h2';
  heading.textContent = t(titleKey);
  hero.appendChild(heading);
  return hero;
}
