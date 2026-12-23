/**
 * A birth date entered later is under age: ask once more on the same form. The note sits under the
 * date and the two buttons change; "fix the date" brings the form's own buttons back. Nothing is stored here.
 */
import { t } from '../i18nClient.js';

/**
 * @param {HTMLElement} root the mounted birth form
 * @param {{minAge:number}} ctx
 * @param {{onConfirm:Function}} handlers
 */
export function mountBirthYoung(root, ctx, handlers) {
  const input = root.querySelector('[data-role="birth"]');
  const start = root.querySelector('[data-act="start"]');
  const later = root.querySelector('[data-act="later"]');
  const note = document.createElement('p');
  note.className = 'form-note';
  note.dataset.screen = 'birth-young';
  note.setAttribute('role', 'alert');
  note.textContent = `${t('birthLater.young', { age: ctx.minAge })} ${t('birthLater.wrong')}`;
  const swap = (old, label, act, onClick) => {
    const b = old.cloneNode(false);
    b.textContent = label;
    b.dataset.act = act;
    b.addEventListener('click', onClick);
    old.replaceWith(b);
    return b;
  };
  const restore = () => {
    input.removeEventListener('input', restore);
    note.remove();
    fix.replaceWith(start);
    right.replaceWith(later);
  };
  const fix = swap(start, t('birthLater.fix'), 'birthFix', () => { restore(); input.focus(); });
  const right = swap(later, t('birthLater.isRight'), 'birthRight', handlers.onConfirm);
  input.after(note);
  input.addEventListener('input', restore);
}
