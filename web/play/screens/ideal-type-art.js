/* Art of the ideal-type game: chips, kinds, card pictures and the cover (frames 59-74, recipe of frame 91).
 * Extracted from the approved mockup (2026-12-22_mock-group.html), not redrawn. No ids, no words.
 * A chip is a base, a small drawing and a mark laid over each other; without a fitting small drawing
 * the drawing of its kind is used. */

const svg = (w0, h0, width, height, body) =>
  `<svg viewBox="0 0 ${w0} ${h0}" width="${width}" height="${height}" aria-hidden="true">${body}</svg>`;

const COVER = '<g transform="translate(92 104) rotate(-8) scale(1.900)"><g class="mv"><rect x="-27" y="-38" width="54" height="76" rx="10" fill="var(--surface)" stroke="var(--mascot-heart-body)" stroke-width="3"/><g transform="translate(0 -2) scale(1.7)"><path d="M-7 -5q0-8 7-8t7 7q0 5-7 8v4" fill="none" stroke="var(--illus-rose-label)" stroke-width="4" stroke-linecap="round"/><circle cy="13" r="2.600" fill="var(--illus-rose-label)"/></g></g></g><g transform="translate(208 104) rotate(8) scale(1.900)"><g class="mv" style="--d:-1.7s"><rect x="-27" y="-38" width="54" height="76" rx="10" fill="var(--surface)" stroke="var(--mascot-heart-body)" stroke-width="3"/><g transform="translate(0 -2) scale(1.7)"><path d="M-7 -5q0-8 7-8t7 7q0 5-7 8v4" fill="none" stroke="var(--illus-rose-label)" stroke-width="4" stroke-linecap="round"/><circle cy="13" r="2.600" fill="var(--illus-rose-label)"/></g></g></g><g transform="translate(150 92) scale(3)"><path class="beat" style="--d:-1.59s" d="M0 10C-14 1-12-9-6-9-3-9 0-7 0-4 0-7 3-9 6-9 12-9 14 1 0 10Z" fill="var(--mascot-heart-cheek)"/></g><g transform="translate(40 20) scale(1)"><path class="beat" style="--d:-2.32s" d="M0 10C-14 1-12-9-6-9-3-9 0-7 0-4 0-7 3-9 6-9 12-9 14 1 0 10Z" fill="var(--mascot-heart-body)"/></g><g transform="translate(262 16) scale(1.2)"><path class="beat" style="--d:-3.05s" d="M0 10C-14 1-12-9-6-9-3-9 0-7 0-4 0-7 3-9 6-9 12-9 14 1 0 10Z" fill="var(--mascot-heart-body)"/></g>';

const BASES = {
  'a-c': '<g fill="var(--a-c)" stroke="var(--a-c)" stroke-width="0"><circle cx="24" cy="25" r="22"/></g>',
  'b-c': '<g fill="var(--b-c)" stroke="var(--b-c)" stroke-width="0"><rect x="2" y="4" width="44" height="42" rx="15"/></g>',
  'c-c': '<g fill="var(--c-c)" stroke="var(--c-c)" stroke-width="0"><path d="M24 3q9-3 13 5 9 4 8 13 4 10-5 15-4 9-14 8-10 4-16-4Q0 35 3 25 0 14 9 9q5-8 15-6Z"/></g>',
  'd-t2': '<g fill="var(--d-t2)" stroke="var(--d-t2)" stroke-width="0"><path d="M24 4 43 15v20L24 46 5 35V15Z" stroke-width="5" stroke-linejoin="round"/></g>',
};
const BASE_NAMES = Object.keys(BASES);

