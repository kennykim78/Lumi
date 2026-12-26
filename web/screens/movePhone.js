/**
 * Moving to a new phone (flag v2Move): which phone is this, the code, typing the code, done.
 * Look = the approved drawing "move-to-new-phone" (Kenny 2026-12-26), on the page of the age question.
 * The four pages replace each other in place. The records and the server are web/moveData.js.
 */
import { t } from '../i18nClient.js';
import { confirmDialog } from '../ui/feedback/confirmDialog.js';
import { codeDigits, hasRecords, makeMoveCode, takeMoveCode } from '../moveData.js';
import { BOX, node, button, page } from './ageOne.js';

const PRIMARY = 'btn btn--primary btn--block tap';
const GHOST = 'btn btn--ghost btn--block tap';
const FAILED = { code: 'move.wrong', rate: 'error.rateLimited', network: 'join.error.network', save: 'error.saveFailed' };

function box(...children) {
  const b = node('div');
  b.style.cssText = BOX;
  b.append(...children);
  return b;
}
function heading(text) {
  const h = node('h2', '', text);
  h.style.cssText = 'margin:0;font-size:20px;font-weight:600;line-height:1.4;';
  return h;
}
const fill = () => node('div', 'v2-intro__fill');

function timeLeft(ms) {
  const all = Math.ceil(ms / 1000);
  const m = Math.floor(all / 60), s = all % 60;
  return m ? t('move.minSec', { m, s }) : t('move.sec', { s });
}

/** Holds the buttons of a page while one request runs. */
async function hold(root, work) {
  const buttons = [...root.querySelectorAll('button')];
  root.setAttribute('aria-busy', 'true');
  for (const b of buttons) b.disabled = true;
  try {
    return await work();
  } finally {
    root.removeAttribute('aria-busy');
    for (const b of buttons) b.disabled = false;
  }
}

/**
 * @param {HTMLElement} root
 * @param {{art:{both:() => Node[], sun:() => Node[], cloud:() => Node[]}, shown:() => void, say:(text:string) => void}} ctx
 * @param {{onDone:() => void, onBack?:() => void}} handlers onBack: given by the first screen, which starts at the code page
 */
export function mountMovePhone(root, ctx, handlers) {
  const show = (...args) => { root.replaceChildren(page(...args)); ctx.shown(); };

  const choose = () => show('move-choose', null, ctx.art.both(), t('move.title'), t('move.intro'), [
    box(heading(t('move.which')),
      button(PRIMARY, t('move.isOld'), 'moveOld', giveCode),
      button(GHOST, t('move.isNew'), 'moveNew', () => enter(choose))),
    fill(),
  ]);

  const giveCode = async () => {
    const at = root.firstElementChild;
    const made = await hold(root, makeMoveCode);
    if (root.firstElementChild !== at || !at.isConnected) return; // left while waiting
    if (made.error) return ctx.say(t(FAILED[made.error]));
    const digits = node('p', '', `${made.code.slice(0, 4)} ${made.code.slice(4)}`);
    digits.style.cssText = 'margin:0;text-align:center;font-size:38px;line-height:1.3;font-weight:600;letter-spacing:.06em;font-variant-numeric:tabular-nums;white-space:nowrap;';
    const left = node('span', '', timeLeft(made.until - Date.now()));
    const line = node('p', 't-body t-muted');
    line.style.cssText = 'margin:0;text-align:center;';
    line.setAttribute('aria-live', 'off'); // #app is a live region: the seconds are not read out
    line.append(left, t('move.leftAfter'));
    const warn = node('p', 't-caption t-muted', t('move.warn'));
    warn.style.cssText = 'text-align:center;margin:0;';
    show('move-code', null, ctx.art.sun(), t('move.codeTitle'), t('move.codeIntro'), [
      box(digits, line, button(GHOST, t('move.again'), 'moveAgain', giveCode)), fill(), warn,
    ]);
    const timer = setInterval(() => {
      if (!left.isConnected) return clearInterval(timer);
      const ms = made.until - Date.now();
      if (ms > 0) left.textContent = timeLeft(ms);
      else { clearInterval(timer); choose(); } // the code is gone, so the page that makes one comes back
    }, 1000);
  };

  const enter = (back) => {
    const label = node('div', '', t('move.codeLabel'));
    label.style.cssText = 'font-size:13px;color:var(--color-text-muted);margin-bottom:9px;';
    const input = node('input', 'join-form__code');
    input.inputMode = 'numeric';
    input.autocomplete = 'off';
    input.setAttribute('aria-label', t('move.codeLabel'));
    input.setAttribute('aria-describedby', 'move-code-hint');
    const hint = node('div', 'join-form__code-hint', t('move.codeHint'));
    hint.id = 'move-code-hint';
    const refuse = (text) => {
      hint.setAttribute('role', 'alert');
      hint.style.cssText = 'color:var(--color-text);font-weight:600;';
      hint.textContent = text;
    };
    const go = async () => {
      if (root.hasAttribute('aria-busy')) return;
      const code = codeDigits(input.value);
      if (!code) { refuse(t('move.codeHint')); input.focus(); return; }
      if (hasRecords() && !await confirmDialog({
        title: t('move.replaceTitle'), body: t('move.replaceBody'),
        confirmLabel: t('move.replaceYes'), cancelLabel: t('common.cancel'), appearance: 'delete',
      })) return;
      const got = await hold(root, () => takeMoveCode(code));
      if (got.error) refuse(t(FAILED[got.error])); else done();
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    const field = node('div');
    field.append(label, input, hint);
    show('move-enter', null, ctx.art.cloud(), t('move.enterTitle'), t('move.enterIntro'), [
      box(field, button(PRIMARY, t('move.take'), 'moveTake', go), button(GHOST, t('move.back'), 'moveBack', back)), fill(),
    ]);
  };

  const done = () => {
    const note = node('p', 't-body t-muted', t('move.keptBody'));
    note.style.margin = '0';
    show('move-done', null, ctx.art.both(), t('move.doneTitle'), t('move.doneIntro'), [
      box(heading(t('move.keptTitle')), note, button(PRIMARY, t('move.start'), 'moveStart', handlers.onDone)), fill(),
    ]);
  };

  if (handlers.onBack) enter(handlers.onBack); else choose();
}
