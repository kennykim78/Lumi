// Widgets of the shared chat frame (web/talkFrame.js): bubbles, question styles, score bars, styles.
// Question kinds: 'choice' (stacked, optional sub line), 'pics' (3 picture cards), 'days' (day strip),
// 'slider' (worry size). No text lives here: every label is passed in.
import { Mascot } from './mascot.js';

// Wood and ink of the slip jar and the pencil: objects, so they stay on light paper in the dark theme too.
export const TALK_WOOD = `--talk-wood-deep:color-mix(in srgb, var(--token-mid-fg), var(--mascot-sun-body));
  --talk-wood:color-mix(in srgb, var(--talk-wood-deep) 64%, var(--board-recital-ink));
  --talk-wood-light:color-mix(in srgb, var(--talk-wood-deep) 32%, var(--board-recital-ink));
  --talk-line:color-mix(in srgb, var(--token-mid-fg) 48%, var(--board-recital-ink));
  --talk-ink:color-mix(in srgb, var(--mascot-sun-ink) 45%, var(--board-recital-seg-todo));`;

export const TALK_STYLES = `
.talk { display:flex; flex-direction:column; gap:16px; min-width:0; color:var(--color-text); overflow-wrap:anywhere; word-break:keep-all; }
.talk *, .talk *::before { box-sizing:border-box; }
.talk [hidden] { display:none !important; }
.talk p, .talk h2, .talk h3 { margin:0; line-height:1.6; }
.talk button { min-height:48px; min-width:44px; font:inherit; white-space:normal; cursor:pointer; }
:where(.talk) button { color:var(--color-text); }
.talk :focus-visible { outline:2px solid var(--color-primary); outline-offset:3px; }
/* The tinted top of the mock: full width of the app column (its padding is 32px 24px), fading out at 200px. */
.talk[data-talk-tint] { position:relative; isolation:isolate; }
.talk[data-talk-tint]::before { content:""; position:absolute; z-index:-1; top:-32px; left:-24px; right:-24px; height:200px; background:linear-gradient(180deg, var(--situation-work), transparent); pointer-events:none; }
.talk__bar { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; }
.talk__bar h2 { font-size:16px; flex:1 1 90px; }
.talk .talk__bar .v2-steps__back { flex:none; width:44px; height:44px; padding:0; border:1px solid var(--color-border); border-radius:50%; background:var(--color-surface); color:var(--color-text-secondary); font-size:22px; line-height:1; cursor:pointer; }
.talk__top .talk-lover__pair img { max-width:112px; }
.talk .talk__now { align-self:flex-start; width:auto; max-width:100%; }
.talk__top { padding:18px 10px; border:1px solid var(--color-border); border-radius:20px; background:var(--color-surface); min-width:0; }
.talk__tag { padding:6px 10px; border-radius:999px; background:var(--situation-work); color:color-mix(in srgb, var(--color-text) 70%, var(--mascot-block-body)); font-size:12px; font-weight:600; }
.talk__log, .talk__act { display:flex; flex-direction:column; gap:16px; min-width:0; }
.talk__act[role="group"] { gap:8px; }
.talk__past { display:flex; flex-direction:column; gap:12px; min-width:0; opacity:.75; }
.talk__bubble { display:flex; align-items:flex-start; gap:8px; }
.talk__act, .talk__bubble, .talk [data-talk-action="meaning"], .talk .talk-slip__risen { scroll-margin:12px 0 96px; }
.talk__bubble svg { flex-shrink:0; }
.talk__bubble p, .talk__bubble h3, .talk__me { min-width:0; border:1px solid var(--color-border); border-radius:18px; padding:12px 14px; background:var(--color-surface); }
.talk .talk__bubble h3 { font-size:20px; line-height:28px; }
.talk__me { align-self:flex-end; max-width:90%; background:var(--color-surface-alt); }
.talk__choice { display:flex; flex-direction:column; align-items:flex-start; gap:4px; padding:13px 14px; text-align:left; border:1px solid var(--color-border); border-radius:16px; background:var(--color-surface); }
.talk [aria-pressed="true"] { outline:2px solid var(--color-primary); background:var(--color-surface-alt); }
.talk__pics { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,6em),1fr)); gap:8px; }
.talk__days { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,4.5em),1fr)); gap:4px; }
.talk__pics .talk__choice, .talk__days .talk__choice { align-items:center; text-align:center; padding:12px 4px; font-size:14px; }
.talk__days .talk__choice { padding:12px 0; }
.talk__icon { flex-shrink:0; fill:none; stroke:var(--color-primary); stroke-width:2.2; stroke-linecap:round; stroke-linejoin:round; }
.talk__slider { width:100%; min-height:48px; accent-color:var(--color-primary); }
.talk__ends { display:flex; justify-content:space-between; gap:4px; font-size:12px; }
.talk__ends span { flex:1; min-width:0; text-align:center; }
.talk__ends span:first-child { text-align:left; }
.talk__ends span:last-child { text-align:right; }
.talk__tones { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,3.5em),1fr)); gap:8px; }
/* Large text wraps a button to several lines: a full pill would cut the text. Same look up to 56px tall. */
.talk .btn { border-radius:28px; padding-top:6px; padding-bottom:6px; }
.talk__tones .talk__choice { align-items:center; justify-content:center; text-align:center; padding:10px 2px; font-size:15px; }
.talk .btn:disabled { border-color:var(--color-border); background:var(--color-surface-alt); color:var(--color-text-muted); opacity:1; cursor:default; }
.talk__block { display:flex; flex-direction:column; gap:8px; padding:18px 14px; border:1px solid var(--color-border); border-radius:20px; background:var(--color-surface); min-width:0; }
.talk__block h3 { font-size:16px; }
.talk__block[data-talk-block="answer"] { border-color:var(--color-border-strong); }
.talk .talk__block[data-talk-block="answer"] p:first-of-type { font-size:19px; line-height:29px; font-weight:600; }
.talk__block[data-talk-block="todo"] { background:var(--color-surface-sunken); }
.talk__note { font-size:13px; color:var(--color-text-secondary); }
.talk__ring { display:grid; place-items:center; width:112px; aspect-ratio:1; margin:0 auto; border-radius:50%; background:conic-gradient(var(--color-primary) calc(var(--talk-score) * 1%), var(--color-surface-alt) 0); }
.talk__ring span { display:grid; place-items:center; width:92px; aspect-ratio:1; border-radius:50%; background:var(--color-surface); font-size:32px; font-weight:300; font-variant-numeric:tabular-nums; }
.talk__bars { display:grid; grid-template-columns:auto minmax(0,1fr) auto; gap:8px; align-items:center; font-size:14px; font-variant-numeric:tabular-nums; }
.talk__track { display:block; height:10px; border-radius:5px; overflow:hidden; background:var(--color-surface-alt); }
.talk__track b { display:block; height:100%; border-radius:5px; background:var(--mascot-block-body); }
.talk__bars [data-best="true"] { font-weight:600; }
.talk__bars [data-best="true"] b { background:var(--color-primary); }
@media (max-width:300px) {
  .talk__pics { grid-template-columns:minmax(0,1fr); }
  .talk__pics .talk__choice { flex-direction:row; text-align:left; padding:10px 14px; gap:10px; }
  .talk__days { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .talk__block { padding:14px 12px; }
  .talk__bar { gap:6px; }
  .talk__tag { padding:6px 8px; }
  .talk .talk__bubble h3 { font-size:18px; line-height:26px; }
  .talk__tones { gap:6px; }
  .talk__tones .talk__choice { font-size:13px; }
}
@keyframes talk-in { from { opacity:0; transform:translateY(8px); } }
@media (prefers-reduced-motion:no-preference) {
  .talk button { transition:transform 120ms ease-out; }
  .talk button:active:not(:disabled) { transform:scale(.97); }
  .talk[data-talk-motion="in"] .talk__act > *, .talk[data-talk-motion="in"] .talk__log > :last-child { animation:talk-in 240ms ease-out both; }
}
`;

