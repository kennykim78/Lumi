// Yut day tool behind the flag v2Yut: every Saturday, and 설 and 추석 for three days. Korea only.
// Drawing, throw motion and words: approved-mocks/2026-12-24-yut-event.html. The page draws no sound.
// Motion always runs: there is no reduced-motion variant.
import { lunarToSolar } from '../engine/lunar.js';
import { hashSeed, rng } from '../engine/seed.js';
import { LUNAR_TABLE } from '../locale/kr/lunarTable.js';
import { seasonToolFor } from './seasonTool.js';
import { shiftDate } from './datePaging.js';
import { t } from './i18nClient.js';

export const YUT = 'yut';
export const YUT_ACTION_MS = 2150;
const FACES = Object.freeze(['do', 'gae', 'geol', 'yut', 'mo']);
const FACE_BY_BAND = Object.freeze({ good: 'mo', smooth: 'yut', neutral: 'geol', caution: 'gae', hard: 'do' });
// How many sticks show the flat side.
const FLAT = Object.freeze({ do: 1, gae: 2, geol: 3, yut: 4, mo: 0 });
const HOLIDAYS = Object.freeze([['seol', 1, 1], ['chuseok', 8, 15]]);

/** @param {string} when 'YYYY-MM-DD' @returns {'seol'|'chuseok'|'saturday'|null} */
export function yutDayFor(when, country) {
  // The porridge day and the full moon day win over Saturday.
  if (country !== 'KR' || seasonToolFor(when, country)) return null;
  const [year, month, day] = String(when).split('-').map(Number);
  for (const [id, m, d] of HOLIDAYS) {
    const main = lunarToSolar(LUNAR_TABLE, { y: year, m, d, leap: false });
    if (main.status === 'ok' && [-1, 0, 1].some(n => shiftDate(main.dates[0], n) === when)) return id;
  }
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay() === 6 ? 'saturday' : null;
}

/**
 * With the day's fortune the shape follows its band. Without it the date alone sets the shape and
 * `flow` (the sentence of the day's sign) stands in for a fortune sentence.
 */
export function yutReaction({ when, day, band, interp, flow }) {
  if (band && !FACE_BY_BAND[band]) throw new TypeError(`yut: unknown band ${band}`);
  const face = band ? FACE_BY_BAND[band] : FACES[Math.floor(rng(hashSeed(`yut:${when}`))() * FACES.length)];
  return { instrument: YUT, day, face, band: band || null, byDate: !band, signal: t(`yut.face.${face}`), interp: band ? interp : flow };
}

/** The sentences the talk says for yut. `copy` is the talk's own text lookup. */
export function yutWords(reaction) {
  const came = () => t(`yut.came.${reaction.face}`);
  return {
    copyKey: key => ['nobirth.opening', 'nobirth.fine', 'filled.hello'].includes(key) ? `yut.${key}` : null,
    ask: () => t(`yut.ask.${reaction.day}`),
    reply: (birthless, copy) => (reaction.byDate
      ? [`${came()} ${t('yut.fixedByDate')}`, `${t('yut.try')} ${reaction.interp}`, ...(birthless ? [copy('nobirth.toolLater')] : [])]
      : [`${came()} ${t('yut.fixedByFortune')} ${reaction.interp}`]),
    // The line on the result screen; null = the talk's own tool line.
    line: () => (reaction.byDate ? `${came()} ${reaction.interp}` : null),
  };
}

const CROSS = [-22, 0, 22].map(y => `<path d="M-4 ${y - 4}l8 8m0-8l-8 8" stroke="var(--color-text)" stroke-width="1.8" stroke-linecap="round"/>`).join('');
const side = flat => `<rect x="-8" y="-42" width="16" height="84" rx="8" fill="var(${flat ? '--talk-obj-wood' : '--talk-obj-wood-deep'})" stroke="var(--talk-obj-wood-deep)" stroke-width="1.5"/>${flat ? '' : CROSS}`;
// Flight time (s), height and turn of each stick.
const FLY = [[1.25, -38, 540], [1.45, -46, -540], [1.6, -42, 540], [1.38, -34, -540]];

