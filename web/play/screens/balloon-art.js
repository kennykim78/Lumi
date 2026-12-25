/* Art of the balloon game, frames 132-144 of the approved mockup (2026-12-22_mock-group.html).
 * Extracted, not redrawn; faces come from art/base.js. No ids, no words. */
import { face } from '../art/base.js';

const svg = (w0, h0, width, height, body) =>
  `<svg viewBox="0 0 ${w0} ${h0}" width="${width}" height="${height}" aria-hidden="true">${body}</svg>`;
const at = (transform, body) => `<g transform="${transform}">${body}</g>`;
/** Staggers a motion, in seconds. */
const move = (motion, i, body) => `<g class="${motion}" style="--d:-${((0.53 + 0.73 * i) % 5).toFixed(2)}s">${body}</g>`;
/** The shapes of a face in its 54x54 box, without the motion of face(). */
const bare = name => face(name).replace(/^<svg[^>]*><g class="mv"[^>]*>|<\/g><\/svg>$/g, '');

const CLOUD = '<path d="M-34 22q-16 0-15-14 1-11 13-11 2-19 21-19 14 0 19 12 5-6 14-4 11 2 11 13 12 1 12 12 0 11-13 11Z" fill="var(--surface)"/>';
const STAR = '<path d="m0-20 6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2Z" fill="var(--wood)" stroke="var(--wood-dark)" stroke-width="2.500" stroke-linejoin="round"/>';
const STAR_FACE = STAR
  + '<g class="eye"><circle cx="-4.5" cy="-1" r="1.7" fill="var(--mascot-sun-ink)"/><circle cx="4.5" cy="-1" r="1.7" fill="var(--mascot-sun-ink)"/></g>'
  + '<path d="M-2.5 4q2.5 5 5 0" fill="none" stroke="var(--mascot-sun-ink)" stroke-width="2" stroke-linecap="round"/>';
const CROW = '<path d="M-12-6C-24-28-50-24-52-6-52 10-28 14-12 8ZM12-6C24-28 50-24 52-6 52 10 28 14 12 8Z" fill="var(--mascot-moon-ink)"/>'
  + '<path d="M-3-17q-3-9 3-11 1 6 8 5-1 5-5 7Z" fill="var(--mascot-block-ink)"/><circle r="19" fill="var(--mascot-block-ink)"/>'
  + '<g class="eye"><circle cx="-7" cy="-4" r="3" fill="var(--surface)"/><circle cx="7" cy="-4" r="3" fill="var(--surface)"/></g>'
  + '<path d="M-6 3h12L0 13Z" fill="var(--mascot-sun-ray)"/>';
const HEART = 'M0 10C-14 1-12-9-6-9-3-9 0-7 0-4 0-7 3-9 6-9 12-9 14 1 0 10Z';
const ENVELOPE = '<path d="M-62-62a62 62 0 0 1 124 0q0 38-36 66h-52q-36-28-36-66Z" fill="var(--mascot-heart-body)"/>'
  + '<path d="M-30-62a30 62 0 0 1 60 0q0 38-16 66h-28q-16-28-16-66Z" fill="var(--wood)"/>'
  + '<path d="M-10-62a10 62 0 0 1 20 0q0 38-5 66H-5q-5-28-5-66Z" fill="var(--mascot-heart-cheek)"/>';

const cloud = (x, y, scale, i) => at(`translate(${x} ${y}) scale(${scale})`, move('mv', i, CLOUD));
const star = (x, y, scale, i, shape = STAR_FACE) => at(`translate(${x} ${y}) scale(${scale})`, move('hop', i, shape));
const crow = (x, y, scale, i) => at(`translate(${x} ${y}) scale(${scale})`, move('hop', i, CROW));

/* The basket is as wide as its riders need; the ropes follow it. */
function balloon(spots, riders, half) {
  const rope = half > 34 ? half - 6 : 28;
  return ENVELOPE
    + `<path fill="none" stroke="var(--wood-dark)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M-26 5 ${-rope} 52M26 5 ${rope} 52"/>`
    + riders.map((name, i) => at(`translate(${spots[i]} 24) scale(0.7)`, move('hop', i + 3, bare(name)))).join('')
    + `<path d="M${-half} 50h${half * 2}l-7 28q-1 5-7 5h-${half * 2 - 28}q-6 0-7-5Z" fill="var(--wood-dark)"/>`
    + `<path fill="none" stroke="var(--mascot-sun-ink)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" opacity=".45" d="M${5 - half} 60h${half * 2 - 10}M${9 - half} 71h${half * 2 - 18}"/>`;
}

