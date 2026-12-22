/* Art of the mafia game: mornings, votes and the ending (frames 45-47, 49, 52, 55-58). Frame 48 is the shared drum.
 * Extracted from the approved mockup (2026-12-22_mock-group.html), not redrawn. No ids, no words. */
import { face } from '../art/base.js';
import { ROLES, svg } from './mafia-art.js';

const DAWN = '<circle cx="180" cy="160" r="62" fill="var(--mascot-sun-body)" opacity=".35"/><circle cx="180" cy="160" r="44" fill="var(--mascot-sun-body)"/>'
    + '<path d="M-18 150L40 106L98 150Z" fill="var(--mascot-sun-ray)" stroke="var(--mascot-sun-ray)" stroke-width="6" stroke-linejoin="round"/>'
    + '<rect x="-10" y="150" width="100" height="120" fill="var(--a-c)"/><rect x="6" y="166" width="26" height="30" rx="4" class="tw" style="--d:-0.56s" fill="var(--surface)"/>'
    + '<rect x="48" y="166" width="26" height="30" rx="4" class="tw" style="--d:-1.29s" fill="var(--surface)"/>'
    + '<path d="M264 146L322 99.8L380 146Z" fill="var(--mascot-cloud-cheek)" stroke="var(--mascot-cloud-cheek)" stroke-width="6" stroke-linejoin="round"/>'
    + '<rect x="272" y="146" width="100" height="124" fill="var(--c-c)"/>'
    + '<rect x="288" y="162.8" width="26" height="30" rx="4" class="tw" style="--d:-2.02s" fill="var(--surface)"/>'
    + '<rect x="330" y="162.8" width="26" height="30" rx="4" class="tw" style="--d:-2.75s" fill="var(--surface)"/>'
    + '<path d="M0 214q90-22 180-8t180-4v60H0Z" fill="var(--mascot-cloud-plant-body)"/>';
const SPOTS = ['translate(14 166) scale(1.2)', 'translate(96 158) scale(1.2)', 'translate(184 158) scale(1.2)', 'translate(266 166) scale(1.2)'];

/** Frame 45: up to four of the players in front of the houses. */
export function safeScene(faces) {
  return svg(360, 250, 360, 250, DAWN + faces.slice(0, SPOTS.length)
    .map((name, i) => `<g transform="${SPOTS[i]}"><g class="hop" style="--d:-${(i * 0.41).toFixed(2)}s">${face(name, { width: 54, delay: (i * 0.73).toFixed(2) })}</g></g>`).join(''));
}

/** Frame 52: somebody is gone, two slippers stay. */
export function goneScene() {
  return svg(360, 250, 360, 250, DAWN
    + '<g class="beat" style="--d:0s" opacity=".95"><circle cx="180" cy="166" r="42" fill="var(--surface)" stroke="var(--mascot-block-ray)" stroke-width="3" stroke-dasharray="7 7"/>'
    + '<path d="M170 156q0-12 11-12t11 11q0 7-11 12v6" fill="none" stroke="var(--mascot-block-ray)" stroke-width="6" stroke-linecap="round"/>'
    + '<circle cx="181" cy="185" r="4" fill="var(--mascot-block-ray)"/></g><g transform="translate(232 196) rotate(14)"><g class="rock">'
    + '<ellipse cx="0" cy="12" rx="9" ry="14" fill="var(--mascot-heart-body)"/><ellipse cx="22" cy="10" rx="9" ry="14" fill="var(--mascot-heart-body)"/>'
    + '<ellipse cx="0" cy="17" rx="5" ry="7" fill="var(--surface)"/><ellipse cx="22" cy="15" rx="5" ry="7" fill="var(--surface)"/></g></g>');
}

/** Frame 55: the doctor kept everyone in. */
export function savedScene() {
  return svg(360, 250, 360, 250, DAWN
    + '<g transform="translate(116 92) scale(1.08)"><g class="mv" style="--d:-4.25s">'
    + ROLES.doctor
    + '</g></g><g class="beat" style="--d:-0.5s"><path d="M60 222q-24-10-24-34v-16l24-8 24 8v16q0 24-24 34Z" fill="var(--primary)"/>'
    + '<path d="m50 192 8 8 14-16" fill="none" stroke="var(--surface)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>');
}

