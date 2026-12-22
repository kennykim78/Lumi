/* Winners on stage: the crowned face (frames 80, 85, 129) and the podium (frame 84) of the approved mockup
 * (2026-12-22_mock-group.html). Extracted, not redrawn; the faces come from base.js. No ids. The only
 * characters are the ranks on the podium. Needs .cf and .crownhop in the sheet of the game. */
import { face } from './base.js';

const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${body}</svg>`;
const inside = markup => markup.replace(/^<svg[^>]*>|<\/svg>$/g, '');

const PAPER = ['primary', 'wood', 'd-i', 'mascot-cloud-body', 'mascot-sun-body'];
/** Twenty scraps of paper over the top of a picture. */
export const confetti = (width, height) => Array.from({ length: 20 }, (_, i) => {
  const x = (i * 47) % width, y = (i * 29) % height;
  return `<g class="cf" style="--d:-${((0.79 + 0.73 * i) % 5).toFixed(2)}s"><rect x="${x}" y="${y}" width="${i % 2 ? 10 : 7}" height="5" rx="1.500" `
    + `transform="rotate(${(i * 37) % 180} ${x} ${y})" fill="var(--${PAPER[i % PAPER.length]})"/></g>`;
}).join('');

/** One face under a crown. */
export const crowned = name => svg(200, 190, confetti(200, 90)
  + `<g transform="translate(39 66) scale(2.25)">${inside(face(name))}</g>`
  + '<path class="crownhop" d="M66 62 60 30l22 14 18-24 18 24 22-14-6 32Z" fill="var(--wood)" stroke="var(--wood-dark)" stroke-width="4" stroke-linejoin="round"/>');

const hopping = (name, delay) => `<g class="hop" style="--d:-${delay}s">${inside(face(name))}</g>`;
/** The first three, best first. ranks: what stands on each block, so a tie shows the same number. */
export const podium = ([first, second, third], ranks) => svg(320, 220, confetti(320, 60)
  + '<path d="M20 168h94v52H20Z" fill="var(--mascot-block-body)"/><path d="M206 180h94v40h-94Z" fill="var(--mascot-sun-body)"/>'
  + '<path d="M110 140h100v80H110Z" fill="var(--wood)"/><g font-size="26" font-weight="700" text-anchor="middle" fill="var(--text)">'
  + `<text x="160" y="184">${ranks[0]}</text><text x="65" y="203">${ranks[1]}</text><text x="253" y="209">${ranks[2]}</text></g>`
  + `<g transform="translate(34 102) scale(1.18)">${hopping(second, '0.39')}</g>`
  + `<g transform="translate(222 114) scale(1.18)">${hopping(third, '1.12')}</g>`
  + `<g transform="translate(114 46) scale(1.7)">${inside(face(first))}</g>`
  + '<path class="crownhop" d="M136 48l-4-22 15 9 13-17 13 17 15-9-4 22Z" fill="var(--wood-dark)"/>');