export function text(value, cls = 't-body', tag = 'p') {
  const el = document.createElement(tag); el.className = cls; el.textContent = value; return el;
}
export function button(value, action, id, cls = 'btn btn--ghost') {
  const el = text(value, cls, 'button'); el.type = 'button';
  if (id) el.setAttribute('data-talk-action', id);
  el.addEventListener('click', () => { if (!el.disabled) action(); });
  return el;
}
export function bubble(parent, value, speaker, question = false) {
  const node = text('', 'talk__bubble', 'div');
  node.appendChild(Mascot({ kind: 'moon', size: 32, label: speaker }));
  node.appendChild(text(value, 't-body', question ? 'h3' : 'p')); parent.appendChild(node);
  return node;
}
export const mine = (parent, value) => parent.appendChild(text(value, 'talk__me'));

/** A 32px line picture from path data. Decorative only: the label carries the meaning. */
function icon(d) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
  for (const [key, value] of [['viewBox', '0 0 32 32'], ['width', '32'], ['height', '32'], ['aria-hidden', 'true'], ['class', 'talk__icon']]) svg.setAttribute(key, value);
  path.setAttribute('d', d); svg.appendChild(path);
  return svg;
}

/**
 * step = { kind, options:[{value,label,sub?,icon?}] } or, for 'slider',
 * { kind, min, max, initial, ends:[left,middle,right], valueText(v), ok }.
 */
