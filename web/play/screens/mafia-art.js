/* Art of the mafia game: four roles, two night scenes, the deal (frames 30-44).
 * Extracted from the approved mockup (2026-12-22_mock-group.html), not redrawn. No ids, no words. */
import { face } from '../art/base.js';

export const svg = (w0, h0, width, height, body) =>
  `<svg viewBox="0 0 ${w0} ${h0}" width="${width}" height="${height}" aria-hidden="true">${body}</svg>`;

export const ROLES = {
  mafia: '<path d="M14 132Q16 92 60 92t46 40Z" fill="var(--mascot-block-ink)"/><path d="M47 93l13 22 13-22Z" fill="var(--surface)"/>'
    + '<path d="M57 98h6l3 20-6 7-6-7Z" fill="var(--d-i)"/><path d="M47 92 40 104l14 14ZM73 92l7 12-14 14Z" fill="var(--mascot-moon-ink)"/>'
    + '<circle cx="60" cy="63" r="31" fill="var(--mascot-moon-body)"/>'
    + '<path d="M30 60Q46 51 60 58q14-7 30 2-1 16-15 16-10 0-15-8-5 8-15 8-14 0-15-16Z" fill="var(--mascot-moon-ink)"/>'
    + '<ellipse cx="46" cy="65" rx="6" ry="5" fill="var(--surface)"/><ellipse cx="74" cy="65" rx="6" ry="5" fill="var(--surface)"/><g class="look">'
    + '<circle cx="48.500" cy="65.500" r="2.800" fill="var(--mascot-block-ink)"/><circle cx="76.500" cy="65.500" r="2.800" fill="var(--mascot-block-ink)"/></g>'
    + '<path d="M52 82q9 6 18-3" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="3" stroke-linecap="round"/>'
    + '<path d="M33 46q-1-32 15-31 7 1 12 6 5-5 12-6 16-1 15 31Z" fill="var(--mascot-block-ink)"/><path d="M33 37h54v9H33Z" fill="var(--d-i)"/>'
    + '<rect x="16" y="42" width="88" height="10" rx="5" fill="var(--mascot-block-ink)"/>',
  detective: '<path d="M14 132Q16 92 60 92t46 40Z" fill="var(--wood-dark)"/><path d="M36 98q24 14 48 0l-4 22q-20 9-40 0Z" fill="var(--mascot-sun-ink)" opacity=".35"/>'
    + '<circle cx="60" cy="122" r="3" fill="var(--mascot-sun-ink)"/><circle cx="60" cy="63" r="31" fill="var(--mascot-sun-body)"/>'
    + '<circle cx="46" cy="66" r="3.300" fill="var(--mascot-sun-ink)"/><ellipse cx="39" cy="75" rx="5" ry="3" fill="var(--mascot-sun-cheek)"/>'
    + '<path d="M49 81q6 5 12 1" fill="none" stroke="var(--mascot-sun-ink)" stroke-width="3" stroke-linecap="round"/>'
    + '<path d="M31 50q2-32 29-32t29 32Z" fill="var(--illus-curry-body)"/>'
    + '<path d="M60 18v30M43 23q-4 12-3 25M77 23q4 12 3 25" stroke="var(--mascot-sun-ink)" stroke-width="2" opacity=".45" fill="none"/>'
    + '<path d="M24 53q8-12 36-12t36 12q-14 5-36 5t-36-5Z" fill="var(--mascot-sun-ink)"/><circle cx="60" cy="17" r="5" fill="var(--mascot-sun-ink)"/>'
    + '<path d="M91 84l14 19" stroke="var(--mascot-sun-ink)" stroke-width="8" stroke-linecap="round"/>'
    + '<circle cx="80" cy="69" r="17" fill="var(--surface)" stroke="var(--mascot-sun-ink)" stroke-width="5"/><g class="look">'
    + '<circle cx="79" cy="69" r="7" fill="var(--mascot-sun-ink)"/><circle cx="82" cy="66" r="2.200" fill="var(--surface)"/></g>',
  doctor: '<path d="M14 132Q16 92 60 92t46 40Z" fill="var(--surface)" stroke="var(--mascot-block-body)" stroke-width="2"/>'
    + '<path d="M48 93l12 16 12-16Z" fill="var(--mascot-cloud-cheek)"/>'
    + '<path d="M40 95q-2 23 16 25M80 95q2 12-3 17" fill="none" stroke="var(--mascot-cloud-ink)" stroke-width="3" stroke-linecap="round"/>'
    + '<circle cx="60" cy="121" r="5" fill="var(--mascot-star)"/><path d="M84 126c-9-6-8-13-4-13 2 0 4 1 4 3 0-2 2-3 4-3 4 0 5 7-4 13Z" fill="var(--mascot-heart-body)"/>'
    + '<circle cx="60" cy="63" r="31" fill="var(--mascot-cloud-body)"/><g class="eye"><circle cx="49" cy="66" r="3.3" fill="var(--mascot-cloud-ink)"/>'
    + '<circle cx="71" cy="66" r="3.3" fill="var(--mascot-cloud-ink)"/></g><ellipse cx="41" cy="75" rx="5" ry="3" fill="var(--mascot-cloud-cheek)"/>'
    + '<ellipse cx="79" cy="75" rx="5" ry="3" fill="var(--mascot-cloud-cheek)"/>'
    + '<path d="M53 76q7 7 14 0" fill="none" stroke="var(--mascot-cloud-ink)" stroke-width="3" stroke-linecap="round"/>'
    + '<path d="M33 50q2-29 27-29t27 29q-27-9-54 0Z" fill="var(--surface)" stroke="var(--mascot-block-body)" stroke-width="2"/>'
    + '<path d="M60 43c-11-7-10-15-5-15 3 0 5 2 5 4 0-2 2-4 5-4 5 0 6 8-5 15Z" fill="var(--mascot-heart-body)"/>',
  citizen: '<path d="M14 132Q16 92 60 92t46 40Z" fill="var(--b-c)"/><path d="M44 95q16 13 32 0" fill="none" stroke="var(--surface)" stroke-width="7" stroke-linecap="round"/>'
    + '<circle cx="60" cy="112" r="3" fill="var(--surface)"/><circle cx="60" cy="124" r="3" fill="var(--surface)"/>'
    + '<circle cx="60" cy="63" r="31" fill="var(--mascot-heart-body)"/><g class="eye"><circle cx="49" cy="66" r="3.3" fill="var(--mascot-heart-ink)"/>'
    + '<circle cx="71" cy="66" r="3.3" fill="var(--mascot-heart-ink)"/></g><ellipse cx="41" cy="75" rx="5" ry="3" fill="var(--mascot-heart-cheek)"/>'
    + '<ellipse cx="79" cy="75" rx="5" ry="3" fill="var(--mascot-heart-cheek)"/><ellipse cx="60" cy="79" rx="4" ry="5" fill="var(--mascot-heart-ink)"/>'
    + '<path d="M31 48q4-33 36-32 32 3 35 36-8-9-15-8Z" fill="var(--illus-number-mark)"/>'
    + '<circle cx="102" cy="56" r="8" fill="var(--surface)" stroke="var(--illus-number-frame)" stroke-width="2"/>'
    + '<rect x="26" y="42" width="68" height="13" rx="6.500" fill="var(--surface)" stroke="var(--illus-number-frame)" stroke-width="2"/>'
    + '<path d="M13 100v-5q7-6 14 0v5" fill="none" stroke="var(--wood-dark)" stroke-width="2.500"/>'
    + '<rect x="9" y="100" width="22" height="26" rx="6" fill="var(--wood)" stroke="var(--wood-dark)" stroke-width="2.500"/>'
    + '<path d="M20 106q6 7 0 13-6-6 0-13Z" fill="var(--surface)"/>',
};

