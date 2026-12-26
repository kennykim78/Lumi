/* Faces and shared props of the group play, frames 1-19 of the approved mockup (2026-12-22_mock-group.html).
 * Extracted, not redrawn. Colours are tokens of play-tokens.css, so they need a .play-root above.
 * No ids, so a piece can be on screen any number of times. The only characters are two card numerals. */

const svg = (w0, h0, width, height, body) =>
  `<svg viewBox="0 0 ${w0} ${h0}" width="${width}" height="${height}" aria-hidden="true">${body}</svg>`;

/** Group with a placement. */
const at = (transform, body) => `<g transform="${transform}">${body}</g>`;
/** Group with a motion class; `delay` staggers it, in seconds. */
const move = (motion, delay, body) => `<g class="${motion}" style="--d:-${delay}s">${body}</g>`;

const eyes = (ink, y, left = 20, right = 34, r = '2.3') =>
  `<g class="eye"><circle cx="${left}" cy="${y}" r="${r}" fill="var(--${ink})"/><circle cx="${right}" cy="${y}" r="${r}" fill="var(--${ink})"/></g>`;
const cheeks = (color, y, left = '15', right = '39') =>
  `<ellipse cx="${left}" cy="${y}" rx="3.4" ry="2.1" fill="var(--${color})"/><ellipse cx="${right}" cy="${y}" rx="3.4" ry="2.1" fill="var(--${color})"/>`;
const mouth = (d, ink) => `<path d="${d}" fill="none" stroke="var(--${ink})" stroke-width="2" stroke-linecap="round"/>`;
const disc = (cx, cy, r, color) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--${color})"/>`;

const SUN_RAYS = [
  'M27.0 8.0L27.0 3.0', 'M41.1 13.9L44.7 10.3', 'M47.0 28.0L52.0 28.0', 'M41.1 42.1L44.7 45.7',
  'M27.0 48.0L27.0 53.0', 'M12.9 42.1L9.3 45.7', 'M7.0 28.0L2.0 28.0', 'M12.9 13.9L9.3 10.3',
].map((d) => `<path d="${d}" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/>`).join('');