export function questionControls(parent, step, label, onPick) {
  if (step.kind === 'slider') {
    const input = document.createElement('input');
    input.type = 'range'; input.min = String(step.min); input.max = String(step.max); input.step = '1';
    input.value = String(step.initial); input.className = 'talk__slider'; input.setAttribute('aria-label', label);
    const output = text(step.valueText(step.initial), 't-body', 'output');
    input.setAttribute('aria-valuetext', output.textContent);
    input.addEventListener('input', () => {
      output.textContent = step.valueText(Number(input.value)); input.setAttribute('aria-valuetext', output.textContent);
    });
    const ends = text('', 'talk__ends', 'div');
    for (const end of step.ends) ends.appendChild(text(end, '', 'span'));
    parent.append(input, ends, output, button(step.ok, () => onPick(Number(input.value)), 'ok', 'btn btn--primary'));
    return;
  }
  const group = text('', step.kind === 'choice' ? 'talk__act' : `talk__${step.kind}`, 'div');
  group.setAttribute('role', 'group'); group.setAttribute('aria-label', label);
  for (const option of step.options) {
    const choice = button('', () => onPick(option.value), String(option.value), 'talk__choice');
    if (option.icon) choice.appendChild(icon(option.icon));
    choice.appendChild(text(option.label, '', 'span'));
    if (option.sub) choice.appendChild(text(option.sub, 'talk__note', 'span'));
    group.appendChild(choice);
  }
  parent.appendChild(group);
}

/** rows = [{label, score, scoreText, best}]; the best row is marked by weight and colour, the number is always shown. */
export function scoreBars(rows) {
  const list = text('', 'talk__bars', 'div');
  list.setAttribute('role', 'img');
  list.setAttribute('aria-label', rows.map(row => `${row.label} ${row.scoreText}`).join(', '));
  for (const row of rows) {
    const track = text('', 'talk__track', 'span'), fill = document.createElement('b');
    fill.style.width = `${Math.max(0, Math.min(100, row.score))}%`; track.appendChild(fill);
    const cells = [text(row.label, '', 'span'), track, text(row.scoreText, '', 'span')];
    for (const cell of cells) { cell.setAttribute('data-best', String(!!row.best)); list.appendChild(cell); }
  }
  return list;
}