/** One role, drawn in a 120x132 box. */
export function roleArt(role, width, height) {
  return svg(120, 132, width, height, `<g class="mv" style="--d:-1.25s">${ROLES[role]}</g>`);
}

const STARS = '<circle class="tw" style="--d:-0.00s" cx="30" cy="40" r="2" fill="var(--wood)"/><circle class="tw" style="--d:-0.73s" cx="70" cy="90" r="2" fill="var(--wood)"/>'
    + '<circle class="tw" style="--d:-1.46s" cx="118" cy="28" r="2" fill="var(--wood)"/><circle class="tw" style="--d:-2.19s" cx="150" cy="70" r="2" fill="var(--wood)"/>'
    + '<circle class="tw" style="--d:-2.92s" cx="330" cy="120" r="1.5" fill="var(--wood)"/><circle class="tw" style="--d:-3.65s" cx="210" cy="24" r="1.5" fill="var(--wood)"/>'
    + '<circle class="tw" style="--d:-4.38s" cx="24" cy="130" r="1.5" fill="var(--wood)"/><circle class="tw" style="--d:-0.11s" cx="340" cy="40" r="2" fill="var(--wood)"/>';

/** Frame 32: the mafia over the roofs. */
export function nightScene() {
  return svg(360, 340, 360, 340, STARS
    + '<circle cx="180" cy="132" r="110" fill="var(--wood)" opacity=".14"/><circle cx="180" cy="132" r="96" fill="var(--wood)"/>'
    + '<circle cx="151.2" cy="112.8" r="17.28" fill="var(--wood-dark)" opacity=".5"/><circle cx="208.8" cy="160.8" r="11.52" fill="var(--wood-dark)" opacity=".5"/>'
    + '<g transform="translate(90 62) scale(1.5)"><g class="peekup" style="--d:-4.90s">'
    + ROLES.mafia
    + '</g></g><path d="M-22 214L34 170L90 214Z" fill="var(--mascot-moon-ink)" stroke="var(--mascot-moon-ink)" stroke-width="6" stroke-linejoin="round"/>'
    + '<rect x="-14" y="214" width="96" height="120" fill="var(--illus-number-label)"/><rect x="1.36" y="230" width="24.96" height="28.8" rx="4" fill="var(--mascot-moon-ink)"/>'
    + '<rect x="41.68" y="230" width="24.96" height="28.8" rx="4" class="tw" style="--d:-0.63s" fill="var(--wood)"/>'
    + '<path d="M88 232L171 193.5L254 232Z" fill="var(--mascot-moon-ink)" stroke="var(--mascot-moon-ink)" stroke-width="6" stroke-linejoin="round"/>'
    + '<rect x="96" y="232" width="150" height="110" fill="var(--illus-number-mark)"/><rect x="120" y="246" width="39" height="45" rx="4" fill="var(--mascot-moon-ink)"/>'
    + '<rect x="183" y="246" width="39" height="45" rx="4" fill="var(--mascot-moon-ink)"/>'
    + '<path d="M256 208L319 161.8L382 208Z" fill="var(--mascot-moon-ink)" stroke="var(--mascot-moon-ink)" stroke-width="6" stroke-linejoin="round"/>'
    + '<rect x="264" y="208" width="110" height="124" fill="var(--illus-number-label)"/>'
    + '<rect x="281.6" y="224.8" width="28.6" height="33" rx="4" class="tw" style="--d:-1.36s" fill="var(--wood)"/>'
    + '<rect x="327.8" y="224.8" width="28.6" height="33" rx="4" fill="var(--mascot-moon-ink)"/><path d="M160 340v-52q11-14 22 0v52Z" fill="var(--mascot-moon-ink)"/>'
    + '<path d="M0 290q90-26 180-8t180-6v70H0Z" fill="var(--mascot-block-ink)"/>');
}