const LIGHT = '<path class="flick" d="M112 0h56l70 176H42Z" fill="var(--wood)" opacity=".28"/><ellipse cx="140" cy="178" rx="98" ry="16" fill="var(--wood)" opacity=".5"/>';

/** Frame 49: a found mafia in the light. Anyone else stands there with their own face: the role stays secret. */
export function outArt(name, mafia) {
  return svg(280, 200, 280, 200, LIGHT + (mafia
    ? '<g transform="translate(72 46) scale(1.12)"><g class="hop" style="--d:-0.16s">'
      + ROLES.mafia + '</g></g>'
    : `<g transform="translate(86 74)"><g class="hop" style="--d:-0.16s">${face(name, { width: 108 })}</g></g>`));
}

const CONFETTI = '<g class="cf" style="--d:-4.98s"><rect x="0" y="0" width="7" height="5" rx="1.500" transform="rotate(0 0 0)" fill="var(--primary)"/></g><g class="cf" style="--d:-0.71s">'
    + '<rect x="47" y="29" width="10" height="5" rx="1.500" transform="rotate(37 47 29)" fill="var(--wood)"/></g><g class="cf" style="--d:-1.44s">'
    + '<rect x="94" y="58" width="7" height="5" rx="1.500" transform="rotate(74 94 58)" fill="var(--d-i)"/></g><g class="cf" style="--d:-2.17s">'
    + '<rect x="141" y="27" width="10" height="5" rx="1.500" transform="rotate(111 141 27)" fill="var(--mascot-cloud-body)"/></g><g class="cf" style="--d:-2.90s">'
    + '<rect x="188" y="56" width="7" height="5" rx="1.500" transform="rotate(148 188 56)" fill="var(--mascot-sun-body)"/></g><g class="cf" style="--d:-3.63s">'
    + '<rect x="235" y="25" width="10" height="5" rx="1.500" transform="rotate(5 235 25)" fill="var(--primary)"/></g><g class="cf" style="--d:-4.36s">'
    + '<rect x="282" y="54" width="7" height="5" rx="1.500" transform="rotate(42 282 54)" fill="var(--wood)"/></g><g class="cf" style="--d:-0.09s">'
    + '<rect x="29" y="23" width="10" height="5" rx="1.500" transform="rotate(79 29 23)" fill="var(--d-i)"/></g><g class="cf" style="--d:-0.82s">'
    + '<rect x="76" y="52" width="7" height="5" rx="1.500" transform="rotate(116 76 52)" fill="var(--mascot-cloud-body)"/></g><g class="cf" style="--d:-1.55s">'
    + '<rect x="123" y="21" width="10" height="5" rx="1.500" transform="rotate(153 123 21)" fill="var(--mascot-sun-body)"/></g><g class="cf" style="--d:-2.28s">'
    + '<rect x="170" y="50" width="7" height="5" rx="1.500" transform="rotate(10 170 50)" fill="var(--primary)"/></g><g class="cf" style="--d:-3.01s">'
    + '<rect x="217" y="19" width="10" height="5" rx="1.500" transform="rotate(47 217 19)" fill="var(--wood)"/></g><g class="cf" style="--d:-3.74s">'
    + '<rect x="264" y="48" width="7" height="5" rx="1.500" transform="rotate(84 264 48)" fill="var(--d-i)"/></g><g class="cf" style="--d:-4.47s">'
    + '<rect x="11" y="17" width="10" height="5" rx="1.500" transform="rotate(121 11 17)" fill="var(--mascot-cloud-body)"/></g><g class="cf" style="--d:-0.20s">'
    + '<rect x="58" y="46" width="7" height="5" rx="1.500" transform="rotate(158 58 46)" fill="var(--mascot-sun-body)"/></g><g class="cf" style="--d:-0.93s">'
    + '<rect x="105" y="15" width="10" height="5" rx="1.500" transform="rotate(15 105 15)" fill="var(--primary)"/></g><g class="cf" style="--d:-1.66s">'
    + '<rect x="152" y="44" width="7" height="5" rx="1.500" transform="rotate(52 152 44)" fill="var(--wood)"/></g><g class="cf" style="--d:-2.39s">'
    + '<rect x="199" y="13" width="10" height="5" rx="1.500" transform="rotate(89 199 13)" fill="var(--d-i)"/></g><g class="cf" style="--d:-3.12s">'
    + '<rect x="246" y="42" width="7" height="5" rx="1.500" transform="rotate(126 246 42)" fill="var(--mascot-cloud-body)"/></g><g class="cf" style="--d:-3.85s">'
    + '<rect x="293" y="11" width="10" height="5" rx="1.500" transform="rotate(163 293 11)" fill="var(--mascot-sun-body)"/></g>';