const SMALL = {
  laugh: '<circle cx="24" cy="25" r="18" fill="var(--wood)"/><path fill="none" stroke="var(--mascot-sun-ink)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M13 22q3-4 6 0M29 22q3-4 6 0"/><path d="M14 28h20q-2 10-10 10T14 28Z" fill="var(--mascot-sun-ink)"/>',
  fries: '<path d="M7 21h23l-3 22H10Z" fill="var(--illus-rose-label)"/><path d="M11 21 9 7h4l2 14ZM18 21V5h4v16ZM25 21l2-13h4l-3 13Z" fill="var(--wood)"/><path fill="none" stroke="var(--mascot-moon-body)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" d="M45 11 31 14"/>',
  heart: '<g transform="translate(24 25) scale(1.8)"><path class="beat" style="--d:-0.33s" d="M0 10C-14 1-12-9-6-9-3-9 0-7 0-4 0-7 3-9 6-9 12-9 14 1 0 10Z" fill="var(--mascot-heart-cheek)"/></g>',
  fire: '<path d="M24 4q14 13 14 25 0 14-14 14T10 29q0-7 5-12 2 5 5 5 5-7 4-18Z" fill="var(--mascot-sun-cheek)"/><path d="M24 24q7 7 7 12 0 6-7 6t-7-6q0-5 7-12Z" fill="var(--wood)"/>',
  bowl: '<path d="M5 26h38q-2 16-19 16T5 26Z" fill="var(--mascot-block-body)"/><ellipse cx="24" cy="26" rx="19" ry="7" fill="var(--illus-rose-label)"/><path fill="none" stroke="var(--surface)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" d="M14 25l8-2M26 27l9-2M20 29h5"/>',
  door: '<path d="M12 43V7h22v36" fill="var(--wood)"/><path fill="none" stroke="var(--wood-dark)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M8 43h32"/><circle cx="29" cy="25" r="2.500" fill="var(--mascot-sun-ink)"/>',
  cake: '<path d="M7 27q0-6 6-6h22q6 0 6 6v14H7Z" fill="var(--illus-rose-light)"/><path d="M7 27q4 6 8.500 0 4 6 8.500 0 4 6 8.500 0 4 6 8.500 0-1-6-6-6H13q-6 0-6 6Z" fill="var(--illus-rose-label)"/><path d="M24 20v-7" stroke="var(--primary)" stroke-width="4"/><path d="M24 11q-5-4 0-9 5 5 0 9Z" fill="var(--mascot-sun-body)"/>',
  friends: '<g transform="translate(0 10) scale(.52)"><path d="M27 11C20 6 21 1 24.500 1c1.500 0 2.500 1 2.500 2 0-1 1-2 2.500-2C33 1 34 6 27 11Z" fill="var(--mascot-heart-body)"/><circle cx="27" cy="31" r="20" fill="var(--mascot-heart-body)"/><g class="eye"><circle cx="20" cy="30" r="2.3" fill="var(--mascot-heart-ink)"/><circle cx="34" cy="30" r="2.3" fill="var(--mascot-heart-ink)"/></g><ellipse cx="15" cy="36" rx="3.4" ry="2.1" fill="var(--mascot-heart-cheek)"/><ellipse cx="39" cy="36" rx="3.4" ry="2.1" fill="var(--mascot-heart-cheek)"/><path d="M23 36q4 5 8 0" fill="none" stroke="var(--mascot-heart-ink)" stroke-width="2" stroke-linecap="round"/></g><g transform="translate(20 10) scale(.52)"><path d="M27 13V6" stroke="var(--mascot-cloud-plant-leaf)" stroke-width="2.400" stroke-linecap="round"/><path d="M27 7q-9 1-9-6 9-1 9 6Zm0 1q8 1 9-5-8-2-9 5Z" fill="var(--mascot-cloud-cheek)"/><circle cx="27" cy="31" r="20" fill="var(--mascot-cloud-body)"/><g class="eye"><circle cx="20" cy="30" r="2.3" fill="var(--mascot-cloud-ink)"/><circle cx="34" cy="30" r="2.3" fill="var(--mascot-cloud-ink)"/></g><ellipse cx="15" cy="36" rx="3.4" ry="2.1" fill="var(--mascot-cloud-cheek)"/><ellipse cx="39" cy="36" rx="3.4" ry="2.1" fill="var(--mascot-cloud-cheek)"/><path d="M23 36q4 5 8 0" fill="none" stroke="var(--mascot-cloud-ink)" stroke-width="2" stroke-linecap="round"/></g>',
  lock: '<path fill="none" stroke="var(--mascot-moon-ink)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M15 22v-6q0-9 9-9t9 9v6"/><rect x="9" y="21" width="30" height="22" rx="6" fill="var(--wood)"/><path fill="none" stroke="var(--mascot-sun-ink)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M24 29v5"/>',
  steps: '<g fill="var(--mascot-cloud-ink)"><ellipse cx="16" cy="29" rx="6" ry="9" transform="rotate(-10 16 29)"/><ellipse cx="17" cy="42" rx="4" ry="3.500"/><ellipse cx="32" cy="13" rx="6" ry="9" transform="rotate(10 32 13)"/><ellipse cx="31" cy="26" rx="4" ry="3.500"/></g>',
  moon: '<path d="M30 5a19 19 0 1 0 13 28A17 17 0 0 1 30 5Z" fill="var(--wood-dark)"/>',
  clock: '<circle cx="24" cy="26" r="17" fill="var(--surface)" stroke="var(--illus-rose-label)" stroke-width="4"/><path fill="none" stroke="var(--mascot-moon-ink)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M24 17v9l6 4"/><path fill="none" stroke="var(--illus-rose-label)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M9 9l5-4M39 9l-5-4"/>',
  phone: '<rect x="5" y="12" width="38" height="26" rx="6" fill="var(--primary)"/><rect x="9" y="20" width="30" height="14" rx="3" fill="var(--surface)"/><path fill="none" stroke="var(--mascot-moon-ink)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M15 27h18"/>',
  cards: '<rect x="4" y="11" width="18" height="26" rx="5" fill="var(--mascot-sun-body)"/><rect x="26" y="11" width="18" height="26" rx="5" fill="var(--mascot-cloud-body)"/>',
  star: '<path d="m24 5 6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2Z" fill="var(--wood-dark)" stroke="var(--wood-dark)" stroke-width="2" stroke-linejoin="round"/>',
  alarm: '<circle cx="24" cy="26" r="16" fill="var(--mascot-sun-body)"/><path fill="none" stroke="var(--mascot-sun-ink)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M17 26h7v-7M12 40l-4 4M36 40l4 4"/><path fill="none" stroke="var(--d-i)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M6 6l36 38"/>',
  cat: '<path d="M9 23 10 6l12 7ZM39 23 38 6l-12 7Z" fill="var(--mascot-block-body)"/><circle cx="24" cy="27" r="16" fill="var(--mascot-block-body)"/><circle cx="18" cy="25" r="2" fill="var(--mascot-block-ink)"/><circle cx="30" cy="25" r="2" fill="var(--mascot-block-ink)"/><path fill="none" stroke="var(--mascot-block-ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M20 32q2 3 4 0 2 3 4 0M5 28h6M37 28h6"/>',
  bed: '<rect x="4" y="25" width="40" height="14" rx="5" fill="var(--illus-number-mark)"/><rect x="6" y="19" width="13" height="9" rx="4" fill="var(--surface)" stroke="var(--mascot-block-body)" stroke-width="2"/><circle cx="17" cy="22" r="7" fill="var(--mascot-heart-body)"/><path fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M29 16h6l-6 6h6M38 6h5l-5 5h5"/><path fill="none" stroke="var(--mascot-moon-ink)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M6 39v4M42 39v4"/>',
  bubble: '<path d="M5 10h38v24H22l-9 8v-8H5Z" fill="var(--b-c)" stroke="var(--b-c)" stroke-width="3" stroke-linejoin="round"/><path fill="none" stroke="var(--mascot-moon-ink)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M15 22h.1M24 22h.1M33 22h.1"/>',
  bag: '<path d="M8 36V20q0-4 4-4h24q4 0 4 4v16q0 4-4 4H12q-4 0-4-4Z" fill="var(--mascot-sun-body)"/><path fill="none" stroke="var(--mascot-sun-ink)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M17 16v-5q0-3 3-3h8q3 0 3 3v5M17 18v20M31 18v20"/>',
  mic: '<path d="M27 20 10 42" stroke="var(--mascot-moon-ink)" stroke-width="8" stroke-linecap="round"/><circle cx="31" cy="15" r="11" fill="var(--mascot-block-body)"/><path fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M24 10l13 10M30 5l8 9M21 15l10 10"/>',
  gift: '<rect x="7" y="20" width="34" height="23" rx="4" fill="var(--illus-rose-light)"/><rect x="4" y="14" width="40" height="9" rx="4" fill="var(--illus-rose-label)"/><path fill="none" stroke="var(--mascot-sun-body)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M24 15v28M24 13q-10 1-9-6 6-2 9 6 3-8 9-6 1 7-9 6"/>',
  angry: '<circle cx="24" cy="25" r="18" fill="var(--mascot-heart-body)"/><path fill="none" stroke="var(--mascot-heart-ink)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M13 18l7 3M35 18l-7 3M19 35q5-5 10 0"/><circle cx="17" cy="25" r="2" fill="var(--mascot-heart-ink)"/><circle cx="31" cy="25" r="2" fill="var(--mascot-heart-ink)"/>',
  leaf: '<path d="M8 40Q4 10 41 7q2 34-26 31Z" fill="var(--mascot-cloud-cheek)"/><path fill="none" stroke="var(--mascot-cloud-ink)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M7 43 29 19M17 32h9M22 26v-7"/>',
  ear: '<path d="M34 20q0-13-12-13T10 20q0 7 4 11t4 7q1 5 6 4 4-1 5-6t4-8q1-4 1-8Z" fill="var(--mascot-sun-body)"/><path fill="none" stroke="var(--mascot-sun-ink)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M16 20q0-7 6-7t6 7q0 4-4 6"/><path fill="none" stroke="var(--primary)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M39 11q5 8 0 17"/>',
  menu: '<path d="M24 45Q8 27 8 19 8 5 24 5t16 14q0 8-16 26Z" fill="var(--illus-rose-label)"/><path fill="none" stroke="var(--surface)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M20 12v14M17 12v5q0 3 3 3t3-3v-5M29 26V12q-3 2-3 8h3"/>',
  camera: '<rect x="5" y="14" width="38" height="26" rx="6" fill="var(--mascot-moon-ink)"/><path d="M16 14l3-6h10l3 6Z" fill="var(--mascot-moon-ink)"/><circle cx="24" cy="27" r="9" fill="var(--surface)"/><circle cx="24" cy="27" r="5" fill="var(--illus-number-mark)"/>',
  chicken: '<path d="M15 33q-9-10-1-20 9-9 20-2 9 9 0 19-7 8-19 3Z" fill="var(--mascot-sun-ray)"/><path fill="none" stroke="var(--mascot-sun-ink)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M22 16q-4 3-4 7M31 17q2 4-1 8"/><path d="M16 31 8 39" stroke="var(--wood)" stroke-width="6" stroke-linecap="round"/><circle cx="6" cy="38" r="4" fill="var(--wood)"/><circle cx="9" cy="42" r="4" fill="var(--wood)"/>',
  map: '<path d="M5 12l12-5 14 5 12-5v29l-12 5-14-5-12 5Z" fill="var(--c-c)"/><path fill="none" stroke="var(--mascot-cloud-ink)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M11 31q6-9 12-4t11-7"/><path fill="none" stroke="var(--d-i)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M32 13l6 6M38 13l-6 6"/>',
  tv: '<rect x="4" y="9" width="40" height="27" rx="5" fill="var(--mascot-block-ink)"/><path d="M20 16v13l11-6.500Z" fill="var(--wood)"/><path fill="none" stroke="var(--mascot-block-ink)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M15 42h18M24 36v6"/>',
  stew: '<path d="M7 22h34v10q0 10-10 10H17Q7 42 7 32Z" fill="var(--mascot-moon-ink)"/><ellipse cx="24" cy="22" rx="17" ry="6" fill="var(--illus-rose-label)"/><path d="M15 21h7v3h-7Zm11 0 6-1 1 3-6 1Z" fill="var(--surface)"/><path fill="none" stroke="var(--mascot-moon-ink)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M3 25h4M41 25h4"/><path fill="none" stroke="var(--wood-dark)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M18 12q-3-3 0-6M29 12q-3-3 0-6"/>',
  music: '<path fill="none" stroke="var(--primary)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M18 36V11l20-4v25"/><ellipse cx="13" cy="37" rx="6.500" ry="5" fill="var(--primary)"/><ellipse cx="33" cy="33" rx="6.500" ry="5" fill="var(--primary)"/>',
  thought: '<ellipse cx="24" cy="23" rx="20" ry="15" fill="var(--b-c)"/><circle cx="12" cy="41" r="4" fill="var(--b-c)"/><g transform="translate(24 22) scale(0.8)"><path d="M-7 -5q0-8 7-8t7 7q0 5-7 8v4" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="4" stroke-linecap="round"/><circle cy="13" r="2.600" fill="var(--mascot-moon-ink)"/></g>',
  note: '<path d="M10 38l3-11L33 7l8 8-20 20Z" fill="var(--primary)"/><path d="M10 38l3-11 8 8Z" fill="var(--wood)"/><path fill="none" stroke="var(--mascot-moon-ink)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M8 44h30"/>',
  mirror: '<ellipse cx="24" cy="19" rx="14" ry="16" fill="var(--b-c)" stroke="var(--wood-dark)" stroke-width="4"/><path d="M24 35v9" stroke="var(--wood-dark)" stroke-width="5" stroke-linecap="round"/><path fill="none" stroke="var(--surface)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M17 18l6-7M20 25l8-10"/>',
  wallet: '<path d="M5 14h34v26H9q-4 0-4-4Z" fill="var(--mascot-sun-ink)"/><path d="M5 15q0-5 5-5h25v5Z" fill="var(--wood-dark)"/><rect x="29" y="22" width="15" height="10" rx="5" fill="var(--wood)"/>',
  price: '<path d="M6 24 24 6h17v17L23 42Z" fill="var(--illus-rose-label)" stroke="var(--illus-rose-label)" stroke-width="3" stroke-linejoin="round"/><circle cx="34" cy="14" r="3.500" fill="var(--surface)"/><path fill="none" stroke="var(--surface)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M17 25l7 7M21 21l7 7"/>',
  stairs: '<path d="M4 42V33h11v-9h11v-9h18v27Z" fill="var(--mascot-block-body)"/><path fill="none" stroke="var(--d-i)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M13 8q-5 6 0 9 5-3 0-9Z"/>',
  sushi: '<rect x="6" y="24" width="36" height="15" rx="7.500" fill="var(--surface)" stroke="var(--mascot-block-body)" stroke-width="2"/><path d="M5 25q2-13 19-13t19 13q-19 6-38 0Z" fill="var(--mascot-sun-cheek)"/><path fill="none" stroke="var(--surface)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M15 16l-3 8M25 14l-3 11M35 17l-3 8"/>',
  bread: '<path d="M9 40V23Q3 21 5 14q3-6 19-6t19 6q2 7-4 9v17Z" fill="var(--wood)" stroke="var(--wood-dark)" stroke-width="2.500" stroke-linejoin="round"/><path fill="none" stroke="var(--wood-dark)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M17 20l5 4M27 19l5 4"/>',
  ice: '<path d="M15 26h18l-9 20Z" fill="var(--wood)" stroke="var(--wood-dark)" stroke-width="2" stroke-linejoin="round"/><circle cx="24" cy="17" r="13" fill="var(--share-mascot-partner-body)"/><path d="M12 22h24v5H12Z" fill="var(--share-mascot-partner-body)"/><path fill="none" stroke="var(--mascot-sun-ink)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" d="M18 12l2 2M28 11l2 2M23 20h2M31 19h.1"/>',
  dog: '<path d="M10 14q-7 3-5 17 6 2 8-7ZM38 14q7 3 5 17-6 2-8-7Z" fill="var(--mascot-sun-ink)"/><circle cx="24" cy="27" r="16" fill="var(--wood)"/><circle cx="18" cy="25" r="2" fill="var(--mascot-sun-ink)"/><circle cx="30" cy="25" r="2" fill="var(--mascot-sun-ink)"/><ellipse cx="24" cy="31" rx="7" ry="5.500" fill="var(--surface)"/><ellipse cx="24" cy="29" rx="3" ry="2.200" fill="var(--mascot-sun-ink)"/>',
  rabbit: '<ellipse cx="17" cy="10" rx="5" ry="11" fill="var(--illus-rose-light)"/><ellipse cx="31" cy="10" rx="5" ry="11" fill="var(--illus-rose-light)"/><circle cx="24" cy="27" r="16" fill="var(--illus-rose-light)"/><circle cx="18" cy="25" r="2" fill="var(--mascot-heart-ink)"/><circle cx="30" cy="25" r="2" fill="var(--mascot-heart-ink)"/><path fill="none" stroke="var(--mascot-heart-ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M21 32q3 3 6 0"/>',
  penguin: '<ellipse cx="24" cy="25" rx="16" ry="20" fill="var(--mascot-block-ink)"/><path d="M24 17q4-5 8 0 4 8 0 18-8 9-16 0-4-10 0-18 4-5 8 0Z" fill="var(--surface)"/><circle cx="19" cy="21" r="2" fill="var(--mascot-block-ink)"/><circle cx="29" cy="21" r="2" fill="var(--mascot-block-ink)"/><path d="M20 26h8l-4 5Z" fill="var(--mascot-sun-body)"/><path d="M14 45h8M26 45h8" stroke="var(--mascot-sun-body)" stroke-width="4" stroke-linecap="round"/>',
  whale: '<path d="M4 28q0-14 16-14t18 14q4 0 3-9 5 2 5 8-1 14-16 15H18Q4 42 4 28Z" fill="var(--illus-number-mark)"/><path d="M5 32q12 6 25 4-4 6-12 6T5 32Z" fill="var(--surface)"/><circle cx="14" cy="26" r="2" fill="var(--surface)"/><path fill="none" stroke="var(--mascot-block-body)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M20 10V7q0-4-4-4M20 7q0-4 4-4"/>',
  sloth: '<circle cx="24" cy="27" r="16" fill="var(--wood-dark)"/><path d="M12 27q0-9 12-9t12 9q0 9-12 9t-12-9Z" fill="var(--illus-curry-plate)"/><path fill="none" stroke="var(--mascot-sun-ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M15 26q3 3 5 0M28 26q3 3 5 0M21 32q3 2 6 0"/><path fill="none" stroke="var(--wood-dark)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" d="M8 10h32M12 10v12M36 10v12"/>',
  ramen: '<path d="M5 25h38q-1 17-19 17T5 25Z" fill="var(--illus-rose-label)"/><path fill="none" stroke="var(--wood)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M11 24q3-6 7 0 3-6 7 0 3-6 7 0"/><path fill="none" stroke="var(--mascot-sun-ink)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M26 18 42 4M31 19 45 8"/>',
  cup: '<path d="M9 19h27v11q0 11-11 11h-5Q9 41 9 30Z" fill="var(--illus-curry-body)"/><path fill="none" stroke="var(--illus-curry-body)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M36 23h3q5 1 5 6t-7 6"/><path fill="none" stroke="var(--wood-dark)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M18 13q-3-4 0-7M27 13q-3-4 0-7"/>',
  hand: '<path d="M15 28 25 9q3-4 6 0t-1 8l-4 7M22 25l12-3q5 0 4 4l-9 13q-4 5-11 2-7-4-3-13Z" fill="var(--mascot-sun-body)" stroke="var(--mascot-sun-body)" stroke-width="3" stroke-linejoin="round"/><g transform="translate(38 9) scale(0.7)"><path class="beat" style="--d:-1.06s" d="M0 10C-14 1-12-9-6-9-3-9 0-7 0-4 0-7 3-9 6-9 12-9 14 1 0 10Z" fill="var(--mascot-heart-cheek)"/></g>',
  cloud: '<g transform="translate(28 26) scale(.52)"><path d="M-34 22q-16 0-15-14 1-11 13-11 2-19 21-19 14 0 19 12 5-6 14-4 11 2 11 13 12 1 12 12 0 11-13 11Z" fill="var(--mascot-moon-ink)"/><g class="eye"><circle cx="-11" cy="4" r="2.5" fill="var(--surface)"/><circle cx="7" cy="4" r="2.5" fill="var(--surface)"/></g><path fill="none" stroke="var(--surface)" stroke-width="2.5" stroke-linecap="round" d="M-7 16q5-5 10 0"/></g>',
  wave: '<g transform="translate(1 9) scale(.46)"><path d="M0 0H100V64H0Z" fill="var(--b-t)"/><circle cx="74" cy="17" r="9" fill="var(--mascot-sun-body)"/><path d="M0 34q12-8 25 0t25 0 25 0 25 0V64H0Z" fill="var(--mascot-block-body)"/><path d="M0 48q12-7 25 0t25 0 25 0 25 0V64H0Z" fill="var(--illus-number-mark)"/></g>',
  mountain: '<g transform="translate(2.500 6) scale(.42 .52)"><path d="M-4 64 34 16 72 64Z" fill="var(--mascot-cloud-cheek)"/><path d="M36 64 70 28l36 36Z" fill="var(--mascot-cloud-body)"/></g>',
  book: '<g transform="translate(-16 -2.400) scale(.8)"><path d="M50 19q-12-8-28-4v32q16-4 28 4 12-8 28-4V15q-16-4-28 4Zm0 0v32" fill="var(--surface)" stroke="var(--mascot-cloud-cheek)" stroke-width="3"/></g>',
};

