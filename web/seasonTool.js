// Season day tools behind the flag v2SeasonTool: red bean porridge on the winter solstice (동지), the full
// moon on the first full moon of the lunar year (정월대보름). Korean calendar only.
// Drawings, motion and the 3.3 s action are copied from drafts/2026-12-24-p4-season-sound.html (approved).
// Motion always runs: there is no reduced-motion variant.
import { solarTermInstant } from '../engine/solarterms.js';
import { lunarToSolar } from '../engine/lunar.js';
import { LUNAR_TABLE } from '../locale/kr/lunarTable.js';

export const SEASON_ACTION_MS = 3300;
export const SEASON_TOOLS = Object.freeze(['bowl', 'moon']);

/** @param {string} when 'YYYY-MM-DD' @returns {'bowl'|'moon'|null} */
export function seasonToolFor(when, country) {
  if (country !== 'KR') return null;
  const year = Number(String(when).slice(0, 4));
  const solstice = solarTermInstant(year, 270);
  const pad = n => String(n).padStart(2, '0');
  if (when === `${solstice.year}-${pad(solstice.month)}-${pad(solstice.day)}`) return 'bowl';
  const moon = lunarToSolar(LUNAR_TABLE, { y: year, m: 1, d: 15, leap: false });
  return moon.status === 'ok' && moon.dates[0] === when ? 'moon' : null;
}

const place = (x, y, inner) => `<g transform="translate(${x} ${y})">${inner}</g>`;
const EGG = '<ellipse rx="10" ry="8" fill="var(--v2-surface-card)" stroke="var(--v2-accent-line-active)" stroke-width="2"/>';
// Goes round on a flat ring inside the bowl and stays upright.
const ring = (deg, inner, cls) => `<g transform="rotate(${deg})">${place(40, 0, `<g transform="rotate(${-deg})"><g class="back"><g class="up"><g class="${cls || 'bob'}"${cls ? '' : ` style="animation-delay:-${deg / 90}s"`}>${inner}</g></g></g></g>`)}</g>`;

function bowl() {
  const spoon = '<path d="M0 0L16-82" stroke="var(--color-accent-warm)" stroke-width="7" stroke-linecap="round"/><ellipse rx="11" ry="6" fill="var(--color-accent-warm)"/>';
  const jumps = [[-14, 1], [4, 2], [18, 3]].map(([x, n]) => place(100 + x, 88, `<g class="jump j${n}" style="--x:${x}px">${EGG}</g>`)
    + [[-16, -20], [-6, -30], [8, -28], [17, -18]].map(([dx, dy]) => place(100 + x * 2.6, 88,
      `<circle class="drop" r="3" fill="var(--mascot-heart-ink)" style="--x:${dx}px;--y:${dy}px;animation-delay:${(2.14 + n * 0.28).toFixed(2)}s"/>`)).join('')).join('');
  const steam = [70, 100, 130].map(x => `<path d="M${x} 66q-9-9 0-18t0-18"/>`).join('');
  return '<svg viewBox="0 0 200 150" aria-hidden="true"><g class="bowl">'
    + '<path d="M80 136h40v10H80z" fill="var(--v2-accent-soft)" stroke="var(--v2-accent-line-active)" stroke-width="2"/>'
    + '<path d="M32 92 A68 50 0 0 0 168 92 Z" fill="var(--v2-accent-soft)" stroke="var(--v2-accent-line-active)" stroke-width="2"/>'
    + '<ellipse cx="100" cy="92" rx="68" ry="23" fill="var(--v2-surface-card)" stroke="var(--v2-accent-line-active)" stroke-width="2"/>'
    + '<ellipse cx="100" cy="93" rx="61" ry="18.5" fill="var(--mascot-heart-ink)"/>'
    + '<g class="flat"><g class="orbit"><path d="M-50 0A50 50 0 0 1 0-50M50 0A50 50 0 0 1 0 50M-24 0A24 24 0 0 1 0-24M24 0A24 24 0 0 1 0 24" fill="none" stroke="var(--mascot-heart-cheek)" stroke-width="3" stroke-linecap="round" opacity=".6"/>'
    + [20, 110, 200, 290].map(deg => ring(deg, EGG)).join('') + ring(65, spoon, 'spoon')
    + `</g></g></g>${jumps}<g class="steam" fill="none" stroke="var(--v2-ink-faint)" stroke-width="5" stroke-linecap="round">${steam}</g></svg>`;
}

const PUFF = '<path d="M-30 12a11 11 0 0 1 2-21 16 16 0 0 1 29-5 13 13 0 0 1 22 9 9 9 0 0 1 5 17z" fill="var(--mascot-block-ray)"/>';
// The app's moon face (web/ui/mascot.js) without its small star.
const FACE = '<circle cx="26" cy="28" r="21" fill="var(--mascot-moon-body)"/>'
  + ['M16 25 Q20 30 24 25', 'M30 25 Q34 30 38 25'].map(d => `<path d="${d}" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/>`).join('')
  + '<ellipse cx="15.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><ellipse cx="38.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/>'
  + '<path d="M22 33 Q26 38 30 33" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/>';