/* Hiding places of frame 33: [placement, delay in seconds]. */
const SPOTS = [['translate(16 176) scale(1.35)', '2.09'], ['translate(92 190) scale(1.25)', '2.82'], ['translate(170 198) scale(1.2)', '3.55'], ['translate(286 200) scale(1.25)', '4.28']];

/** Frame 33: four faces go behind the bush, the crate and the barrel, one after another. */
export function hidingScene(faces) {
  const [a, b, c, d] = SPOTS.map(([place, delay], i) => `<g transform="${place}"><g class="duck" style="--d:-${delay}s">`
    + `${face(faces[i], { width: 54 }).replace(/<g class="mv"[^>]*>/, '<g>')}</g></g>`);
  return svg(360, 340, 360, 340, STARS
    + '<circle cx="60" cy="70" r="38" fill="var(--wood)" opacity=".14"/><circle cx="60" cy="70" r="24" fill="var(--wood)"/>'
    + '<circle cx="52.8" cy="65.2" r="4.32" fill="var(--wood-dark)" opacity=".5"/><circle cx="67.2" cy="77.2" r="2.88" fill="var(--wood-dark)" opacity=".5"/>'
    + '<path d="M150 340 300 96l70 50v194Z" fill="var(--wood)" opacity=".13"/>'
    + '<path d="M208 130L301 36.5L394 130Z" fill="var(--mascot-moon-ink)" stroke="var(--mascot-moon-ink)" stroke-width="6" stroke-linejoin="round"/>'
    + '<rect x="216" y="130" width="170" height="210" fill="var(--illus-number-label)"/><rect x="243.2" y="164" width="44.2" height="51" rx="4" fill="var(--mascot-moon-ink)"/>'
    + '<rect x="314.6" y="164" width="44.2" height="51" rx="4" fill="var(--mascot-moon-ink)"/>'
    + a + b
    + '<g fill="var(--mascot-cloud-ink)"><circle cx="16" cy="276" r="34"/><circle cx="62" cy="268" r="30"/><circle cx="110" cy="278" r="32"/><circle cx="148" cy="292" r="24"/>'
    + '</g>'
    + c + d
    + '<rect x="164" y="258" width="88" height="66" rx="8" fill="var(--wood-dark)"/><path d="M164 280h88M164 302h88" stroke="var(--mascot-sun-ink)" stroke-width="3"/>'
    + '<path d="M280 262q44-14 88 0v60h-88Z" fill="var(--mascot-sun-ink)"/><path d="M280 282q44-10 88 0M280 304q44-10 88 0" stroke="var(--wood)" stroke-width="3" fill="none"/>'
    + '<path d="M0 290q90-26 180-8t180-6v70H0Z" fill="var(--mascot-block-ink)"/>');
}

