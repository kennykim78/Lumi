/**
 * A birth date entered later is under age: ask once more. "Fix the date" returns to the form,
 * "the date is right" goes to the come-back-later page. Nothing is stored here.
 */
import { t } from '../i18nClient.js';

const BUTTON = 'width:100%;min-height:50px;padding:10px 16px;border-radius:999px;font-size:16px;line-height:1.4;text-align:center;cursor:pointer;';
const MAIN = `${BUTTON}background:var(--color-primary);color:var(--color-on-primary);font-weight:600;`;
const LINE = `${BUTTON}background:var(--color-surface);color:var(--color-text);border:1px solid var(--color-border);`;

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

/**
 * @param {HTMLElement} root
 * @param {{minAge:number, typed:string}} ctx
 * @param {{onFix:Function, onConfirm:Function}} handlers
 */
export function mountBirthYoung(root, ctx, handlers) {
  const screen = node('section', 'display:flex;flex-direction:column;gap:18px;min-height:70dvh;line-height:1.6;word-break:keep-all;overflow-wrap:anywhere;');
  screen.dataset.screen = 'birth-young';
  const field = node('div', '');
  const bad = node('div', 'padding:16px 20px;border:1.5px solid var(--action-destructive-fg);border-radius:18px;background:var(--color-surface);font-size:30px;font-weight:300;font-variant-numeric:tabular-nums;', ctx.typed);
  const error = node('p', 'margin:8px 0 0;font-size:15px;font-weight:500;color:var(--action-destructive-fg);', t('birthLater.young', { age: ctx.minAge }));
  error.setAttribute('role', 'alert');
  field.append(node('p', 'margin:0 0 8px;font-size:13px;color:var(--color-text-muted);', t('birth.label')), bad, error);
  const end = node('div', 'margin-top:auto;display:flex;flex-direction:column;gap:8px;');
  end.append(
    button(MAIN, t('birthLater.fix'), 'birthFix', handlers.onFix),
    button(LINE, t('birthLater.isRight'), 'birthRight', handlers.onConfirm),
  );
  screen.append(
    node('h1', 'margin:0;font-size:26px;font-weight:600;line-height:1.35;letter-spacing:-0.02em;', t('birthLater.title')),
    field,
    node('p', 'margin:0;font-size:16px;color:var(--color-text-muted);', t('birthLater.wrong')),
    end,
  );
  root.replaceChildren(screen);
}