/* Player order: the n-th name goes with --play-pN-*. Each is drawn in a 54x54 box. */
const FACES = {
  heart: '<path d="M27 11C20 6 21 1 24.500 1c1.500 0 2.500 1 2.500 2 0-1 1-2 2.500-2C33 1 34 6 27 11Z" fill="var(--mascot-heart-body)"/>'
    + disc(27, 31, 20, 'mascot-heart-body') + eyes('mascot-heart-ink', 30) + cheeks('mascot-heart-cheek', 36)
    + mouth('M23 36q4 5 8 0', 'mascot-heart-ink'),
  cloud: '<path d="M27 13V6" stroke="var(--mascot-cloud-plant-leaf)" stroke-width="2.400" stroke-linecap="round"/>'
    + '<path d="M27 7q-9 1-9-6 9-1 9 6Zm0 1q8 1 9-5-8-2-9 5Z" fill="var(--mascot-cloud-cheek)"/>'
    + disc(27, 31, 20, 'mascot-cloud-body') + eyes('mascot-cloud-ink', 30) + cheeks('mascot-cloud-cheek', 36)
    + mouth('M23 36q4 5 8 0', 'mascot-cloud-ink'),
  block: '<path d="M27 4v9" stroke="var(--mascot-block-ray)" stroke-width="2.400"/>'
    + disc(27, 4, '3.800', 'mascot-star')
    + '<rect x="8" y="12" width="38" height="38" rx="14" fill="var(--mascot-block-body)"/>'
    + eyes('mascot-block-ink', 29)
    + '<path d="M23 38h8" stroke="var(--mascot-block-ink)" stroke-width="2" stroke-linecap="round"/>',
  sun: SUN_RAYS + disc(27, 28, 18, 'mascot-sun-body') + eyes('mascot-sun-ink', 26)
    + cheeks('mascot-sun-cheek', 32, '16.5', '37.5') + mouth('M23 31q4 5 8 0', 'mascot-sun-ink'),
  cat: '<path d="M10 24 11 5l13 8ZM44 24 43 5l-13 8Z" fill="var(--gold-body)" stroke="var(--gold-body)" stroke-width="3" stroke-linejoin="round"/>'
    + disc(27, 31, 20, 'gold-body') + eyes('gold-ink', 30) + cheeks('mascot-sun-body', 36)
    + mouth('M23 35.500q2 3 4 0 2 3 4 0', 'gold-ink'),
  bear: disc(14, 13, 7, 'share-mascot-partner-body') + disc(40, 13, 7, 'share-mascot-partner-body')
    + disc(14, 13, 3, 'share-mascot-partner-cheek') + disc(40, 13, 3, 'share-mascot-partner-cheek')
    + disc(27, 31, 20, 'share-mascot-partner-body') + eyes('share-mascot-partner-ink', 30)
    + cheeks('share-mascot-partner-cheek', 36) + mouth('M23 36q4 5 8 0', 'share-mascot-partner-ink'),
  rose: disc(27, 7, 7, 'illus-rose-label') + disc(27, 31, 20, 'illus-rose-light')
    + '<path d="M8 26q19-2 27-14 4 9 11 13-5-16-19-15T8 26Z" fill="var(--illus-rose-label)"/>'
    + eyes('mascot-heart-ink', 32) + cheeks('mascot-heart-body', 38) + mouth('M23 38q4 5 8 0', 'mascot-heart-ink'),
  cap: disc(27, 31, 20, 'illus-number-frame')
    + '<path d="M7 26q2-19 20-19t20 19Z" fill="var(--illus-number-mark)"/>'
    + '<path d="M36 24h15q1 5-6 5h-9Z" fill="var(--illus-number-label)"/>'
    + eyes('mascot-moon-ink', 33) + cheeks('mascot-moon-cheek', 39) + mouth('M23 39q4 5 8 0', 'mascot-moon-ink'),
};

/* Pieces that several props repeat. */
const HEART = 'M0 10C-14 1-12-9-6-9-3-9 0-7 0-4 0-7 3-9 6-9 12-9 14 1 0 10Z';
const beatHeart = (delay) => `<path class="beat" style="--d:-${delay}s" d="${HEART}" fill="var(--mascot-heart-cheek)"/>`;
const starFace = '<path d="m0-20 6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2Z" fill="var(--wood)" stroke="var(--wood-dark)" stroke-width="2.500" stroke-linejoin="round"/>'
  + eyes('mascot-sun-ink', -1, -4.5, 4.5, '1.7') + mouth('M-2.5 4q2.5 5 5 0', 'mascot-sun-ink');