const MARKS = {
  heart: '<g transform="translate(0 0) scale(0.62)"><path class="beat" style="--d:-1.79s" d="M0 10C-14 1-12-9-6-9-3-9 0-7 0-4 0-7 3-9 6-9 12-9 14 1 0 10Z" fill="var(--mascot-heart-cheek)"/></g>',
  zzz: '<path fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M-4-4h8l-8 8h8"/>',
  sparkle: '<path d="M0-7l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="var(--primary)"/>',
  exclaim: '<path fill="none" stroke="var(--d-i)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M0-5v5M0 5h.1"/>',
  question: '<g transform="translate(0 0) scale(0.38)"><path d="M-7 -5q0-8 7-8t7 7q0 5-7 8v4" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="4" stroke-linecap="round"/><circle cy="13" r="2.600" fill="var(--mascot-moon-ink)"/></g>',
  drop: '<path d="M0-6q9 11 0 12-9-1 0-12Z" fill="var(--illus-number-mark)"/>',
  cross: '<path fill="none" stroke="var(--d-i)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M-4-4l8 8M4-4l-8 8"/>',
};

const PICTURES = {
  sea: '<path d="M0 0H100V64H0Z" fill="var(--b-t)"/><circle cx="74" cy="17" r="9" fill="var(--mascot-sun-body)"/><path d="M0 34q12-8 25 0t25 0 25 0 25 0V64H0Z" fill="var(--mascot-block-body)"/><path d="M0 48q12-7 25 0t25 0 25 0 25 0V64H0Z" fill="var(--illus-number-mark)"/>',
  mountain: '<path d="M0 0H100V64H0Z" fill="var(--a-t)"/><path d="M-4 64 34 16 72 64Z" fill="var(--mascot-cloud-cheek)"/><path d="M36 64 70 28l36 36Z" fill="var(--mascot-cloud-body)"/>',
  tea: '<path d="M0 0H100V64H0Z" fill="var(--tint)"/><g transform="translate(28 9)"><path d="M9 19h27v11q0 11-11 11h-5Q9 41 9 30Z" fill="var(--illus-curry-body)"/><path fill="none" stroke="var(--illus-curry-body)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M36 23h3q5 1 5 6t-7 6"/><path fill="none" stroke="var(--wood-dark)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M18 13q-3-4 0-7M27 13q-3-4 0-7"/></g>',
  night: '<path d="M0 0H100V64H0Z" fill="var(--mascot-moon-ink)"/><path d="M56 12a22 22 0 1 0 14 34A19 19 0 0 1 56 12Z" fill="var(--wood)"/><circle cx="78" cy="16" r="2.500" fill="var(--wood)"/><circle cx="20" cy="18" r="2" fill="var(--wood)"/>',
  flower: '<path d="M0 0H100V64H0Z" fill="var(--d-t)"/><path d="M50 36v28" stroke="var(--mascot-cloud-cheek)" stroke-width="4"/><g fill="var(--mascot-heart-body)"><circle cx="50" cy="18" r="9"/><circle cx="40" cy="26" r="9"/><circle cx="60" cy="26" r="9"/><circle cx="44" cy="37" r="9"/><circle cx="56" cy="37" r="9"/></g><circle cx="50" cy="28" r="6" fill="var(--wood)"/>',
  book: '<path d="M0 0H100V64H0Z" fill="var(--c-t)"/><path d="M50 19q-12-8-28-4v32q16-4 28 4 12-8 28-4V15q-16-4-28 4Zm0 0v32" fill="var(--surface)" stroke="var(--mascot-cloud-cheek)" stroke-width="3"/>',
};
export const PICTURE_NAMES = Object.freeze(Object.keys(PICTURES));

