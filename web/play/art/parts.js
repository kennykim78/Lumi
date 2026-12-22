/* Art of the shared parts: drum (frame 48), card back (frame 95), wheel (frame 157).
 * Extracted from the approved mockup (2026-12-22_mock-group.html), not redrawn. No ids, no words. */
import { face } from './base.js';

const svg = (w0, h0, width, height, body) =>
  `<svg viewBox="0 0 ${w0} ${h0}" width="${width}" height="${height}" aria-hidden="true">${body}</svg>`;

const STARS = [
  ['0.00', '21.6', 40, '2'], ['0.73', '50.4', 90, '2'], ['1.46', '84.96', 28, '2'], ['2.19', '108', 70, '2'],
  ['2.92', '237.6', 120, '1.5'], ['3.65', '151.2', 24, '1.5'], ['4.38', '17.28', 130, '1.5'], ['0.11', '244.8', 40, '2'],
].map(([delay, x, y, r]) => `<circle class="tw" style="--d:-${delay}s" cx="${x}" cy="${y}" r="${r}" fill="var(--wood)"/>`).join('');

const stick = (motion, d, x) => `<g class="${motion}"><path d="${d}" stroke="var(--wood)" stroke-width="7" stroke-linecap="round"/>`
  + `<circle cx="${x}" cy="123" r="6" fill="var(--wood-dark)"/></g>`;

const question = (ink) => `<path d="M-7 -5q0-8 7-8t7 7q0 5-7 8v4" fill="none" stroke="var(--${ink})" stroke-width="4" stroke-linecap="round"/>`
  + `<circle cy="13" r="2.600" fill="var(--${ink})"/>`;

/* What floats over the drum: a disc, or on frame 112 a face-down card. */
const TOPS = {
  disc: '<g transform="translate(130 58)"><g class="beat"><circle r="42" fill="var(--mascot-moon-body)"/><g transform="translate(0 0) scale(1.9)">'
    + `${question('mascot-block-ink')}</g></g></g>`,
  card: '<g transform="translate(130 60) scale(.95)"><g class="beat"><rect x="-34" y="-48" width="68" height="96" rx="12" fill="var(--surface)" stroke="var(--mascot-heart-body)" stroke-width="4"/>'
    + `<g transform="translate(0 -2) scale(2)">${question('illus-rose-label')}</g></g></g>`,
};

/** top: 'disc', 'card', or the name of a face that takes the place of the question mark. */
export function drumArt(top = 'disc') {
  return svg(260, 190, 260, 190, STARS
    + (Object.hasOwn(TOPS, top) ? TOPS[top]
      : `<g transform="translate(130 58)"><g class="beat"><circle r="42" fill="var(--mascot-moon-body)"/><g transform="translate(-32.4 -34.8) scale(1.2)">${face(top, { width: 54 })}</g></g></g>`)
    + '<path d="M78 126h104v34q0 14-52 14t-52-14Z" fill="var(--illus-rose-label)"/>'
    + '<path d="M80 132l17 38 17-34 16 38 16-38 17 34 17-38" fill="none" stroke="var(--wood)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
    + '<ellipse cx="130" cy="126" rx="52" ry="14" fill="var(--illus-curry-plate)" stroke="var(--wood-dark)" stroke-width="4"/>'
    + stick('st1', 'M56 92l56 30', 113)
    + stick('st2', 'M204 92l-56 30', 147));
}

export function cardBack() {
  return svg(120, 160, 66, 88,
    '<rect x="2" y="2" width="116" height="156" rx="16" fill="var(--illus-number-label)" stroke="var(--illus-number-frame)" stroke-width="4"/>'
    + '<rect x="13" y="13" width="94" height="134" rx="9" fill="none" stroke="var(--illus-number-frame)" stroke-width="2"/>'
    + '<g transform="translate(33 53)"><rect x="46" y="0" width="8" height="8" rx="1.500" transform="rotate(45 50 4)" fill="var(--wood)"/>'
    + '<circle cx="26" cy="28" r="21" fill="var(--mascot-moon-body)"/>'
    + '<path d="M16 27q4 5 8 0M30 27q4 5 8 0" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/>'
    + '<path d="M26 33v9" stroke="var(--mascot-moon-ink)" stroke-width="3" stroke-linecap="round"/></g>');
}

const SLICES = ['tint', 'b-t', 'c-t', 'd-t2'];
const [CX, CY, R] = [130, 140, 120];

/** Point at `turn` (0..1, clockwise from the top), `radius` from the centre. */
const point = (turn, radius) => {
  const angle = turn * 2 * Math.PI;
  return [CX + radius * Math.sin(angle), CY - radius * Math.cos(angle)];
};

/** @param {string[]} icons one svg (or '') per slice, two or more */
export function wheelArt(icons) {
  const n = icons.length;
  if (n < 2) throw new Error('play art: a wheel needs two slices or more');
  const slices = icons.map((_, i) => {
    const [from, to] = [i, i + 1].map(at => point(at / n, R).map(v => v.toFixed(1)).join(' '));
    return `<path d="M${CX} ${CY}L${from}A${R} ${R} 0 0 1 ${to}Z" fill="var(--${SLICES[i % SLICES.length]})" stroke="var(--surface)" stroke-width="2"/>`;
  }).join('');
  const marks = icons.map((icon, i) => {
    const [x, y] = point((i + 0.5) / n, 78);
    return `<g transform="translate(${(x - 20).toFixed(2)} ${(y - 26).toFixed(2)})">${icon}</g>`;
  }).join('');
  return svg(260, 268, 250, 258,
    `<g class="wheel-turn"><g class="rock" style="--d:-2.44s">${slices}`
    + `<circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="var(--wood-dark)" stroke-width="4"/>`
    + `<circle cx="${CX}" cy="${CY}" r="19.2" fill="var(--wood-dark)"/>${marks}</g></g>`
    + '<path d="M114 4h32l-16 32Z" fill="var(--primary)"/>');
}