/* Places of frame 56, the middle one in front: [placement, delay]. */
const PLACES = [
  ['translate(18 62) scale(0.92)', '-4.58s'],
  ['translate(172 62) scale(0.92)', '-0.31s'],
  ['translate(86 44) scale(1.08)', '-1.04s'],
];

/** Frame 56: the winners. Three roles as [left, right, middle]; null leaves a place empty. */
export function winArt(roles) {
  return svg(300, 190, 300, 190, CONFETTI + PLACES.map(([place, delay], i) => (roles[i]
    ? `<g transform="${place}"><g class="hop" style="--d:${delay}">${ROLES[roles[i]]}</g></g>` : '')).join(''));
}

/** Frame 57: two players and the spark between them. */
export function pairArt(a, b) {
  return svg(280, 150, 280, 150, `<g transform="translate(22 38) scale(1.75) rotate(-5 27 27)">${face(a, { width: 54 })}</g>`
    + `<g transform="translate(164 38) scale(1.75) rotate(5 27 27)">${face(b, { width: 54, delay: '0.73' })}</g>`
    + '<path class="beat" style="--d:0s" d="M146 14l-16 26h14l-8 24 24-32h-14l8-18Z" fill="var(--wood)" stroke="var(--wood-dark)" stroke-width="2" stroke-linejoin="round"/>');
}

const HEART = '<g transform="translate(24 25) scale(1.8)">'
    + '<path class="beat" style="--d:-0.33s" d="M0 10C-14 1-12-9-6-9-3-9 0-7 0-4 0-7 3-9 6-9 12-9 14 1 0 10Z" fill="var(--mascot-heart-cheek)"/></g>';
const DOUBT = '<g transform="translate(24 24) scale(1.35)"><path d="M-7 -5q0-8 7-8t7 7q0 5-7 8v4" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="4" stroke-linecap="round"/>'
    + '<circle cy="13" r="2.600" fill="var(--mascot-moon-ink)"/></g>';
export const trustArt = size => svg(48, 48, size, size, HEART);
export const doubtArt = size => svg(48, 48, size, size, DOUBT);
export const CLUE_ART = svg(32, 32, 30, 30, '<circle cx="13" cy="13" r="8.500" fill="var(--surface)" stroke="var(--wood-dark)" stroke-width="3.500"/>'
    + '<path d="m20 20 8 8" stroke="var(--wood-dark)" stroke-width="5" stroke-linecap="round"/>');
export const MOON_ART = svg(48, 48, 30, 30, '<path d="M30 5a19 19 0 1 0 13 28A17 17 0 0 1 30 5Z" fill="var(--illus-number-label)"/>');
export const CLOCK_ART = svg(48, 48, 30, 30, '<circle cx="24" cy="26" r="17" fill="var(--surface)" stroke="var(--illus-rose-label)" stroke-width="4"/>'
    + '<path fill="none" stroke="var(--mascot-moon-ink)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M24 17v9l6 4"/>'
    + '<path fill="none" stroke="var(--illus-rose-label)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M9 9l5-4M39 9l-5-4"/>');