function moon() {
  const stars = [[24, 28], [52, 14], [84, 24], [150, 18], [178, 40], [30, 66], [168, 76]].map(([x, y], n) =>
    `<g class="star" style="--x:${x}px;--y:${y}px;--n:${n};--t:-${(n * 0.37).toFixed(2)}s"><rect x="-4" y="-4" width="8" height="8" rx="1.5" fill="var(--mascot-star)"/></g>`).join('');
  const rings = ['', 'b', 'c'].map(c => `<circle class="ring ${c}" r="21" fill="none" stroke="var(--mascot-moon-body)" stroke-width="1.5"/>`).join('');
  const sparks = [0, 120, 240].map(d => `<rect transform="rotate(${d}) translate(0 -34) rotate(45)" x="-3" y="-3" width="6" height="6" rx="1" fill="var(--mascot-star)"/>`).join('');
  return '<svg viewBox="0 0 200 150" aria-hidden="true"><rect width="200" height="150" fill="var(--mascot-moon-ink)"/>' + stars
    + '<path class="shoot" d="M0 0L28-11" stroke="var(--mascot-star)" stroke-width="3" stroke-linecap="round"/>'
    + `<g class="rise">${rings}<g class="rays"><circle r="35" fill="var(--mascot-moon-body)" opacity=".18"/><circle r="28" fill="var(--mascot-moon-body)" opacity=".3"/><g class="spin">${sparks}</g></g>`
    + `<g class="rock">${place(-26, -28, FACE)}</g></g>`
    + place(66, 118, `<g class="cw l"><g class="cl">${PUFF}</g></g>`) + place(136, 124, `<g class="cw r"><g class="cl r">${PUFF}</g></g>`)
    + '<path d="M0 134Q50 118 104 132T200 126V150H0z" fill="var(--mascot-block-ink)"/></svg>';
}

