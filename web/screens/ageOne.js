/**
 * First visit of the four-category home: one age question, then home. No birth date is asked here.
 * Nothing is stored by this module; the caller stores the "yes" answer (onYes). "No" stores nothing,
 * so a reload asks again. Art and wordmark nodes come from the caller.
 * Look = the intro pages' classes (reference page PkAtgoYYUdsR5bhQSjwp1t, frozen 2026-12-23).
 */
import { t } from '../i18nClient.js';
import { isStorageBlocked } from '../identity.js';
import { ensureV2Styles } from './v2-skeleton-bits.js';

export const BOX = 'display:flex;flex-direction:column;gap:10px;background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:18px 16px;';

export function node(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text) n.textContent = text;
  return n;
}

export function button(className, text, act, onClick) {
  const b = node('button', className, text);
  b.type = 'button';
  b.dataset.act = act;
  b.addEventListener('click', onClick);
  return b;
}

/** One intro-style page. logo null = no wordmark row. */
export function page(screenName, logo, pieces, title, body, rest) {
  ensureV2Styles(document, 'intro');
  const screen = node('section', 'v2-steps v2-intro screen-bleed');
  screen.dataset.screen = screenName;
  const mark = node('div');
  if (logo) mark.appendChild(logo);
  const faces = node('div', 'v2-intro__faces');
  faces.setAttribute('aria-hidden', 'true');
  faces.append(...pieces);
  screen.append(...(logo ? [mark] : []), faces, node('h1', 'v2-intro__title', title), node('p', 't-body t-muted v2-intro__text', body), ...rest);
  return screen;
}

function fineLine(text) {
  const p = node('p', 't-caption t-muted', text);
  p.style.cssText = 'text-align:center;margin:0;';
  return p;
}

/**
 * @param {HTMLElement} root
 * @param {{minAge:number, logo:() => Node, art:{ask:() => Node[], no:() => Node[]}}} ctx
 * @param {{onYes:Function, onPrivacy:Function, onMove?:Function}} handlers onMove: "bring my records from the old phone"
 */
export function mountAgeOne(root, ctx, handlers) {
  const age = ctx.minAge;

  const ask = () => {
    const box = node('div');
    box.style.cssText = BOX;
    const question = node('h2', '', t('ageOne.question', { age }));
    question.style.cssText = 'margin:0;font-size:20px;font-weight:600;line-height:1.4;';
    const rule = node('p', 't-body t-muted', t('ageOne.rule', { age }));
    rule.style.margin = '0';
    box.append(
      question,
      rule,
      button('btn btn--primary btn--block tap', t('ageOne.yes', { age }), 'ageYes', handlers.onYes),
      button('btn btn--ghost btn--block tap', t('ageOne.no'), 'ageNo', refuse),
    );
    const fine = fineLine(t(isStorageBlocked() ? 'error.storageBlocked' : 'ageOne.saved'));
    const link = node('a', '', t('ageOne.privacy'));
    link.style.cssText = 'display:block;color:inherit;text-decoration:underline;text-underline-offset:3px;min-height:48px;line-height:48px;';
    link.href = '#/legal/privacy';
    link.addEventListener('click', (e) => { e.preventDefault(); handlers.onPrivacy(ask); });
    fine.appendChild(link);
    root.replaceChildren(page('age-one', ctx.logo(), ctx.art.ask(), t('ageOne.title'), t('ageOne.intro'),
      [box, ...(handlers.onMove ? [moveButton()] : []), node('div', 'v2-intro__fill'), fine]));
  };

  const moveButton = () => {
    const b = button('btn btn--block tap', t('move.fromAge'), 'ageMove', () => handlers.onMove(ask));
    b.style.cssText = 'background:transparent;color:var(--color-primary);';
    return b;
  };

  const refuse = () => mountAgeNo(root, ctx, ask);

  ask();
}

/** The "come back later" page; also shown when a birth date entered later is confirmed to be under age. */
export function mountAgeNo(root, ctx, onBack) {
  root.replaceChildren(page('age-no', ctx.logo(), ctx.art.no(), t('ageOne.noTitle'), t('ageOne.noBody', { age: ctx.minAge }), [
    node('div', 'v2-intro__fill'),
    fineLine(t('ageOne.noAsk')),
    button('btn btn--ghost btn--block tap', t('ageOne.noBack'), 'ageBack', onBack),
  ]));
}
