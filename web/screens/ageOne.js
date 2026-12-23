/**
 * First visit of the four-category home: one age question, then home. No birth date is asked here.
 * Nothing is stored by this module; the caller stores the "yes" answer (onYes). "No" stores nothing,
 * so a reload asks again. Art and wordmark nodes come from the caller.
 */
import { t } from '../i18nClient.js';

const SCREEN = 'display:flex;flex-direction:column;gap:18px;padding:30px 22px 26px;min-height:100dvh;box-sizing:border-box;line-height:1.6;color:var(--color-text);word-break:keep-all;overflow-wrap:anywhere;margin-top:calc(-1 * var(--space-2xl));margin-inline:calc(-1 * var(--space-xl));';
const BUTTON = 'width:100%;min-height:50px;padding:10px 16px;border-radius:999px;font-size:16px;line-height:1.4;text-align:center;cursor:pointer;';
const YES = `${BUTTON}background:var(--color-primary);color:var(--color-on-primary);font-weight:600;`;
const LINE = `${BUTTON}background:var(--color-surface);color:var(--color-text);font-weight:500;border:1px solid var(--color-border);`;
const H3 = 'margin:0;font-size:26px;font-weight:600;line-height:1.35;letter-spacing:-0.02em;';
const FINE = 'margin:0;font-size:14px;color:var(--color-text-muted);text-align:center;';

function node(tag, style, text) {
  const n = document.createElement(tag);
  n.style.cssText = style;
  if (text) n.textContent = text;
  return n;
}

function button(style, text, act, onClick) {
  const b = node('button', style, text);
  b.type = 'button';
  b.className = 'act-reset';
  b.dataset.act = act;
  b.addEventListener('click', onClick);
  return b;
}

function art(pieces) {
  const wrap = node('div', 'display:flex;justify-content:center;align-items:center;gap:14px;padding:10px 0 2px;');
  wrap.setAttribute('aria-hidden', 'true');
  wrap.append(...pieces);
  return wrap;
}

/**
 * @param {HTMLElement} root
 * @param {{minAge:number, logo:() => Node, art:{ask:() => Node[], no:() => Node[]}}} ctx
 * @param {{onYes:Function, onPrivacy:Function}} handlers
 */
export function mountAgeOne(root, ctx, handlers) {
  const age = ctx.minAge;

  const ask = () => {
    const screen = node('section', SCREEN);
    screen.dataset.screen = 'age-one';
    const box = node('div', 'display:flex;flex-direction:column;gap:10px;background:var(--color-surface);border:1px solid var(--color-border);border-radius:22px;padding:18px 16px;');
    box.append(
      node('h4', 'margin:0;font-size:20px;font-weight:600;line-height:1.4;', t('ageOne.question', { age })),
      node('p', 'margin:0;font-size:15px;color:var(--color-text-muted);', t('ageOne.rule', { age })),
      button(YES, t('ageOne.yes', { age }), 'ageYes', handlers.onYes),
      button(LINE, t('ageOne.no'), 'ageNo', refuse),
    );
    const fine = node('p', `${FINE}margin-top:auto;`, t('ageOne.saved'));
    const link = node('a', 'display:block;color:inherit;text-decoration:underline;text-underline-offset:3px;min-height:48px;line-height:48px;', t('ageOne.privacy'));
    link.href = '#/legal/privacy';
    link.addEventListener('click', (e) => { e.preventDefault(); handlers.onPrivacy(ask); });
    fine.appendChild(link);
    screen.append(
      ctx.logo(),
      art(ctx.art.ask()),
      node('h3', H3, t('ageOne.title')),
      node('p', 'margin:0;font-size:16px;color:var(--color-text-muted);', t('ageOne.intro')),
      box,
      fine,
    );
    root.replaceChildren(screen);
  };

  const refuse = () => mountAgeNo(root, ctx, ask);

  ask();
}

/** The "come back later" page; also shown when a birth date entered later is confirmed to be under age. */
export function mountAgeNo(root, ctx, onBack) {
  const screen = node('section', SCREEN);
  screen.dataset.screen = 'age-no';
  const end = node('div', 'margin-top:auto;display:flex;flex-direction:column;gap:8px;');
  end.append(node('p', FINE, t('ageOne.noAsk')), button(LINE, t('ageOne.noBack'), 'ageBack', onBack));
  screen.append(
    ctx.logo(),
    art(ctx.art.no()),
    node('h3', H3, t('ageOne.noTitle')),
    node('p', 'margin:0;font-size:16px;color:var(--color-text-muted);', t('ageOne.noBody', { age: ctx.minAge })),
    end,
  );
  root.replaceChildren(screen);
}
