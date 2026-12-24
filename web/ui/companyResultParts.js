// Parts of the company result mock (2026-12-24 00:40) that the shared card (workResultBlocks.js) does not
// draw: the two boxes side by side and the copy button of the thing to say.
import { t } from '../i18nClient.js';
import { copyToClipboard } from './ActionMentCard.js';
import { button, text } from './talkQuestions.js';

export const PAIR_STYLES = `
.talk-duo { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
.talk-duo > div { min-width:0; padding:12px 10px; border:1px solid var(--v2-accent-line); border-radius:14px; background:var(--v2-accent-soft); }
.talk-duo > div + div { background:var(--situation-work); border-color:var(--color-border-strong); }
.talk-duo b { display:block; margin-bottom:4px; font-size:14px; }
.talk-duo p { font-weight:500; }
.talk-res__sec--todo .btn { width:100%; min-height:48px; border:1px solid var(--color-border); border-radius:28px; background:var(--color-surface); font-weight:500; }
/* The page's side gutter is 14px in the mock; the app screen's is 24px. */
[data-talk-play="collab"] .talk-res, [data-talk-play="coworker"] .talk-res { margin-inline:-10px; }
/* Stage 6 mock (2026-12-23 22:03): a 44px slider over 18px end labels, on these two chats only. */
[data-talk-play="collab"] .talk__slider, [data-talk-play="coworker"] .talk__slider { height:44px; min-height:44px; margin:0; }
[data-talk-play="collab"] .talk__ends, [data-talk-play="coworker"] .talk__ends { line-height:18px; }
/* Same mock: labels as wide as their words and 6px under the slider, the chosen step centred and bold. */
[data-talk-play="collab"] .talk__ends span, [data-talk-play="coworker"] .talk__ends span { flex:none; }
[data-talk-play="coworker"] .talk__slider + .talk__ends { margin-top:-10px; }
[data-talk-play="coworker"] .talk__ends + output { min-height:24px; text-align:center; font-weight:600; }
/* The company page draws no last line under the card; the tone buttons still re-order the blocks. */
[data-talk-play="collab"] .talk__last, [data-talk-play="coworker"] .talk__last { display:none; }
/* The answer heading takes focus for readers only; the page draws no ring on it. Controls keep theirs. */
[data-talk-play="collab"] .talk-res__scene h3:focus, [data-talk-play="coworker"] .talk-res__scene h3:focus { outline:none; }
`;

/** Two titled boxes; a box without both its title and line is left out, and with none there is no grid. */
export function duo(sides) {
  const kept = sides.filter(([title, line]) => title && line);
  if (!kept.length) return null;
  const grid = text('', 'talk-duo', 'div');
  for (const [title, line] of kept) {
    const side = text('', '', 'div');
    side.append(text(title, '', 'b'), text(line)); grid.appendChild(side);
  }
  return grid;
}

/** Puts the copy button under the thing to say. What is copied is the line without its 「」 marks. */
export function addCopy(card, label, line) {
  const todo = [...card.children].find(node => node.className.includes('talk-res__sec--todo'));
  if (!todo || !label || !line) return;
  const press = button(label, async () => {
    const ok = await copyToClipboard(line.replace(/^「|」$/g, ''));
    press.textContent = t(ok ? 'v2friendtalk.copied' : 'v2friendtalk.copyFailed');
  }, 'copy', 'btn btn--line');
  todo.appendChild(press);
}