const round = (d, color, width) =>
  `<path fill="none" stroke="var(--${color})" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;

const questionCard = (delay) => move('mv', delay,
  '<rect x="-23" y="-32" width="46" height="64" rx="9" fill="var(--surface)" stroke="var(--mascot-heart-body)" stroke-width="3"/>'
  + at('translate(0 0) scale(1.2)',
    '<path d="M-7 -5q0-8 7-8t7 7q0 5-7 8v4" fill="none" stroke="var(--mascot-heart-ink)" stroke-width="4" stroke-linecap="round"/>'
    + '<circle cy="13" r="2.600" fill="var(--mascot-heart-ink)"/>'));

const numberCard = (delay, digit, color, ink) => move('mv', delay,
  `<rect x="-26" y="-36" width="52" height="72" rx="10" fill="var(--surface)" stroke="var(--${color})" stroke-width="4"/>`
  + `<circle r="19" fill="var(--${color})"/>`
  + `<text y="10" font-size="29" font-weight="700" text-anchor="middle" fill="var(--${ink})">${digit}</text>`
  + `<circle cx="-18" cy="-28" r="2.500" fill="var(--${color})"/><circle cx="18" cy="28" r="2.500" fill="var(--${color})"/>`);

const giftBox = (delay) => move('mv', delay,
  '<rect x="-22" y="-16" width="44" height="30" rx="5" fill="var(--illus-number-frame)"/>'
  + '<rect x="-26" y="-24" width="52" height="13" rx="5" fill="var(--illus-number-mark)"/>'
  + '<path d="M-5-24H5V14H-5Z" fill="var(--wood)"/>'
  + round('M0-25q-13 0-10-9 7-1 10 9 3-10 10-9 3 9-10 9', 'wood-dark', '3.5'));

/** The jumping jester in its open box, 80 wide and 108 high around (0, 0). */
const jester = (delay) => '<path d="M-26-20 -40-34l10-7 16 18Z" fill="var(--illus-number-mark)"/>'
  + move('hop', delay,
    round('M-7-8 8-14-8-21 8-28-6-34', 'mascot-moon-ink', '3.5')
    + disc(0, -49, 16, 'mascot-sun-body')
    + '<path d="M-16-54Q-26-76-34-62q10-2 12 10ZM16-54q10-22 18-8-10-2-12 10ZM-16-56Q0-88 16-56 0-64-16-56Z" fill="var(--primary)"/>'
    + disc(-34, -61, 4, 'wood') + disc(34, -61, 4, 'wood') + disc(0, -75, 4, 'wood')
    + eyes('mascot-sun-ink', -50, -6, 6, '2.2')
    + '<path d="M-6-43h12q-1 7-6 7t-6-7Z" fill="var(--d-i)"/>')
  + '<rect x="-22" y="-14" width="44" height="28" rx="5" fill="var(--illus-number-frame)"/>'
  + '<path d="M-5-14H5V14H-5Z" fill="var(--wood)"/>';
/** Pieces of the surprise box game, drawn around (0, 0); surprise-box-art.js puts them together. */
export const boxPieces = { giftBox, jester, starFace };

const handset = (transform, screen) => at(transform,
  '<rect x="-17" y="-28" width="34" height="56" rx="7" fill="var(--mascot-moon-ink)"/>'
  + `<rect x="-13" y="-21" width="26" height="41" rx="3" fill="var(--${screen})"/>`);

/** Two faces side by side, as on the pair endings. */
const pair = (left, leftDelay, right, rightDelay) =>
  at('translate(22 38) scale(1.75) rotate(-5 27 27)', move('mv', leftDelay, FACES[left]))
  + at('translate(164 38) scale(1.75) rotate(5 27 27)', move('mv', rightDelay, FACES[right]));
const spark = '<path class="beat" d="M146 14l-16 26h14l-8 24 24-32h-14l8-18Z" fill="var(--wood)" stroke="var(--wood-dark)" stroke-width="2" stroke-linejoin="round"/>';

const WHEEL = [
  ['M60 50L60.0 14.0A36 36 0 0 1 91.2 32.0Z', 'a-c'], ['M60 50L91.2 32.0A36 36 0 0 1 91.2 68.0Z', 'c-c'],
  ['M60 50L91.2 68.0A36 36 0 0 1 60.0 86.0Z', 'd-t2'], ['M60 50L60.0 86.0A36 36 0 0 1 28.8 68.0Z', 'b-c'],
  ['M60 50L28.8 68.0A36 36 0 0 1 28.8 32.0Z', 'a-c'], ['M60 50L28.8 32.0A36 36 0 0 1 60.0 14.0Z', 'c-c'],
].map(([d, color]) => `<path d="${d}" fill="var(--${color})" stroke="var(--surface)" stroke-width="2"/>`).join('');

const HALO_RAYS = [
  'M130.0 26.0L130.0 12.0', 'M175.3 44.7L185.2 34.8', 'M194.0 90.0L208.0 90.0', 'M175.3 135.3L185.2 145.2',
  'M130.0 154.0L130.0 168.0', 'M84.7 135.3L74.8 145.2', 'M66.0 90.0L52.0 90.0', 'M84.7 44.7L74.8 34.8',
].map((d) => `<path d="${d}" stroke="var(--wood)" stroke-width="5" stroke-linecap="round"/>`).join('');

const FULL_TABLE = [
  ['heart', 34, 22, '4.31'], ['cloud', 96, 22, '0.04'], ['block', 158, 22, '0.77'], ['sun', 220, 22, '1.50'],
  ['cat', 34, 70, '2.23'], ['bear', 96, 70, '2.96'], ['rose', 158, 70, '3.69'], ['cap', 220, 70, '4.42'],
].map(([name, x, y, delay]) => at(`translate(${x} ${y}) scale(0.98)`, move('hop', delay, FACES[name]))).join('');

/* name: [viewBox width, viewBox height, width, height, body] */
const PROPS = {
  /* Game cards of the list (frames 1-2). */
  bomb: [120, 90, 100, 75, at('translate(10 -2) scale(0.88)',
    '<path d="M66 22q6-16 20-12" fill="none" stroke="var(--wood-dark)" stroke-width="5" stroke-linecap="round"/>'
    + '<path class="spark" d="M90 0l3 7 8-1-5 6 5 7-8-1-4 7-3-8-8-1 7-5-2-8 7 4Z" fill="var(--mascot-sun-body)" stroke="var(--d-i)" stroke-width="1.500" stroke-linejoin="round"/>'
    + '<rect x="52" y="18" width="20" height="13" rx="4" transform="rotate(22 62 24)" fill="var(--mascot-block-ink)"/>'
    + disc(50, 62, 36, 'mascot-moon-ink')
    + '<path d="M26 50q5-12 15-15" fill="none" stroke="var(--mascot-moon-body)" stroke-width="5" stroke-linecap="round"/>'
    + disc(38, 60, 4, 'surface') + disc(62, 60, 4, 'surface')
    + '<path d="M43 71q7 7 14 0" fill="none" stroke="var(--surface)" stroke-width="3.500" stroke-linecap="round"/>'
    + '<ellipse cx="29" cy="70" rx="5" ry="3" fill="var(--mascot-moon-cheek)"/><ellipse cx="71" cy="70" rx="5" ry="3" fill="var(--mascot-moon-cheek)"/>')],
  mafia: [120, 90, 100, 75, disc(60, 46, 42, 'b-c') + at('translate(14 -2) scale(0.77)', move('mv', '3.03',
    '<path d="M14 132Q16 92 60 92t46 40Z" fill="var(--mascot-block-ink)"/><path d="M47 93l13 22 13-22Z" fill="var(--surface)"/>'
    + '<path d="M57 98h6l3 20-6 7-6-7Z" fill="var(--d-i)"/><path d="M47 92 40 104l14 14ZM73 92l7 12-14 14Z" fill="var(--mascot-moon-ink)"/>'
    + disc(60, 63, 31, 'mascot-moon-body')
    + '<path d="M30 60Q46 51 60 58q14-7 30 2-1 16-15 16-10 0-15-8-5 8-15 8-14 0-15-16Z" fill="var(--mascot-moon-ink)"/>'
    + '<ellipse cx="46" cy="65" rx="6" ry="5" fill="var(--surface)"/><ellipse cx="74" cy="65" rx="6" ry="5" fill="var(--surface)"/>'
    + `<g class="look">${disc('48.500', '65.500', '2.800', 'mascot-block-ink')}${disc('76.500', '65.500', '2.800', 'mascot-block-ink')}</g>`
    + '<path d="M52 82q9 6 18-3" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="3" stroke-linecap="round"/>'
    + '<path d="M33 46q-1-32 15-31 7 1 12 6 5-5 12-6 16-1 15 31Z" fill="var(--mascot-block-ink)"/>'
    + '<path d="M33 37h54v9H33Z" fill="var(--d-i)"/><rect x="16" y="42" width="88" height="10" rx="5" fill="var(--mascot-block-ink)"/>'))],
  idealType: [120, 90, 100, 75,
    at('translate(38 48) rotate(-9)', questionCard('3.76'))
    + at('translate(82 48) rotate(9)', questionCard('4.49'))
    + at('translate(60 20) scale(1.5)', beatHeart('0.22'))],
  noticeCard: [120, 90, 100, 75,
    at('translate(36 48) rotate(-13) scale(0.92)', numberCard('3.25', 3, 'c-c', 'c-i'))
    + at('translate(84 48) rotate(13) scale(0.92)', numberCard('3.98', 8, 'd-t2', 'd-i'))
    + at('translate(60 26) scale(1.05)', move('mv', '4.71', starFace))],
  mindGauge: [120, 90, 100, 75,
    '<rect x="6" y="58" width="108" height="20" rx="10" fill="var(--b-c)"/>'
    + '<path d="M60 58h44a10 10 0 0 1 0 20H60Z" fill="var(--a-c)"/>'
    + [18, 39, 60, 81, 102].map((x) => disc(x, 68, 3, 'surface')).join('')
    + '<path d="M39 64V46M81 64V46" stroke="var(--mascot-moon-ink)" stroke-width="3.500" stroke-linecap="round"/>'
    + at('translate(17 4) scale(0.82)', move('mv', '0.44', FACES.cloud))
    + at('translate(59 4) scale(0.82)', move('mv', '1.17', FACES.sun))],
  surpriseBox: [120, 90, 100, 75,
    at('translate(26 70) scale(0.85)', giftBox('1.90'))
    + at('translate(94 70) scale(0.85)', giftBox('2.63'))
    + at('translate(60 72) scale(0.9)', jester('3.36'))],
  balloon: [120, 90, 100, 75, at('translate(60 44) scale(.56)',
    at('translate(0 8) scale(1)', move('mv', '4.09',
      '<path d="M-62-62a62 62 0 0 1 124 0q0 38-36 66h-52q-36-28-36-66Z" fill="var(--mascot-heart-body)"/>'
      + '<path d="M-30-62a30 62 0 0 1 60 0q0 38-16 66h-28q-16-28-16-66Z" fill="var(--wood)"/>'
      + '<path d="M-10-62a10 62 0 0 1 20 0q0 38-5 66H-5q-5-28-5-66Z" fill="var(--mascot-heart-cheek)"/>'
      + round('M-26 5 -28 52M26 5 28 52', 'wood-dark', 3)
      + at('translate(-35 24) scale(0.7)', move('hop', '4.82', FACES.cat))
      + at('translate(-3 24) scale(0.7)', move('hop', '0.55', FACES.cap))
      + '<path d="M-34 50h68l-7 28q-1 5-7 5h-40q-6 0-7-5Z" fill="var(--wood-dark)"/>'
      + '<path fill="none" stroke="var(--mascot-sun-ink)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" opacity=".45" d="M-29 60h58M-25 71h50"/>')))
    + at('translate(14 24) scale(0.7)', move('mv', '1.28', starFace))
    + at('translate(106 34) scale(0.7)', move('mv', '2.01', starFace))],
  mindMatch: [120, 90, 84, 63,
    at('translate(4 32) scale(1.02)', move('mv', '0.95', FACES.bear))
    + disc(64, 44, 4, 'd-t2') + '<ellipse cx="88" cy="24" rx="29" ry="21" fill="var(--d-t2)"/>'
    + at('translate(88 25) scale(1.3)', beatHeart('1.68'))],
  decide: [120, 90, 84, 63,
    move('rock', '4.60', WHEEL + '<circle cx="60" cy="50" r="36" fill="none" stroke="var(--wood-dark)" stroke-width="4"/>'
      + disc(60, 50, '5.76', 'wood-dark'))
    + '<path d="M50 4h20L60 20Z" fill="var(--primary)"/>'],

  /* Small marks of the header and the list; `people` and `phone` take the text colour. */
  people: [20, 20, 15, 15, '<circle cx="10" cy="6" r="4.200" fill="currentColor"/><path d="M2 19q0-8 8-8t8 8Z" fill="currentColor"/>'],
  phone: [20, 20, 13, 13, '<rect x="5" y="1" width="10" height="18" rx="2.500" fill="currentColor"/><rect x="7" y="4" width="6" height="10" fill="var(--surface)"/>'],

  /* One phone or each (frame 3). */
  onePhone: [140, 90, 140, 90, handset('translate(70 45) rotate(0)', 'mascot-sun-body')
    + '<path d="M34 30q-16 15 0 32m-9-2 10 3 2-10M106 62q16-15 0-32m9 2-10-3-2 10" fill="none" stroke="var(--primary)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'],
  eachPhone: [140, 90, 140, 90, handset('translate(30 48) rotate(-8)', 'mascot-heart-body')
    + handset('translate(70 42) rotate(0)', 'mascot-cloud-body')
    + handset('translate(110 48) rotate(8)', 'mascot-sun-body')],

  /* Moods (frame 5). */
  moodFun: [48, 48, 46, 46, disc(24, 25, 18, 'wood')
    + round('M13 22q3-4 6 0M29 22q3-4 6 0', 'mascot-sun-ink', '2.5')
    + '<path d="M14 28h20q-2 10-10 10T14 28Z" fill="var(--mascot-sun-ink)"/>'],
  moodParty: [48, 48, 46, 46, '<path d="M7 21h23l-3 22H10Z" fill="var(--illus-rose-label)"/>'
    + '<path d="M11 21 9 7h4l2 14ZM18 21V5h4v16ZM25 21l2-13h4l-3 13Z" fill="var(--wood)"/>'
    + round('M45 11 31 14', 'mascot-moon-body', 6)],
  moodLove: [48, 48, 46, 46, at('translate(24 25) scale(1.8)', beatHeart('0.33'))],
  moodHot: [48, 48, 30, 30, '<path d="M24 4q14 13 14 25 0 14-14 14T10 29q0-7 5-12 2 5 5 5 5-7 4-18Z" fill="var(--mascot-sun-cheek)"/>'
    + '<path d="M24 24q7 7 7 12 0 6-7 6t-7-6q0-5 7-12Z" fill="var(--wood)"/>'],

  /* Pass the phone (frame 6) and the four choices of a question (frame 7). */
  handover: [260, 200, 260, 200, disc(130, 100, 92, 'tint')
    + at('translate(83 28) scale(1.75)', move('mv', '1.39', FACES.block))
    + at('translate(130 150) rotate(-8)', '<g class="wig"><rect x="-27" y="-40" width="54" height="84" rx="10" fill="var(--mascot-moon-ink)"/>'
      + '<rect x="-21" y="-31" width="42" height="64" rx="4" fill="var(--b-t)"/><circle cy="0" r="10" fill="var(--mascot-moon-body)"/></g>')
    + '<ellipse cx="96" cy="158" rx="12" ry="10" fill="var(--wood)"/><ellipse cx="165" cy="152" rx="12" ry="10" fill="var(--wood)"/>'],
  askTogether: [48, 48, 52, 52, at('translate(-1 8) scale(.56)', FACES.cloud) + at('translate(19 8) scale(.56)', FACES.bear)],
  askFood: [48, 48, 52, 52, '<path d="M5 26h38q-2 16-19 16T5 26Z" fill="var(--mascot-block-body)"/>'
    + '<ellipse cx="24" cy="26" rx="19" ry="7" fill="var(--illus-rose-label)"/>'
    + round('M14 25l8-2M26 27l9-2M20 29h5', 'surface', 6)],
  askTalk: [48, 48, 52, 52, '<path d="M5 9h27v18H17l-6 6v-6H5Z" fill="var(--mascot-heart-body)"/>'
    + '<path d="M43 19H29v0 13H19v3h12l7 6v-6h5Z" fill="var(--primary)"/>'],
  askDoor: [48, 48, 52, 52, '<path d="M12 43V7h22v36" fill="var(--wood)"/>'
    + round('M8 43h32', 'wood-dark', 3) + disc(29, 25, '2.500', 'mascot-sun-ink')],

  /* Waiting and the full table (frames 8-10). */
  hourglass: [240, 170, 240, 170, disc(120, 85, 78, 'b-t') + '<g class="turn">'
    + '<path d="M84 28h72v10q0 22-27 44 27 22 27 44v12H84v-12q0-22 27-44-27-22-27-44Z" fill="var(--surface)" stroke="var(--illus-number-frame)" stroke-width="4"/>'
    + '<path d="M96 52h48q-6 14-24 27-18-13-24-27ZM92 134q0-14 28-24 28 10 28 24Z" fill="var(--mascot-sun-body)"/>'
    + '<path d="M120 80v30" stroke="var(--mascot-sun-body)" stroke-width="3"/>'
    + '<path d="M78 26h84M78 140h84" stroke="var(--illus-number-mark)" stroke-width="10" stroke-linecap="round"/></g>'],
  spotlight: [280, 200, 280, 200, '<path class="flick" d="M112 0h56l70 176H42Z" fill="var(--wood)" opacity=".28"/>'
    + '<ellipse cx="140" cy="178" rx="98" ry="16" fill="var(--wood)" opacity=".5"/>'
    + at('translate(83 66) scale(2.1)', move('hop', '3.58', FACES.sun))],
  fullTable: [300, 150, 300, 150, '<path d="M20 120q0-86 130-86t130 86Z" fill="var(--tint)"/>' + FULL_TABLE],

  /* Endings (frames 12-19). The names tell who is in the picture, not what it means. */
  endGroup: [300, 170, 300, 170, '<ellipse cx="150" cy="152" rx="130" ry="13" fill="var(--tint)"/>'
    + at('translate(8 58) scale(1.3)', move('mv', '3.07', FACES.cloud))
    + at('translate(214 58) scale(1.3)', move('mv', '3.80', FACES.block))
    + at('translate(118 -6) scale(1)', move('mv', '4.53', FACES.sun))
    + at('translate(99 54) scale(1.9)', move('mv', '0.26', FACES.heart))],
  endSparkHeartCloud: [280, 150, 280, 150, pair('heart', '0.99', 'cloud', '1.72') + spark],
  endHeartSun: [280, 150, 280, 150, pair('heart', '2.45', 'sun', '3.18') + at('translate(140 42) scale(2.1)', beatHeart('3.91'))],
  endGood: [260, 180, 260, 180, disc(130, 90, 84, 'a-t') + move('spin', '4.64', HALO_RAYS)
    + at('translate(86 46) scale(1.65)', move('mv', '0.37', FACES.heart))],
  endSnack: [260, 180, 260, 180, disc(130, 90, 84, 'b-t')
    + at('translate(76 28) scale(2)', move('mv', '2.56', FACES.heart))
    + '<path d="M150 128q-4-12 4-12t6 12l1 20q-2 12-14 10-14-3-12-14l5-8Z" fill="var(--wood)"/>'],
  endSparkHeartBlock: [280, 150, 280, 150, pair('heart', '3.29', 'block', '4.02') + spark],
  cake: [48, 48, 120, 120, '<path d="M7 27q0-6 6-6h22q6 0 6 6v14H7Z" fill="var(--illus-rose-light)"/>'
    + '<path d="M7 27q4 6 8.500 0 4 6 8.500 0 4 6 8.500 0 4 6 8.500 0-1-6-6-6H13q-6 0-6 6Z" fill="var(--illus-rose-label)"/>'
    + '<path d="M24 20v-7" stroke="var(--primary)" stroke-width="4"/>'
    + '<path d="M24 11q-5-4 0-9 5 5 0 9Z" fill="var(--mascot-sun-body)"/>'],
};

/* The waiting room's order (mock 167/168), so a person keeps one face from the room to the games (Kenny 12/26, answer 7).
 * The cat is last: its colours exist only inside the games. */
export const FACE_NAMES = Object.freeze(['heart', 'sun', 'cloud', 'block', 'bear', 'rose', 'cap', 'cat']);
let roomPlaces = null;
/** Tells the games which place in the room each seat has; null: seat and place are the same. */
export function setRoomPlaces(places) { roomPlaces = places; }
/** The face of the person in this seat. */
export const seatFace = seat => FACE_NAMES[(roomPlaces?.[seat] ?? seat) % FACE_NAMES.length];
export const PROP_NAMES = Object.freeze(Object.keys(PROPS));

/** One face as svg markup. `delay` staggers its idle motion. */
export function face(name, { width = 60, height = width, delay = '0' } = {}) {
  if (!Object.hasOwn(FACES, name)) throw new Error(`play art: unknown face "${name}"`);
  return svg(54, 54, width, height, move('mv', delay, FACES[name]));
}

/** One prop as svg markup, at the mockup's size unless told otherwise. */
export function prop(name, size = {}) {
  if (!Object.hasOwn(PROPS, name)) throw new Error(`play art: unknown prop "${name}"`);
  const [w0, h0, width, height, body] = PROPS[name];
  return svg(w0, h0, size.width ?? width, size.height ?? height, body);
}

const solo = (transform, delay, name) => at(transform, move('mv', delay, FACES[name]));
/* The pictures of frames 12-18 with the players' own faces. kind: [viewBox width, height, body(names)].
 * group: me first, then up to three others. spark and heart: two names. good and snack: me. */
const ENDS = {
  group: [300, 170, ([me, ...others]) => '<ellipse cx="150" cy="152" rx="130" ry="13" fill="var(--tint)"/>'
    + others.slice(0, 3).map((name, i) => solo(['translate(8 58) scale(1.3)', 'translate(214 58) scale(1.3)', 'translate(118 -6) scale(1)'][i], ['3.07', '3.80', '4.53'][i], name)).join('')
    + solo('translate(99 54) scale(1.9)', '0.26', me)],
  spark: [280, 150, ([a, b]) => pair(a, '0.99', b, '1.72') + spark],
  heart: [280, 150, ([a, b]) => pair(a, '2.45', b, '3.18') + at('translate(140 42) scale(2.1)', beatHeart('3.91'))],
  good: [260, 180, ([me]) => disc(130, 90, 84, 'a-t') + move('spin', '4.64', HALO_RAYS) + solo('translate(86 46) scale(1.65)', '0.37', me)],
  snack: [260, 180, ([me]) => disc(130, 90, 84, 'b-t') + solo('translate(76 28) scale(2)', '2.56', me)
    + '<path d="M150 128q-4-12 4-12t6 12l1 20q-2 12-14 10-14-3-12-14l5-8Z" fill="var(--wood)"/>'],
};

/** An ending picture with the faces of the people in it. */
export function endArt(kind, names) {
  for (const name of names) if (!Object.hasOwn(FACES, name)) throw new Error(`play art: unknown face "${name}"`);
  const [w, h, body] = ENDS[kind];
  return svg(w, h, w, h, body(names));
}

/* Sun of the day box on the gathered pages. */
const DAY_SUN = [
  'M27.0 9.0L27.0 3.0', 'M39.7 14.3L44.0 10.0', 'M45.0 27.0L51.0 27.0', 'M39.7 39.7L44.0 44.0',
  'M27.0 45.0L27.0 51.0', 'M14.3 39.7L10.0 44.0', 'M9.0 27.0L3.0 27.0', 'M14.3 14.3L10.0 10.0',
].map((d) => `<path d="${d}" stroke="var(--mascot-sun-ray)" stroke-width="4" stroke-linecap="round"/>`).join('');

export function daySun() {
  return svg(54, 54, 32, 32, move('spin', '1.83', DAY_SUN) + disc(27, 27, 13, 'mascot-sun-body'));
}