/* Frames draw up to four riders, 27 apart; more of them move closer inside the four-rider basket. */
function seated(riders) {
  const n = riders.length, step = n > 4 ? 81 / (n - 1) : 27;
  const spots = riders.map((_, i) => +(-19 - (Math.min(n, 4) - 1) * 13.5 + i * step).toFixed(1));
  return balloon(spots, riders, n <= 2 ? 34 : Math.min(58, 10 + 12 * n));
}

/** Frame 132. */
export const coverArt = riders => svg(300, 220, 300, 220, cloud(48, 176, 1, 0) + cloud(262, 104, 0.9, 1)
  + star(38, 56, 1.3, 2) + star(262, 42, 1.1, 3)
  + at('translate(150 116)', move('mv', 4, riders.length === 3 ? balloon([-51, -19, 13], riders, 46) : seated(riders))));

const sky = body => svg(360, 280, 360, 280, '<rect width="360" height="280" fill="var(--b-t)"/>'
  + cloud(56, 206, 1.1, 0) + cloud(318, 92, 0.9, 1) + cloud(300, 236, 1.2, 2) + body);

const chute = (x, y, name, i) => at(`translate(${x[0]} ${x[1]}) scale(${y})`, move('hop', i, '<path d="M-10 26a37 30 0 0 1 74 0q-9-7-18 0-9-7-19 0-9-7-18 0-9-7-19 0Z" fill="var(--mascot-cloud-cheek)"/>'
  + '<path fill="none" stroke="var(--mascot-cloud-ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M-8 27l22 28M62 27 40 55"/>'
  + at('translate(5 42) scale(0.8)', move('mv', i + 1, bare(name)))));

/** Frames 135, 136, 137 and 141. kind: 'stars' | 'crow' | null. off: those who have just got off. */
export function skyArt({ kind, riders, off = [] }) {
  const things = kind === 'stars' ? star(62, 46, 1.3, 1) + star(296, 44, 1.5, 2) + star(42, 132, 1, 3) + star(322, 150, 1.1, 4)
    : kind === 'crow' ? crow(302, 58, 1.05, 1) + crow(52, 86, 0.7, 2) : '';
  const spots = off.length === 1 ? [[[26, 176], 1]] : [[[14, 170], 0.66], [[56, 196], 0.66], [[98, 170], 0.66]];
  const chutes = off.map((name, i) => {
    const [xy, scale] = spots[i % spots.length];
    return chute([xy[0] + Math.floor(i / spots.length) * 210, xy[1]], scale, name, i + 2);
  }).join('');
  return sky(things + (riders.length ? at('translate(180 146) scale(1.08)', move('mv', 5, seated(riders))) : '') + chutes);
}

/** Frame 138. */
export function popArt(fallen) {
  const n = fallen.length, step = n > 1 ? Math.min(84, 250 / (n - 1)) : 0, scale = n <= 3 ? 1.4 : n <= 5 ? 1 : 0.7;
  const faces = fallen.map((name, i) => at(`translate(${(180 - 27 * scale - (n - 1) * step / 2 + i * step).toFixed(1)} 128) scale(${scale}) rotate(${i % 2 ? 14 : -14} 27 27)`,
    move('shk', i + 1, bare(name)))).join('');
  return sky(at('translate(40 -14)', '<path class="burst" d="m140 6 24 48 54-30-16 56 66 8-54 34 42 48-66-8-4 52-46-40-46 40-4-52-66 8 42-48-54-34 66-8-16-56 54 30Z" fill="var(--wood)" stroke="var(--mascot-sun-ray)" stroke-width="6" stroke-linejoin="round"/>')
    + crow(276, 62, 1.2, 1) + crow(84, 58, 1.2, 2)
    + '<path class="shk" d="M136 66q10-26 34-22l-10 24 18 12-26 10ZM226 78q-4-26-26-26l4 22-18 12 24 12Z" fill="var(--mascot-heart-body)"/>'
    + faces + '<path d="M132 214h96l-8 32q-2 6-9 6h-62q-7 0-9-6Z" fill="var(--wood-dark)"/>');
}

