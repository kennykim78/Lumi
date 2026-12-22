/* Pictures of 내 마음 맞히기 and 같이 할 일 정하기, frames 145-166 of the approved mockup
 * (2026-12-22_mock-group.html). Extracted, not redrawn; faces and shared props come from base.js.
 * Colours are tokens of play-tokens.css, so they need a .play-root above. No ids. */
import { face } from './base.js';

const svg = (w0, h0, width, height, body) =>
  `<svg viewBox="0 0 ${w0} ${h0}" width="${width}" height="${height}" aria-hidden="true">${body}</svg>`;
const at = (transform, body) => `<g transform="${transform}">${body}</g>`;
/** What is inside a finished picture, to place it in another one. */
const inside = markup => markup.replace(/^<svg[^>]*>|<\/svg>$/g, '');
const line = (d, color, width) =>
  `<path fill="none" stroke="var(--${color})" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
const question = '<path d="M-7 -5q0-8 7-8t7 7q0 5-7 8v4" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="4" stroke-linecap="round"/>'
  + '<circle cy="13" r="2.600" fill="var(--mascot-moon-ink)"/>';
const heart = delay => `<path class="beat" style="--d:-${delay}s" d="M0 10C-14 1-12-9-6-9-3-9 0-7 0-4 0-7 3-9 6-9 12-9 14 1 0 10Z" fill="var(--mascot-heart-cheek)"/>`;

/* 48x48 icons of the rules sheets (frames 146, 158) and of the bet (frame 150). */
const ICONS = {
  lock: line('M15 22v-6q0-9 9-9t9 9v6', 'mascot-moon-ink', 4)
    + '<rect x="9" y="21" width="30" height="22" rx="6" fill="var(--wood)"/>' + line('M24 29v5', 'mascot-sun-ink', 4),
  thought: '<ellipse cx="24" cy="23" rx="20" ry="15" fill="var(--b-c)"/><circle cx="12" cy="41" r="4" fill="var(--b-c)"/>'
    + at('translate(24 22) scale(0.8)', question),
  heart: at('translate(24 25) scale(1.8)', heart('0.33')),
  hand: '<path d="M15 28 25 9q3-4 6 0t-1 8l-4 7M22 25l12-3q5 0 4 4l-9 13q-4 5-11 2-7-4-3-13Z" fill="var(--mascot-sun-body)" stroke="var(--mascot-sun-body)" stroke-width="3" stroke-linejoin="round"/>'
    + at('translate(38 9) scale(0.7)', heart('1.06')),
  question: at('translate(24 24) scale(1.35)', question),
  cards: '<rect x="4" y="11" width="18" height="26" rx="5" fill="var(--mascot-sun-body)"/><rect x="26" y="11" width="18" height="26" rx="5" fill="var(--mascot-cloud-body)"/>',
  dumbbell: line('M12 25h24', 'mascot-moon-ink', 5) + line('M11 16v18M37 16v18', 'illus-number-mark', 7)
    + line('M4 21v8M44 21v8', 'mascot-block-body', 5),
  /* A place and an act, frames 157-166. */
  suitcase: '<path d="M8 36V20q0-4 4-4h24q4 0 4 4v16q0 4-4 4H12q-4 0-4-4Z" fill="var(--mascot-sun-body)"/>'
    + line('M17 16v-5q0-3 3-3h8q3 0 3 3v5M17 18v20M31 18v20', 'mascot-sun-ink', 3),
  photo: '<rect x="8" y="6" width="32" height="37" rx="4" fill="var(--surface)" stroke="var(--wood-dark)" stroke-width="3"/>'
    + '<rect x="13" y="11" width="22" height="20" fill="var(--b-c)"/><circle cx="24" cy="21" r="6" fill="var(--mascot-sun-body)"/>',
};
export const ICON_NAMES = Object.keys(ICONS);

export function icon(name, size = 34) {
  if (!Object.hasOwn(ICONS, name)) throw new Error(`play art: no icon "${name}"`);
  return svg(48, 48, size, size, ICONS[name]);
}

const hopping = (name, delay) => `<g class="hop" style="--d:-${delay}s">${inside(face(name))}</g>`;

/** One face in a spotlight (frames 150, 162). */
export const spotlight = name => svg(280, 200, 280, 200,
  '<path class="flick" d="M112 0h56l70 176H42Z" fill="var(--wood)" opacity=".28"/>'
  + '<ellipse cx="140" cy="178" rx="98" ry="16" fill="var(--wood)" opacity=".5"/>'
  + at('translate(83 66) scale(2.1)', hopping(name, '0.36')));

/** Two faces and an equals sign (frame 155). */
export const equal = (left, right) => svg(280, 150, 280, 150,
  at('translate(22 38) scale(1.75) rotate(-5 27 27)', inside(face(left)))
  + at('translate(164 38) scale(1.75) rotate(5 27 27)', inside(face(right)))
  + line('M128 28h24M128 42h24', 'primary', 6));

const PAPER = ['primary', 'wood', 'd-i', 'mascot-cloud-body', 'mascot-sun-body'];
const CONFETTI = Array.from({ length: 20 }, (_, i) => {
  const x = (i * 47) % 300, y = (i * 29) % 70;
  return `<g class="cf" style="--d:-${((1.05 + 0.73 * i) % 5).toFixed(2)}s"><rect x="${x}" y="${y}" width="${i % 2 ? 10 : 7}" height="5" rx="1.500" `
    + `transform="rotate(${(i * 37) % 180} ${x} ${y})" fill="var(--${PAPER[i % PAPER.length]})"/></g>`;
}).join('');

/** Two faces under confetti (frame 154). */
export const party = (left, right) => svg(300, 150, 300, 150, CONFETTI
  + at('translate(84 72) scale(1.25) rotate(-6 27 27)', hopping(left, '0.65'))
  + at('translate(152 56) scale(1.25) rotate(6 27 27)', hopping(right, '1.38')));

/** A card torn in two over its picture, a finished 48x48 svg (frame 160). */
export const torn = picture => {
  const half = (d, turn = '') => `<path d="${d}"${turn} fill="var(--alt)" stroke="var(--border-strong)" stroke-width="3"/>`;
  return svg(100, 110, 150, 165, `<g class="shk">${half('M14 8h36l-7 26 12 20-10 22 7 26H14q-8 0-8-8V16q0-8 8-8Z')}`
    + half('M58 8h28q8 0 8 8v78q0 8-8 8H60l-7-26 10-22-12-20Z', ' transform="rotate(9 76 100)"')
    + `<g transform="translate(26 30)" opacity=".75">${inside(picture)}</g></g>`);
};

/* Answer pictures, in the order of the pack's options: inner 3 is the question of frames 147 and 149,
 * inner 1 the hard-day question. A question shows four pictures or none. */
const still = name => inside(face(name)).replace(/^<g class="mv"[^>]*>|<\/g>$/g, '');
const ANSWERS = {
  'inner:1': [
    at('translate(-1 8) scale(.56)', still('cloud')) + at('translate(19 8) scale(.56)', still('bear')),
    '<path d="M5 26h38q-2 16-19 16T5 26Z" fill="var(--mascot-block-body)"/>'
      + '<ellipse cx="24" cy="26" rx="19" ry="7" fill="var(--illus-rose-label)"/>' + line('M14 25l8-2M26 27l9-2M20 29h5', 'surface', 6),
    '<path d="M5 9h27v18H17l-6 6v-6H5Z" fill="var(--mascot-heart-body)"/><path d="M43 19H29v0 13H19v3h12l7 6v-6h5Z" fill="var(--primary)"/>',
    '<path d="M12 43V7h22v36" fill="var(--wood)"/>' + line('M8 43h32', 'wood-dark', 3) + '<circle cx="29" cy="25" r="2.500" fill="var(--mascot-sun-ink)"/>',
  ],
  'inner:3': [
    '<path d="M5 10h38v24H22l-9 8v-8H5Z" fill="var(--b-c)" stroke="var(--b-c)" stroke-width="3" stroke-linejoin="round"/><path fill="none" stroke="var(--mascot-moon-ink)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M15 22h.1M24 22h.1M33 22h.1"/>',
    '<circle cx="24" cy="25" r="18" fill="var(--mascot-heart-body)"/><path fill="none" stroke="var(--mascot-heart-ink)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M13 18l7 3M35 18l-7 3M19 35q5-5 10 0"/><circle cx="17" cy="25" r="2" fill="var(--mascot-heart-ink)"/><circle cx="31" cy="25" r="2" fill="var(--mascot-heart-ink)"/>',
    '<rect x="4" y="25" width="40" height="14" rx="5" fill="var(--illus-number-mark)"/><rect x="6" y="19" width="13" height="9" rx="4" fill="var(--surface)" stroke="var(--mascot-block-body)" stroke-width="2"/><circle cx="17" cy="22" r="7" fill="var(--mascot-heart-body)"/><path fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M29 16h6l-6 6h6M38 6h5l-5 5h5"/><path fill="none" stroke="var(--mascot-moon-ink)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M6 39v4M42 39v4"/>',
    '<path d="M10 38l3-11L33 7l8 8-20 20Z" fill="var(--primary)"/><path d="M10 38l3-11 8 8Z" fill="var(--wood)"/><path fill="none" stroke="var(--mascot-moon-ink)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M8 44h30"/>',
  ],
};

/** The pictures of a question's answers, or null when it has none. */
export const answers = (bucket, n) => ANSWERS[`${bucket}:${n}`]?.map(body => svg(48, 48, 52, 52, body)) ?? null;
