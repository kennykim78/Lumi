// Widgets of the shared chat frame (web/talkFrame.js): bubbles, question styles, score bars, styles.
// Question kinds: 'choice' (stacked, optional sub line), 'pics' (3 picture cards), 'days' (day strip),
// 'slider' (worry size), and from the stage 6 mock: 'row' / 'two' (3 or 2 cards in a line), 'objs' (things on a
// desk), 'fill' (word for a blank, then OK), 'dist' (slider with two faces). No text lives here.
import { Mascot } from './mascot.js';

// Wood and ink of the slip jar and the pencil: objects, so they stay on light paper in the dark theme too.
export const TALK_WOOD = `--talk-wood-deep:var(--talk-obj-wood-deep);
  --talk-wood:var(--talk-obj-wood);
  --talk-wood-light:var(--talk-obj-wood-light);
  --talk-line:var(--talk-obj-line);
  --talk-ink:var(--talk-obj-ink);`;

export const TALK_STYLES = `
.talk { display:flex; flex-direction:column; gap:16px; min-width:0; color:var(--color-text); overflow-wrap:anywhere; word-break:keep-all; }
/* Japanese and Chinese have no spaces between words; keep-all pushes choices off the screen (as base.css). */
:lang(ja) .talk, :lang(zh) .talk { word-break:normal; }
.talk *,.talk *::before { box-sizing:border-box; }
.talk [hidden] { display:none !important; }
.talk p, .talk h2, .talk h3 { margin:0; line-height:1.6; }
.talk button { min-height:48px; min-width:44px; font:inherit; white-space:normal; cursor:pointer; }
:where(.talk) button { color:var(--color-text); }
.talk :focus-visible { outline:2px solid var(--color-primary); outline-offset:3px; }
.talk [data-quiet-focus]:focus-visible { outline:none; }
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
.talk .talk__bubble h3 { font-size:20px; line-height:28px; font-weight:600; }
.talk__me { align-self:flex-end; max-width:90%; background:var(--color-surface-alt); }
.talk__choice { display:flex; flex-direction:column; align-items:flex-start; gap:4px; padding:13px 14px; text-align:left; border:1px solid var(--color-border); border-radius:16px; background:var(--color-surface); }
.talk .talk__choice { min-height:52px; }
.talk [aria-pressed="true"] { outline:2px solid var(--color-primary); background:var(--color-surface-alt); }
.talk__pics { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; }
.talk__days { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:4px; }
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
.talk .btn { border-radius:28px; padding-top:6px; padding-bottom:6px; font-weight:500; }
.talk__tones .talk__choice { align-items:center; justify-content:center; text-align:center; padding:10px 2px; font-size:15px; }
.talk .talk__tones .talk__choice { min-height:48px; }
.talk .btn:disabled { border-color:var(--color-border); background:var(--color-surface-alt); color:var(--color-text-muted); opacity:1; cursor:default; }
.talk__block { display:flex; flex-direction:column; gap:8px; padding:18px 14px; border:1px solid var(--color-border); border-radius:20px; background:var(--color-surface); min-width:0; }
.talk__block h3 { font-size:16px; }
.talk__block[data-talk-block="answer"] { border-color:var(--color-border-strong); }
.talk .talk__block[data-talk-block="answer"] p:first-of-type { font-size:19px; line-height:29px; font-weight:600; }
.talk__block[data-talk-block="todo"] { background:var(--color-surface-sunken); }
.talk__note { font-size:13px; color:var(--color-text-secondary); }
.talk .talk__plain { margin:0; text-align:center; font-size:16px; font-weight:700; }
/* 결정·집중 tone picker (approved page 1): small grey centred question, three pills, the chosen one filled. */
.talk[data-talk-plain] .talk__tonelab { margin:0; text-align:center; font-size:13px; font-weight:400; color:var(--color-text-muted); }
.talk[data-talk-plain] .talk__tones { grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px; margin-inline:-10px; }
.talk[data-talk-plain] .talk__tones .talk__choice { border-radius:28px; font-size:13px; }
.talk[data-talk-plain] .talk__tones .talk__choice[aria-pressed="true"] { border-color:var(--color-primary); background:var(--color-primary); color:var(--color-on-primary); font-weight:700; }
.talk[data-talk-plain] .talk__tones .talk__choice[aria-pressed="true"]:not(:focus-visible) { outline:0; }
.talk__ring { display:grid; place-items:center; width:112px; aspect-ratio:1; margin:0 auto; border-radius:50%; background:conic-gradient(var(--color-primary) calc(var(--talk-score) * 1%), var(--color-surface-alt) 0); }
.talk__ring span { display:grid; place-items:center; width:92px; aspect-ratio:1; border-radius:50%; background:var(--color-surface); font-size:32px; font-weight:300; font-variant-numeric:tabular-nums; }
.talk__bars { display:grid; grid-template-columns:auto minmax(0,1fr) auto; gap:8px; align-items:center; font-size:14px; font-variant-numeric:tabular-nums; }
.talk__track { display:block; height:10px; border-radius:5px; overflow:hidden; background:var(--color-surface-alt); }
.talk__track b { display:block; height:100%; border-radius:5px; background:var(--mascot-block-body); }
.talk__bars [data-best="true"] { font-weight:600; }
.talk__bars [data-best="true"] b { background:var(--color-primary); }
.talk__row, .talk__two, .talk__objs, .talk__fill { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; }
.talk__two { grid-template-columns:repeat(2,minmax(0,1fr)); }
.talk__row .talk__choice, .talk__two .talk__choice, .talk__fill .talk__choice { align-items:center; justify-content:center; text-align:center; gap:8px; padding:12px 6px; line-height:21px; overflow-wrap:normal; }
.talk__two .talk__choice { min-height:88px; font-weight:500; }
.talk__objs { padding:14px 10px 0; border:1px solid var(--talk-obj-line); border-radius:20px; background:linear-gradient(180deg, var(--talk-obj-sand) 0 64px, var(--talk-obj-wood) 64px 74px, var(--talk-obj-desk) 74px); }
.talk .talk__objs .talk__obj { display:flex; flex-direction:column; align-items:center; justify-content:flex-start; gap:12px; min-height:120px; padding:0 2px 12px; border:0; border-radius:12px; background:none; color:var(--talk-obj-ink); font-size:14px; line-height:19px; }
.talk .talk__objs .talk__obj[aria-pressed="true"] { background:none; }
.talk__obj svg { flex:none; }
.talk .talk__lv { min-height:24px; text-align:center; font-weight:600; }
.talk__gap { position:relative; height:104px; overflow:hidden; border:1px solid var(--color-border); border-radius:16px; background:var(--color-surface); }
.talk__gap::before { content:""; position:absolute; left:44px; right:44px; top:42px; border-top:2px dashed var(--color-border-strong); }
.talk__gap > span { position:absolute; top:18px; width:56px; text-align:center; font-size:12px; line-height:18px; }
.talk__gap svg { display:block; margin:0 auto 4px; }
.talk__gap [data-talk-face="me"] { left:12px; }
.talk__gap [data-talk-face="you"] { left:calc(68px + (100% - 136px) * var(--p)); }
.talk .talk__blank { padding:16px 12px; border:1px solid var(--color-border); border-radius:16px; background:var(--color-surface); font-size:17px; line-height:34px; text-align:center; }
.talk__blank b { display:inline-block; min-width:96px; padding:0 6px; border-bottom:2px solid var(--color-primary); font-weight:600; color:var(--color-primary); }
@media (max-width:300px) {
  .talk__row, .talk__two, .talk__objs, .talk__fill { gap:6px; }
  .talk__row .talk__choice, .talk__two .talk__choice, .talk__fill .talk__choice { padding:10px 2px; font-size:13px; line-height:19px; }
  .talk__objs { padding-inline:4px; }
  .talk .talk__objs .talk__obj { font-size:13px; }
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
@keyframes talk-press { 40% { transform:scale(.95); } }
@keyframes talk-hop { 40% { transform:translateY(-7px) rotate(-3deg); } 70% { transform:translateY(0) rotate(2deg); } }
  .talk__gap [data-talk-face="you"] { transition:left 200ms ease-out; }
  .talk button { transition:transform 120ms ease-out; }
  .talk button:active:not(:disabled) { transform:scale(.97); }
  .talk:is([data-talk-motion="in"],[data-talk-motion="ask"]) .talk__act > *, .talk:is([data-talk-motion="in"],[data-talk-motion="turn"]) .talk__log > :last-child { animation:talk-in 240ms ease-out both; }
  /* Choices enter one after another (--d), and the pressed one gives a little hop. */
  .talk:is([data-talk-motion="in"],[data-talk-motion="ask"]) .talk__act [role="group"]:not(.talk__tones) { animation:none; }
  .talk:is([data-talk-motion="in"],[data-talk-motion="ask"]) .talk__act [role="group"]:not(.talk__tones) > button { animation:talk-in 240ms var(--d,120ms) ease-out both; }
  .talk[data-talk-motion] .talk__act [role="group"] > button.talk__choice.hit, .talk[data-talk-motion] .talk__act button.btn.hit { animation:talk-press 200ms ease-out; }
  .talk[data-talk-motion] .talk__act [role="group"] > button.talk__choice.hit svg { animation:talk-hop 260ms ease-out; }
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

/** Two faces that stand as far apart as the slider says. who = [my name, their name, their mascot kind]. */
function faces(who) {
  const gap = text('', 'talk__gap', 'div'); gap.setAttribute('aria-hidden', 'true');
  [['me', 'moon', who[0]], ['you', who[2], who[1]]].forEach(([side, kind, name]) => {
    const face = text('', '', 'span'); face.setAttribute('data-talk-face', side);
    face.append(Mascot({ kind, size: 44 }), text(name, '', 'span')); gap.appendChild(face);
  });
  return gap;
}

const stagger = (choice, k) => choice.setAttribute('style', `--d:${120 + k * 60}ms`);

/** A sentence with one blank: fill(word) gives the sentence, and the word in it is underlined. */
function fillControls(parent, step, label, onPick) {
  const mark = String.fromCharCode(1), [before, after] = step.fill(mark).split(mark);
  const group = text('', 'talk__fill', 'div'); group.setAttribute('role', 'group'); group.setAttribute('aria-label', label);
  const blank = text('', 'talk__blank', 'p'), word = text(String.fromCharCode(160), '', 'b');
  blank.setAttribute('aria-live', 'polite');
  blank.append(text(before, '', 'span'), word, text(after, '', 'span'));
  let picked = null;
  const ok = button(step.ok, () => onPick(picked, ok), 'ok', 'btn btn--primary'); ok.disabled = true;
  const choices = step.options.map((option, k) => {
    const choice = button('', () => {
      picked = option.value; word.textContent = option.label; ok.disabled = false;
      choices.forEach((other, i) => other.setAttribute('aria-pressed', String(step.options[i].value === picked)));
    }, String(option.value), 'talk__choice');
    choice.setAttribute('aria-pressed', 'false');
    stagger(choice, k);
    choice.appendChild(text(option.label, '', 'span')); group.appendChild(choice);
    return choice;
  });
  parent.append(group, blank, ok);
}

/**
 * step = { kind, options:[{value,label,sub?,icon?,art?}] }; art() gives the drawing of an 'objs' thing.
 * 'fill' adds { fill(word), ok }. 'slider' and 'dist' take { min, max, initial, ends:[left,middle,right],
 * valueText(v), ok }, and 'dist' also who:[my name, their name, their mascot kind].
 */
export function questionControls(parent, step, label, onPick) {
  if (step.kind === 'fill') { fillControls(parent, step, label, onPick); return; }
  if (step.kind === 'slider' || step.kind === 'dist') {
    const dist = step.kind === 'dist';
    const input = document.createElement('input');
    input.type = 'range'; input.min = String(step.min); input.max = String(step.max); input.step = '1';
    input.value = String(step.initial); input.className = 'talk__slider'; input.setAttribute('aria-label', label);
    const output = text(step.valueText(step.initial), dist ? 't-body talk__lv' : 't-body', 'output');
    input.setAttribute('aria-valuetext', output.textContent);
    const gap = dist ? faces(step.who) : null;
    const move = () => gap?.setAttribute('style', `--p:${(Number(input.value) - step.min) / (step.max - step.min)}`);
    move();
    input.addEventListener('input', () => {
      move();
      output.textContent = step.valueText(Number(input.value)); input.setAttribute('aria-valuetext', output.textContent);
    });
    const ends = text('', 'talk__ends', 'div');
    for (const end of step.ends) ends.appendChild(text(end, '', 'span'));
    // With faces the scale words sit right under the slider, as drawn.
    let scale = [input, ends];
    if (gap) { const box = text('', '', 'div'); box.append(input, ends); scale = [box, gap]; }
    const ok = button(step.ok, () => onPick(Number(input.value), ok), 'ok', 'btn btn--primary');
    parent.append(...scale, output, ok);
    return;
  }
  const group = text('', step.kind === 'choice' ? 'talk__act' : `talk__${step.kind}`, 'div');
  group.setAttribute('role', 'group'); group.setAttribute('aria-label', label);
  for (const [k, option] of step.options.entries()) {
    const choice = button('', () => onPick(option.value, choice), String(option.value), step.kind === 'objs' ? 'talk__obj' : 'talk__choice');
    stagger(choice, k);
    if (option.art) choice.appendChild(option.art());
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

// Slip jar and pencil of the approved mock (approved-mocks/2026-12-23_art-school.html).
function shape(tag, attrs, fill, stroke) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  if (fill) node.setAttribute('fill', fill === 'none' ? fill : `var(--${fill})`);
  if (stroke) node.setAttribute('stroke', `var(--${stroke})`);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  return node;
}

// The mock's idle rocking; the phone's reduce-motion setting is not read (Kenny 12/24).
export const ART_ROCK = `
@keyframes art-rock { 0%,100% { rotate:-2.5deg; } 50% { rotate:2.5deg; } }
.art-rock { animation:art-rock 4s ease-in-out infinite; }
`;

// A tool that waits for a touch lifts 3px (confirmed motion, 12/24). Neighbours get their own delay.
export const ART_LIFT = `
@keyframes art-lift { 0%,100% { translate:0; } 50% { translate:0 -3px; } }
.art-lift { animation:art-lift 3.6s ease-in-out infinite; }
`;

// The eight rods as [x, y, height, tilt, fill, turn centre y].
const RODS = [
  [22, 37, 72, -4, 'light'], [58, 34, 72, -1, 'light'], [115, 27, 78, 1.5, 'light'], [40, 29, 78, -2],
  [77, 25, 82, 0.5], [96, 31, 76, -0.5], [134, 35, 72, 2.5], [152, 39, 70, 4],
];
const JAR = 'M 23 86 H 167 A 18 18 0 0 1 185 104 V 181 A 54 54 0 0 1 131 235 H 59 A 54 54 0 0 1 5 181 V 104 A 18 18 0 0 1 23 86 Z';

// mix(count) moves the rods after each shake; mix(0) is the drawing of the mock.
export function slipJar(label) {
  const svg = shape('svg', { viewBox: '0 0 190 236', 'aria-hidden': 'true', focusable: 'false', overflow: 'visible' });
  const rods = RODS.map(([x, y, height, tilt, tone]) => svg.appendChild(shape('rect',
    { x, y, width: 15, height, rx: 7.5, 'stroke-width': 1, transform: `rotate(${tilt} ${x + 7.5} 95)` },
    tone ? 'talk-obj-wood-light' : 'talk-obj-wood', 'talk-obj-wood-deep')));
  const slots = RODS.map(rod => rod[0]).sort((a, b) => a - b);
  const mix = count => {
    if (!count) return;
    rods.forEach((rod, i) => {
      const x = slots[(i * 3 + count * 5) % 8];
      rod.setAttribute('x', String(x));
      rod.setAttribute('transform', `translate(0 ${((i * 7 + count * 11) % 5) * -5 + 6}) rotate(${((i * 5 + count * 3) % 5 - 2) * 3} ${x + 7.5} 95)`);
    });
  };
  const words = shape('text', { x: 95, y: 168, 'text-anchor': 'middle', 'font-size': 17, 'font-weight': 600 }, 'talk-obj-ink');
  words.textContent = label;
  for (const node of [
    shape('path', { d: JAR }, 'talk-obj-sand'),
    shape('path', { d: 'M 157 96 H 183 A 18 18 0 0 1 184.5 104 V 181 A 53.5 53.5 0 0 1 131 234.5 H 98 C 135 234 162 214 162 178 V 104 C 162 99 160 96 157 96 Z', 'fill-opacity': 0.45 }, 'talk-obj-wood-light'),
    shape('path', { d: 'M 7 96 H 183 A 18 18 0 0 1 184.5 102 H 5.5 A 18 18 0 0 1 7 96 Z', 'fill-opacity': 0.3 }, 'talk-obj-wood-light'),
    shape('path', { d: 'M 21 112 V 181 A 38 38 0 0 0 30 205', 'stroke-width': 12, 'stroke-linecap': 'round', 'stroke-opacity': 0.85 }, 'none', 'talk-obj-glass'),
    shape('path', { d: JAR, 'stroke-width': 1 }, 'none', 'talk-obj-line'),
    shape('rect', { x: 0.5, y: 80, width: 189, height: 16, rx: 10, 'stroke-width': 1 }, 'talk-obj-sand', 'talk-obj-line'),
    shape('rect', { x: 12, y: 84, width: 46, height: 5, rx: 2.5, 'fill-opacity': 0.85 }, 'talk-obj-glass'),
    words,
  ]) svg.appendChild(node);
  return { svg, mix };
}

// The pencil seen from above, tip to the right; the face name is HTML text laid over the body by the caller.
export function pencilDrawing() {
  const svg = shape('svg', { viewBox: '0 0 320 58', 'aria-hidden': 'true', focusable: 'false', overflow: 'visible' });
  const path = (d, fill, extra = {}) => shape('path', { d, ...extra }, fill);
  const rect = (x, y, width, height, fill, extra = {}) => shape('rect', { x, y, width, height, ...extra }, fill);
  for (const node of [
    path('M 280 6 H 284 L 320 29 L 284 52 H 280 Z', 'talk-obj-tip'),
    path('M 280 42 L 320 29 L 284 52 H 280 Z', 'talk-obj-wood', { 'fill-opacity': 0.3 }),
    path('M 309 22 L 320 29 L 309 36 Q 307.5 29 309 22 Z', 'talk-obj-lead'),
    path('M 30 6 H 284 Q 282 11 286 16 H 30 Z', 'talk-obj-pencil-light'),
    path('M 30 16 H 286 Q 281 29 286 42 H 30 Z', 'talk-obj-pencil'),
    path('M 30 42 H 286 Q 282 47 284 52 H 30 Z', 'talk-obj-pencil-dark'),
    path('M 18 6 H 10 A 10 10 0 0 0 0 16 V 42 A 10 10 0 0 0 10 52 H 18 Z', 'mascot-moon-cheek'),
    rect(4, 11, 10, 5, 'talk-obj-paper', { rx: 2.5, 'fill-opacity': 0.35 }),
    rect(18, 6, 12, 46, 'talk-obj-metal'),
    rect(18, 6, 12, 10, 'talk-obj-paper', { 'fill-opacity': 0.3 }),
    rect(18, 42, 12, 10, 'talk-obj-ink', { 'fill-opacity': 0.12 }),
    ...[22, 26].map(x => shape('line', { x1: x, y1: 9, x2: x, y2: 49, 'stroke-opacity': 0.22, 'stroke-width': 1.5, 'stroke-linecap': 'round' }, null, 'talk-obj-ink')),
  ]) svg.appendChild(node);
  return svg;
}