/** Frame 140: the helper throws a line to the saved one. */
export const saveArt = (helper, saved) => sky(cloud(74, 112, 1.6, 3)
  + '<path class="mv" fill="none" stroke="var(--wood)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" d="M104 98Q190 60 246 142"/>'
  + at('translate(34 34) scale(1.5)', move('mv', 4, bare(helper)))
  + at('translate(212 134) scale(1.55) rotate(8 27 27)', move('hop', 5, bare(saved)))
  + at('translate(182 62) scale(1.7)', `<path class="beat" style="--d:-0.46s" d="${HEART}" fill="var(--mascot-heart-cheek)"/>`)
  + star(300, 60, 1.2, 1, STAR) + star(330, 120, 0.9, 2, STAR));

const icon = (size, body) => svg(48, 48, size, size, body);

/** The tile "go on". */
export const balloonIcon = size => icon(size, '<path d="M8 19a16 16 0 0 1 32 0q0 8-9 14H17q-9-6-9-14Z" fill="var(--mascot-heart-body)"/>'
  + '<path d="M17 19a7 16 0 0 1 14 0q0 8-4 14h-6q-4-6-4-14Z" fill="var(--wood)"/><rect x="17" y="37" width="14" height="9" rx="3" fill="var(--wood-dark)"/>');
export const chuteIcon = size => icon(size, '<path d="M4 20a20 17 0 0 1 40 0q-5-4-10 0-5-4-10 0-5-4-10 0-5-4-10 0Z" fill="var(--mascot-cloud-cheek)"/>'
  + '<path fill="none" stroke="var(--mascot-cloud-ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M5 21l17 15M43 21 26 36M24 20v14"/>'
  + '<circle cx="24" cy="39" r="7" fill="var(--mascot-cloud-body)"/>'
  + '<g class="eye"><circle cx="21.5" cy="38" r="1" fill="var(--mascot-cloud-ink)"/><circle cx="26.5" cy="38" r="1" fill="var(--mascot-cloud-ink)"/></g>');
export const starIcon = size => icon(size, '<path d="m24 5 6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2Z" fill="var(--wood-dark)" stroke="var(--wood-dark)" stroke-width="2" stroke-linejoin="round"/>');
const crowIcon = size => icon(size, '<path d="M13 21C5 11-1 17 1 25c2 8 9 9 14 6ZM35 21C43 11 49 17 47 25c-2 8-9 9-14 6ZM21 13q-1-7 4-8 0 4 5 4 0 3-3 5Z" fill="var(--mascot-moon-ink)"/>'
  + '<circle cx="24" cy="26" r="15" fill="var(--mascot-block-ink)"/>'
  + '<g class="eye"><circle cx="18" cy="23" r="2.6" fill="var(--surface)"/><circle cx="30" cy="23" r="2.6" fill="var(--surface)"/></g>'
  + '<path d="M19 29h10l-5 8Z" fill="var(--mascot-sun-ray)"/>');
export const ticketIcon = size => icon(size, '<path d="M4 13h40v8q-6 3 0 7v8H4v-8q6-4 0-7Z" fill="var(--primary)"/>'
  + '<path d="M11 18h19v13H11Z" fill="var(--surface)"/>'
  + at('translate(20.5 24.5) scale(0.55)', `<path class="beat" style="--d:-2.52s" d="${HEART}" fill="var(--mascot-heart-cheek)"/>`)
  + '<path fill="none" stroke="var(--surface)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 5" d="M35 16v18"/>');
/** The wrapped stars left on board, frame 135. */
export const leftIcon = size => icon(size, '<rect x="7" y="20" width="34" height="23" rx="4" fill="var(--illus-rose-light)"/>'
  + '<rect x="4" y="14" width="40" height="9" rx="4" fill="var(--illus-rose-label)"/>'
  + '<path fill="none" stroke="var(--mascot-sun-body)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M24 15v28M24 13q-10 1-9-6 6-2 9 6 3-8 9-6 1 7-9 6"/>');
/** Two small faces, frame 144. */
export const duoIcon = (a, b, size) => icon(size, at('translate(0 10) scale(.52)', bare(a)) + at('translate(20 10) scale(.52)', bare(b)));

/** The four icons of frame 133. */
export const howArt = () => [starIcon(34), chuteIcon(34), crowIcon(34), ticketIcon(34)];