/* kind: [base, small, mark] */
const KINDS = {
  strength: ['a-c', 'star'],
  flaw: ['d-t2', 'alarm', 'drop'],
  food: ['a-c', 'bowl'],
  animal: ['b-c', 'cat', 'heart'],
  dayoff: ['c-c', 'bed', 'zzz'],
  contact: ['d-t2', 'bubble', 'exclaim'],
  either: ['b-c', 'cards', 'question'],
  trip: ['c-c', 'bag', 'sparkle'],
  karaoke: ['b-c', 'mic', 'sparkle'],
  present: ['d-t2', 'gift', 'heart'],
  sulk: ['a-c', 'angry', 'exclaim'],
  season: ['c-c', 'leaf'],
  /* Not drawn in the mockup: made with its recipe. */
  habit: ['c-c', 'note'],
  friend: ['b-c', 'friends'],
  hobby: ['a-c', 'camera'],
  place: ['c-c', 'map', 'sparkle'],
  joy: ['a-c', 'laugh', 'sparkle'],
  music: ['b-c', 'music', 'sparkle'],
  flutter: ['d-t2', 'heart'],
  close: ['a-c', 'mirror'],
};
export const KIND_NAMES = Object.freeze(Object.keys(KINDS));

/* Pack glyph: small drawing. A glyph that is not here has no drawing in the mockup. */
const GLYPHS = {
  ear: 'ear', laugh: 'laugh', bowl: 'bowl', map: 'map', phone: 'bubble', camera: 'camera', lock: 'lock', fire: 'fire',
  cake: 'cake', clock: 'clock', bag: 'bag', gift: 'gift', spark: 'star', cloud: 'cloud', hand: 'hand', mic: 'mic',
  face: 'friends', heart: 'heart', note: 'note', bed: 'bed', menu: 'menu', leaf: 'leaf', alarm: 'clock', tv: 'tv',
  shoe: 'steps', sweet: 'ice', book: 'book', cup: 'cup', mirror: 'mirror', bread: 'bread', moon: 'moon', door: 'door',
  wave: 'wave', coin: 'wallet', cart: 'price', stairs: 'stairs', paw: 'dog', mountain: 'mountain',
  trophy: 'star', calendar: 'note', plug: 'phone', umbrella: 'cloud',
};
/* The same glyph reads differently in some buckets; null is "use the kind drawing". */
const IN_BUCKET = { flaw: { face: 'angry', alarm: 'alarm' }, animal: { paw: null } };