// Base = before the press, [data-phase="go"] = the action, [data-phase="end"] = after it.
const STYLES = `
.season-scene { width:100%; max-width:280px; margin:0 auto; display:block; pointer-events:none; }
.season-scene svg { display:block; width:100%; height:auto; overflow:hidden; border-radius:var(--radius-lg); }
.season-scene g, .season-scene path, .season-scene ellipse, .season-scene circle { transform-box:view-box; transform-origin:0 0; }
.season-scene .flat { transform:translate(100px,92px) scale(1,.3); }
.season-scene .up { transform:scale(1,3.3333); }
.season-scene .orbit { animation:season-turn 14s linear infinite; }
.season-scene .back { animation:season-turn 14s linear infinite reverse; }
.season-scene .bob { animation:season-bob 1.5s ease-in-out infinite alternate; }
.season-scene .bowl { transform-origin:100px 140px; animation:season-sway 3s ease-in-out infinite; }
.season-scene .steam path { animation:season-steam 2.4s ease-in infinite; }
.season-scene .steam path:nth-child(2) { animation-delay:-.8s; }
.season-scene .steam path:nth-child(3) { animation-delay:-1.6s; }
.season-scene .spoon { transform:translateY(-150px); }
.season-scene .jump, .season-scene .drop { opacity:0; }
.season-scene[data-phase="go"] .orbit, .season-scene[data-phase="go"] .back { animation-duration:.8s; }
.season-scene[data-phase="go"] .bowl { animation:season-stir .4s ease-in-out 5,season-land .28s ease-out 2.42s 3; }
.season-scene[data-phase="go"] .steam path { animation-duration:1s; }
.season-scene[data-phase="go"] .spoon { animation:season-spoon 2.1s ease-in-out both; }
.season-scene[data-phase="go"] .jump { animation:season-jump .75s linear; }
.season-scene[data-phase="go"] .j1 { animation-delay:1.7s; }
.season-scene[data-phase="go"] .j2 { animation-delay:1.98s; }
.season-scene[data-phase="go"] .j3 { animation-delay:2.26s; }
.season-scene[data-phase="go"] .drop { animation:season-drop .5s ease-out; }
@keyframes season-turn { to { transform:rotate(360deg); } }
@keyframes season-bob { from { transform:translateY(-1.5px); } to { transform:translateY(2.5px); } }
@keyframes season-sway { 0%,100% { transform:rotate(-2deg); } 50% { transform:rotate(2deg); } }
@keyframes season-stir { 0%,100% { transform:rotate(0); } 25% { transform:translateX(-4px) rotate(-5deg); } 75% { transform:translateX(4px) rotate(5deg); } }
@keyframes season-land { 0% { transform:scale(1); } 35% { transform:scale(1.06,.9); } 100% { transform:scale(1); } }
@keyframes season-steam { 0% { opacity:0; transform:translateY(16px); } 30% { opacity:.75; } 100% { opacity:0; transform:translateY(-34px); } }
@keyframes season-spoon { 0% { transform:translateY(-150px); } 16%,82% { transform:translateY(0); } 100% { transform:translateY(-150px); } }
@keyframes season-jump { 0% { opacity:1; transform:translate(0,0) scale(1); animation-timing-function:cubic-bezier(.2,.7,.4,1); } 45% { transform:translate(var(--x),-72px) scale(1.5,1.6); animation-timing-function:cubic-bezier(.6,0,.8,.4); } 96% { opacity:1; transform:translate(calc(var(--x)*1.6),0) scale(1); } 100% { opacity:0; transform:translate(calc(var(--x)*1.6),2px) scale(1); } }
@keyframes season-drop { 0% { opacity:1; transform:translate(0,0); } 50% { opacity:1; transform:translate(var(--x),var(--y)); } 100% { opacity:0; transform:translate(calc(var(--x)*1.7),4px); } }
.season-scene .rise { transform:translate(100px,118px); }
.season-scene .rock { animation:season-peek 2.2s ease-in-out infinite; }
.season-scene .rays { transform:scale(0); }
.season-scene .ring { opacity:0; }
.season-scene .cl { animation:season-drift 3.4s ease-in-out infinite alternate; }
.season-scene .cl.r { animation-direction:alternate-reverse; }
.season-scene .star { transform:translate(var(--x),var(--y)) scale(.45); }
.season-scene .star rect { transform-box:fill-box; transform-origin:center; animation:season-twinkle 1.6s ease-in-out infinite; animation-delay:var(--t); }
.season-scene .shoot { opacity:0; }
.season-scene[data-phase="go"] .rise { animation:season-rise 1.7s cubic-bezier(.3,.9,.35,1) both; }
.season-scene[data-phase="go"] .rock { animation:season-hop .45s ease-in-out 1.75s 3; }
.season-scene[data-phase="go"] .cw.l, .season-scene[data-phase="end"] .cw.l { transform:translate(-58px,10px); }
.season-scene[data-phase="go"] .cw.r, .season-scene[data-phase="end"] .cw.r { transform:translate(58px,14px); }
.season-scene .cw { transition:transform 1.1s cubic-bezier(.5,0,.2,1); }
.season-scene[data-phase="go"] .rays { animation:season-rays 1.1s ease-out 1.1s both; }
.season-scene[data-phase="go"] .ring { animation:season-ring 1.1s ease-out 1.4s both; }
.season-scene[data-phase="go"] .ring.b { animation-delay:1.75s; }
.season-scene[data-phase="go"] .ring.c { animation-delay:2.1s; }
.season-scene[data-phase="go"] .star { animation:season-pop .5s ease-out both; animation-delay:calc(1.2s + var(--n)*.14s); }
.season-scene[data-phase="go"] .shoot { animation:season-shoot .8s ease-in 1.9s both; }
.season-scene[data-phase="end"] .rise { transform:translate(100px,66px) scale(1.35); }
.season-scene[data-phase="end"] .rock { animation:season-sway 2.6s ease-in-out infinite; }
.season-scene[data-phase="end"] .rays { transform:scale(1); }
.season-scene .spin { animation:season-turn 16s linear infinite; }
.season-scene[data-phase="end"] .star { transform:translate(var(--x),var(--y)) scale(1); }
.season-scene[data-phase="end"] .ring { animation:season-ring 2.8s ease-out infinite; }
.season-scene[data-phase="end"] .ring.b { animation-delay:.9s; }
.season-scene[data-phase="end"] .ring.c { animation-delay:1.8s; }
@keyframes season-peek { 0%,100% { transform:translateY(3px) rotate(-5deg); } 50% { transform:translateY(-7px) rotate(5deg); } }
@keyframes season-hop { 0%,100% { transform:translateY(0) scale(1.06,.94); } 50% { transform:translateY(-9px) rotate(8deg); } }
@keyframes season-drift { from { transform:translateX(-5px); } to { transform:translateX(5px); } }
@keyframes season-twinkle { 0%,100% { transform:rotate(45deg) scale(.6); } 50% { transform:rotate(45deg) scale(1.2); } }
@keyframes season-rise { 0% { transform:translate(100px,118px) scale(1); } 12% { transform:translate(100px,126px) scale(1.05,.92); } 70% { transform:translate(100px,54px) scale(1.5); } 100% { transform:translate(100px,66px) scale(1.35); } }
@keyframes season-rays { 0% { transform:scale(0); } 70% { transform:scale(1.2); } 100% { transform:scale(1); } }
@keyframes season-ring { 0% { opacity:.8; transform:scale(.9); } 100% { opacity:0; transform:scale(3); } }
@keyframes season-pop { 0% { transform:translate(var(--x),var(--y)) scale(.45); } 60% { transform:translate(var(--x),var(--y)) scale(1.9); } 100% { transform:translate(var(--x),var(--y)) scale(1); } }
@keyframes season-shoot { 0% { opacity:0; transform:translate(190px,8px); } 20% { opacity:1; } 100% { opacity:0; transform:translate(20px,70px); } }
`;

export function seasonScene(id) {
  if (!SEASON_TOOLS.includes(id)) throw new TypeError(`Unknown season tool: ${id}`);
  const box = document.createElement('div');
  box.className = 'season-scene';
  box.innerHTML = id === 'bowl' ? bowl() : moon();
  const style = document.createElement('style'); style.textContent = STYLES;
  box.appendChild(style);
  return box;
}
