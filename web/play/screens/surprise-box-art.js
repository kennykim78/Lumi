/* Art of the surprise box, frames 119-131 of the approved mockup (2026-12-22_mock-group.html).
 * Extracted, not redrawn; boxes, star and jester come from art/base.js. No ids, no words. */
import { boxPieces, face } from '../art/base.js';
import { confetti } from '../art/stage.js';
import { smallArt } from './ideal-type-art.js';

const { giftBox, jester, starFace } = boxPieces;
const svg = (w0, h0, width, height, body) =>
  `<svg viewBox="0 0 ${w0} ${h0}" width="${width}" height="${height}" aria-hidden="true">${body}</svg>`;
const at = (transform, body) => `<g transform="${transform}">${body}</g>`;
const inside = markup => markup.replace(/^<svg[^>]*>|<\/svg>$/g, '');
/** Staggers a motion, in seconds. */
const wait = i => ((0.41 + 0.73 * i) % 5).toFixed(2);

/** An open box with a star in it. */
const starBox = i => '<rect x="-22" y="-14" width="44" height="28" rx="5" fill="var(--illus-rose-light)"/>'
  + '<path d="M-22-9h44v5h-44Z" fill="var(--illus-rose-label)"/>'
  + `<g transform="translate(0 -22) scale(0.75)"><g class="hop" style="--d:-${wait(i)}s">${starFace}</g></g>`
  + '<path d="M-22-5h44v14q0 5-5 5h-34q-5 0-5-5Z" fill="var(--illus-rose-light)"/>'
  + '<path d="M-5-5H5V14H-5Z" fill="var(--illus-rose-label)"/>';
const plainBox = '<rect x="-22" y="-16" width="44" height="30" rx="5" fill="var(--illus-number-frame)"/>'
  + '<rect x="-26" y="-24" width="52" height="13" rx="5" fill="var(--illus-number-mark)"/><path d="M-5-24H5V14H-5Z" fill="var(--wood)"/>';

/** Frame 119. */
export const coverArt = () => svg(300, 200, 300, 200, '<ellipse cx="150" cy="184" rx="124" ry="12" fill="var(--b-c)"/>'
  + at('translate(58 160) scale(1.5)', giftBox(wait(0))) + at('translate(242 160) scale(1.5)', giftBox(wait(1)))
  + at('translate(150 152) scale(1.75)', jester(wait(2)))
  + at('translate(2 46) scale(1.15)', inside(face('cat', { delay: wait(3) })))
  + at('translate(238 46) scale(1.15)', inside(face('cloud', { delay: wait(4) }))));

/** The four icons of frame 120. */
export const howArt = () => [boxIcon(34), smallArt('mic', 34), smallArt('gift', 34),
  svg(48, 48, 34, 34, at('translate(24 24) scale(1.35)',
    '<path d="M-7 -5q0-8 7-8t7 7q0 5-7 8v4" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="4" stroke-linecap="round"/>'
    + '<circle cy="13" r="2.600" fill="var(--mascot-moon-ink)"/>'))];
export const boxIcon = size => svg(48, 48, size, size, at('translate(24 32) scale(.86)', plainBox));
export const callIcon = size => smallArt('mic', size);

/** A box whose content is known: only for the player who holds it, or after it was opened. */
export const knownBox = (kind, i) => (kind === 'gift'
  ? svg(80, 80, 72, 72, at('translate(40 58) scale(1.35)', starBox(i)))
  : svg(80, 100, 72, 90, at('translate(40 80) scale(1.05)', jester(wait(i)))));
/** A closed box, the same picture whatever is in it. */
export const closedBox = i => svg(80, 80, 62, 62, at('translate(40 54) scale(1.35)', giftBox(wait(i))));

/** The stack of one player: closed boxes, and on top those that were opened as gifts. */
export const pileArt = (closed, open, seat) => {
  const count = closed + open;
  // three boxes fit at the mockup's distance; from a fourth the picture grows upwards, so none overlap
  const more = Math.max(0, count - 3) * 30, height = 126 + more;
  return svg(66, height, 58, Math.round(111 * height / 126), `<ellipse cx="33" cy="${118 + more}" rx="30" ry="6" fill="var(--b-c)"/>`
    + Array.from({ length: count }, (_, i) => at(`translate(33 ${102 + more - 30 * i}) scale(0.92)`,
      i < closed ? giftBox(wait(seat + i)) : starBox(seat + i))).join(''));
};

/** Frame 125: the opener at the left, the owner of the box at the right (nobody when it was the opener's own). */
export const burstArt = (opener, owner) => svg(300, 210, 300, 210,
  '<g transform="translate(22 -8) scale(.92)"><path class="burst" d="m140 6 24 48 54-30-16 56 66 8-54 34 42 48-66-8-4 52-46-40-46 40-4-52-66 8 42-48-54-34 66-8-16-56 54 30Z" '
  + 'fill="var(--wood)" stroke="var(--mascot-sun-ray)" stroke-width="6" stroke-linejoin="round"/></g>'
  + at('translate(150 170) scale(1.85)', jester(wait(5)))
  + at('translate(-2 110) scale(1.5) rotate(-12 27 27)', `<g class="shk">${inside(face(opener))}</g>`)
  + (owner ? at('translate(222 110) scale(1.45)', `<g class="dance">${inside(face(owner))}</g>`) : ''));

/** Frame 127. */
export const specialArt = {
  double: () => [0, 1].map(i => svg(80, 80, 56, 56, at('translate(40 58) scale(1.35)', starBox(i)))).join(''),
  undo: () => svg(260, 180, 116, 80, '<circle cx="130" cy="90" r="78" fill="var(--b-t)"/><g class="rock">'
    + '<path fill="none" stroke="var(--primary)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" d="M76 100a55 55 0 1 1 20 34"/>'
    + '<path d="M52 92l46-2-20 32Z" fill="var(--primary)" stroke="var(--primary)" stroke-width="4" stroke-linejoin="round"/></g>'
    + at('translate(130 104) scale(1.3)', giftBox(wait(2)))),
};

/** Frame 128: the winner of the round over up to three opened boxes. */
export const wonArt = (name, boxes) => {
  const count = Math.min(3, Math.max(1, boxes));
  return svg(300, 200, 300, 200, confetti(300, 70)
    + at('translate(100 30) scale(1.85)', `<g class="hop" style="--d:-${wait(3)}s">${inside(face(name))}</g>`)
    + Array.from({ length: count }, (_, i) => at(`translate(${150 + 58 * (i - (count - 1) / 2)} 178)`, starBox(i))).join(''));
};