/* The chips the mockup draws itself: [small] on its own, or [small, base, mark]. */
const DRAWN = {
  'strength#1': ['ear'], 'strength#2': ['laugh'], 'strength#3': ['menu'], 'strength#6': ['camera'], 'strength#7': ['lock'], 'strength#9': ['cake'],
  'strength#4': ['map', 'b-c', 'sparkle'], 'strength#5': ['bubble', 'c-c', 'heart'], 'strength#8': ['chicken', 'a-c', 'sparkle'],
  'strength#12': ['bag', 'b-c', 'heart'], 'strength#13': ['gift', 'a-c', 'heart'], 'strength#20': ['mic', 'd-t2', 'sparkle'],
  'flaw#1': ['clock'], 'flaw#3': ['map'], 'flaw#5': ['alarm'], 'flaw#17': ['fries'],
  'flaw#2': ['bubble'], 'flaw#6': ['angry'], 'flaw#7': ['tv', 'b-c', 'exclaim'],
  'flaw#8': ['stew', 'd-t2', 'cross'], 'flaw#10': ['phone', 'a-c', 'question'], 'flaw#13': ['music', 'c-c', 'exclaim'],
  'flaw#14': ['note', 'a-c', 'cross'], 'flaw#15': ['door', 'd-t2', 'cross'], 'flaw#16': ['thought', 'b-c', 'zzz'], 'flaw#29': ['bubble', 'c-c', 'cross'],
  'contact#3': ['laugh', 'a-c', 'sparkle'], 'contact#6': ['alarm', 'c-c', 'exclaim'],
  'food#1': ['bowl'], 'food#2': ['stew'], 'food#3': ['sushi'], 'food#4': ['bread'], 'food#5': ['chicken'], 'food#6': ['ice'],
  'animal#1': ['dog'], 'animal#2': ['cat'], 'animal#3': ['rabbit'], 'animal#4': ['penguin'], 'animal#5': ['whale'], 'animal#6': ['sloth'],
  /* Frames 72 and 73. */
  'either#1': ['ramen'], 'either#2': ['bowl'],
  'sulk#1': ['angry', 'd-t2', 'exclaim'], 'sulk#2': ['stew', 'a-c', 'heart'], 'sulk#3': ['door', 'b-c', 'question'], 'sulk#4': ['bubble', 'c-c', 'cross'],
  'dayoff#1': ['bed'], 'dayoff#2': ['bag'], 'dayoff#3': ['tv'], 'dayoff#4': ['friends'],
};
/* Noodles, stews, rolls and chips of the food bucket: closer drawings than the pack's one bowl. */
const FOOD = Object.fromEntries([
  ['ramen', [7, 14, 21, 24, 33, 39, 40, 41, 52]], ['stew', [11, 23, 38, 45, 46, 47]], ['sushi', [9]], ['fries', [27]],
].flatMap(([small, list]) => list.map(n => [n, small])));
/* The same for "one of two", so the two tiles of a question do not show one drawing twice. */
const EITHER = Object.fromEntries([
  ['ramen', [8, 14, 17, 23, 26, 28, 38]], ['stew', [7, 19, 27, 29, 31]], ['sushi', [6, 13]], ['chicken', [5]], ['fries', [11, 40]],
].flatMap(([small, list]) => list.map(n => [n, small])));