function sticks(flatCount) {
  return '<svg viewBox="-20 -24 140 124" aria-hidden="true">' + [14, 38, 62, 86].map((x, i) => {
    const [time, height, turn] = FLY[i], flat = i < flatCount;
    return `<g transform="translate(${x} 97)"><ellipse class="shade" rx="10" ry="2" fill="var(--color-border)" style="--t:${time}s"/></g>`
      + `<g transform="translate(${x} 50)" style="--t:${time}s;--h:${height}px;--r:${turn}deg;--w:-${i * 0.7}s"><g class="fly"><g class="land">`
      + `<g transform="rotate(${[-4, 3, -2, 5][i]})"><g class="idle"><g class="turn"><g class="roll"><g class="fa">${side(flat)}</g><g class="fb">${side(!flat)}</g></g></g></g></g></g></g></g>`;
  }).join('') + '</svg>';
}

const STYLES = `
.yut-scene { width:100%; max-width:210px; display:block; margin:0 auto; pointer-events:none; }
.yut-scene svg { display:block; width:100%; height:auto; overflow:visible; }
.rc41-tool-surface:has(> .yut-scene) { position:relative; z-index:1; overflow:visible; }
.yut-scene g, .yut-scene ellipse { transform-box:view-box; transform-origin:0 0; }
.yut-scene .idle { animation:yut-idle 2.4s ease-in-out infinite alternate; animation-delay:var(--w); }
.yut-scene .fb { opacity:0; }
.yut-scene[data-phase="go"] .idle { animation:none; }
.yut-scene[data-phase="go"] .fly { animation:yut-fly var(--t) linear both; }
.yut-scene[data-phase="go"] .turn { animation:yut-turn var(--t) linear both; }
.yut-scene[data-phase="go"] .roll { animation:yut-roll calc(var(--t)/4) linear 4; }
.yut-scene[data-phase="go"] .fa { animation:yut-a calc(var(--t)/4) step-end 4; }
.yut-scene[data-phase="go"] .fb { animation:yut-b calc(var(--t)/4) step-end 4; }
.yut-scene[data-phase="go"] .land { animation:yut-land .42s ease-out var(--t) both; }
.yut-scene[data-phase="go"] .shade { animation:yut-shade var(--t) linear both; }
@keyframes yut-idle { from { transform:rotate(-2.5deg); } to { transform:rotate(2.5deg); } }
@keyframes yut-fly { 0% { transform:translateY(0); animation-timing-function:ease-in; } 10% { transform:translateY(6px); animation-timing-function:cubic-bezier(.2,.7,.4,1); } 52% { transform:translateY(var(--h)); animation-timing-function:cubic-bezier(.6,0,.8,.4); } 100% { transform:translateY(0); } }
@keyframes yut-turn { 0%,10% { transform:rotate(0); } 100% { transform:rotate(var(--r)); } }
@keyframes yut-roll { 0%,50%,100% { transform:scaleX(1); } 25%,75% { transform:scaleX(.12); } }
@keyframes yut-a { 0% { opacity:1; } 25% { opacity:0; } 75%,100% { opacity:1; } }
@keyframes yut-b { 0% { opacity:0; } 25% { opacity:1; } 75%,100% { opacity:0; } }
@keyframes yut-land { 0% { transform:translateY(0); } 35% { transform:translateY(-9px) rotate(4deg); } 70% { transform:translateY(0) rotate(-2deg); } 100% { transform:none; } }
@keyframes yut-shade { 0%,100% { transform:scaleX(1); opacity:.5; } 52% { transform:scaleX(.55); opacity:.2; } }
`;

/** Before the throw two sticks show the flat side. */
export function yutScene() {
  const box = document.createElement('div');
  box.className = 'yut-scene';
  box.innerHTML = sticks(2);
  const style = document.createElement('style'); style.textContent = STYLES;
  box.appendChild(style);
  return box;
}

/** @param {'go'|'end'} phase 'go' throws the sticks, 'end' leaves them lying. */
export function showYut(box, face, phase) {
  box.innerHTML = sticks(FLAT[face]);
  const style = document.createElement('style'); style.textContent = STYLES;
  box.appendChild(style);
  box.setAttribute('data-phase', phase);
}