const CARD = '<rect x="-27" y="-38" width="54" height="76" rx="9" fill="var(--illus-number-label)" stroke="var(--illus-number-frame)" stroke-width="3"/>'
    + '<path d="M-6 -7q0-8 7-8t7 7q0 5-7 8v5" fill="none" stroke="var(--illus-number-frame)" stroke-width="4" stroke-linecap="round"/>'
    + '<circle cx="1" cy="13" r="2.600" fill="var(--illus-number-frame)"/>';
const DEALER = '<g transform="translate(112 148) scale(1.8)"><rect x="46" y="0" width="8" height="8" rx="1.500" transform="rotate(45 50 4)" fill="var(--wood)"/>'
    + '<circle cx="26" cy="28" r="21" fill="var(--mascot-moon-body)"/>'
    + '<path d="M16 25q4 5 8 0M30 25q4 5 8 0M22 33q4 5 8 0" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/>'
    + '<ellipse cx="15.5" cy="33" rx="3.4" ry="2.1" fill="var(--mascot-moon-cheek)"/><ellipse cx="38.5" cy="33" rx="3.4" ry="2.1" fill="var(--mascot-moon-cheek)"/></g>';
/* The fan of frame 34, from its middle outwards: [part of the half fan, x, y, degrees]. */
const FAN = [[0, 0, 86, 0], [0.2, 24.96, 88, 5], [0.6, 71.76, 98, 16], [1, 117, 116, 26]];

function fanPlace(t) {
  const part = Math.abs(t), i = Math.max(1, FAN.findIndex(([end]) => part <= end + 1e-9));
  const [from, to] = [FAN[i - 1], FAN[i]], k = (part - from[0]) / (to[0] - from[0]);
  const [x, y, turn] = [1, 2, 3].map(n => from[n] + (to[n] - from[n]) * k), side = Math.sign(t);
  return `translate(${+(160 + side * x).toFixed(2)} ${+y.toFixed(2)}) rotate(${+(side * turn).toFixed(2)})`;
}

/** Frame 34: one card for each player, dealt one by one. */
export function dealArt(count) {
  const cards = Array.from({ length: count }, (_, i) => `<g transform="${fanPlace((2 * i) / (count - 1) - 1)}">`
    + `<g class="deal" style="--d:${+(i * 0.16).toFixed(2)}s">${CARD}</g></g>`).join('');
  return svg(320, 250, 320, 250, cards + DEALER);
}

/* The three marks of the rules sheet (frame 31). */
export const RULE_ART = {
  roles: svg(48, 48, 34, 34, '<g transform="translate(24 24) scale(1.35)"><path d="M-7 -5q0-8 7-8t7 7q0 5-7 8v4" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="4" stroke-linecap="round"/>'
    + '<circle cy="13" r="2.600" fill="var(--mascot-moon-ink)"/></g>'),
  night: svg(48, 48, 34, 34, '<path d="M30 5a19 19 0 1 0 13 28A17 17 0 0 1 30 5Z" fill="var(--wood-dark)"/>'),
  day: svg(48, 48, 34, 34, '<path d="M5 9h27v18H17l-6 6v-6H5Z" fill="var(--mascot-heart-body)"/><path d="M43 19H29v0 13H19v3h12l7 6v-6h5Z" fill="var(--primary)"/>'),
};