/* Marks that fit the bucket; the others stay without one. */
const BUCKET_MARKS = {
  strength: ['heart', 'sparkle'], friend: ['sparkle', 'heart'], contact: ['heart', 'sparkle'],
  flaw: ['exclaim', 'cross', 'drop'],
};

/** A small drawing over a base, with or without a mark at the top right (frame 91). */
function layered(base, small, mark) {
  return BASES[base] + `<g transform="translate(${mark ? '7 10' : '8 9'}) scale(.68)">${SMALL[small]}</g>`
    + (mark ? `<g transform="translate(38 10)"><circle r="9.500" fill="var(--surface)"/>${MARKS[mark]}</g>` : '');
}
const art48 = (body, size) => svg(48, 48, size, size, body);

export const kindArt = (kind, size = 52) => art48(layered(...KINDS[kind]), size);

/** True when the mockup has a drawing for this chip, false when it takes the drawing of its kind. */
export const hasOwnDrawing = chip => !!smallOf(chip);
const bucketOf = chip => chip.id.split('#')[0];
function smallOf(chip) {
  if (Object.hasOwn(DRAWN, chip.id)) return DRAWN[chip.id][0];
  const bucket = bucketOf(chip), own = IN_BUCKET[bucket];
  if (bucket === 'food' && FOOD[chip.n]) return FOOD[chip.n];
  if (bucket === 'either' && EITHER[chip.n]) return EITHER[chip.n];
  if (own && Object.hasOwn(own, chip.glyph)) return own[chip.glyph];
  return GLYPHS[chip.glyph] ?? null;
}

/** chip: { id: 'bucket#n', n, glyph }. The same chip always gets the same drawing. */
export function chipArt(chip, size = 48) {
  if (Object.hasOwn(DRAWN, chip.id)) {
    const [small, base, mark] = DRAWN[chip.id];
    return art48(base ? layered(base, small, mark) : SMALL[small], size);
  }
  const bucket = bucketOf(chip), small = smallOf(chip);
  if (!small) return kindArt(bucket.startsWith('close-') ? 'close' : bucket, size);
  const marks = BUCKET_MARKS[bucket];
  return art48(layered(BASE_NAMES[chip.n % BASE_NAMES.length], small, marks?.[Math.floor(chip.n / BASE_NAMES.length) % marks.length]), size);
}

export const pictureArt = name => `<svg class="photo" viewBox="0 0 100 64" aria-hidden="true">${PICTURES[name]}</svg>`;
export const coverArt = () => svg(300, 190, 300, 190, COVER);
export const spicyArt = () => art48(SMALL.fire, 30);
/* Frame 60: pick, compare, keep. */
/** One small drawing by itself; the surprise box borrows the microphone and the gift. */
export const smallArt = (name, size) => art48(SMALL[name], size);
export const howArt = () => ['phone', 'cards', 'star'].map(name => art48(SMALL[name], 34));
