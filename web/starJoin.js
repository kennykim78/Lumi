/**
 * Star joining on one shared phone (approved P5 page, part 1): after every card is open, each person presses
 * their own star and a line joins the stars in press order. Device memory only — no storage, no server,
 * no effect on scores or cards.
 * @module web/starJoin
 */
const chains = new Map();
/** 「Delete my data」 and tests: every chain goes at once. */
export function clearStarJoin() { chains.clear(); }

const STAR = 'm0-20 6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2Z';
const PRESSED = `<path d="${STAR}" fill="var(--talk-obj-wood)" stroke="var(--talk-obj-wood-deep)" stroke-width="2.500" stroke-linejoin="round"/>`
  + '<g class="eye"><circle cx="-4.5" cy="-1" r="1.7" fill="var(--mascot-sun-ink)"/><circle cx="4.5" cy="-1" r="1.7" fill="var(--mascot-sun-ink)"/></g>'
  + '<path d="M-2.5 4q2.5 5 5 0" fill="none" stroke="var(--mascot-sun-ink)" stroke-width="2" stroke-linecap="round"/>';
const svgStar = (inner) => `<svg viewBox="-23 -23 46 48" aria-hidden="true">${inner}</svg>`;

const mk = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
};

/**
 * @param {(key: string, vars?: object) => string} t
 * @param {{id: string, nickname: string}[]} people join order
 * @param {string|null} memoryKey same key as the card queue, so the line survives a route re-entry
 * @returns {HTMLElement}
 */
export function createStarJoin(t, people, memoryKey, tab = null) {
  const total = people.length;
  // The approved circle holds eight stars at 360 px. Nine to twelve (the room limit) overlap on it,
  // so larger groups use a taller oval.
  const crowded = total > 8;
  const [rx, ry, cy] = crowded ? [40, 41, 48] : [36, 36, 46];
  const at = people.map((p, i) => {
    const angle = i * 2 * Math.PI / total;
    return { x: +(50 + rx * Math.sin(angle)).toFixed(2), y: +(cy - ry * Math.cos(angle)).toFixed(2) };
  });
  // Hand-set places for 9 to 12 people, percent of the sky: [distance from the middle, height],
  // from the top star down the right side. The left side mirrors it.
  const oval = {
    9: [[0, 6], [24, 13], [38, 37], [35, 62], [17, 87]],
    10: [[0, 6], [24, 12.5], [38, 35], [38, 58], [24, 80.5], [0, 87]],
    11: [[0, 6], [23, 11], [36, 30], [39, 49], [34, 68], [16, 87]],
    12: [[0, 6], [23, 10.6], [36, 28.6], [39, 46.5], [36, 64.4], [23, 82.4], [0, 87]],
  }[total];
  if (oval) {
    at.forEach((p, i) => {
      const left = i > total / 2;
      const [dx, y] = oval[left ? total - i : i];
      p.x = left ? 50 - dx : 50 + dx;
      p.y = y;
    });
  }
  // From six people on, large text makes the sky taller; the line follows the stretched places.
  const tall = total > 5;
  const lineBox = tall ? ' preserveAspectRatio="none"' : '';
  const lineStroke = crowded ? 'stroke-width="3.5" vector-effect="non-scaling-stroke"' : 'stroke-width="1.2"';
  const known = new Set(people.map((p) => p.id));
  let chain = ((memoryKey != null && chains.get(memoryKey)) || tab?.get('star') || []).filter((id) => known.has(id));

  const el = mk('section', 'board-star');
  el.appendChild(mk('h3', 'board-star__title', t('board.starJoin.title')));
  const say = mk('p', 'board-star__say');
  say.setAttribute('aria-live', 'polite');
  el.appendChild(say);
  const sky = mk('div', `board-star__sky${tall ? ' board-star__sky--tall' : ''}${crowded ? ' board-star__sky--crowded' : ''}`);
  const lines = mk('div', 'board-star__lines');
  sky.appendChild(lines);
  const stars = people.map((person, i) => {
    const b = mk('button', 'board-star__star');
    b.type = 'button';
    b.style.left = `${at[i].x}%`;
    b.style.top = `${at[i].y}%`;
    const art = mk('span', 'board-star__art');
    b.append(art, mk('span', 'board-star__name', person.nickname));
    b.addEventListener('click', () => {
      if (chain.includes(person.id)) return;
      chain.push(person.id);
      update();
    });
    sky.appendChild(b);
    return { b, art, id: person.id };
  });
  el.appendChild(sky);
  const note = mk('p', 'board-star__note', t('board.starJoin.note'));
  const again = mk('button', 'btn btn--ghost btn--block tap board-star__again', t('board.starJoin.again'));
  again.type = 'button';
  again.addEventListener('click', () => { chain = []; update(); stars[0]?.b.focus?.({ preventScroll: true }); });
  el.append(note, again);

  function update() {
    const points = chain.map((id) => { const p = at[people.findIndex((x) => x.id === id)]; return `${p.x},${p.y}`; }).join(' ');
    lines.innerHTML = `<svg viewBox="0 0 100 100"${lineBox} aria-hidden="true"><polyline points="${points}" fill="none" stroke="var(--color-accent-warm)" ${lineStroke} stroke-linejoin="round" stroke-linecap="round"/></svg>`;
    for (const star of stars) {
      const on = chain.includes(star.id);
      star.b.setAttribute('aria-pressed', String(on));
      star.art.innerHTML = svgStar(on ? PRESSED : `<path class="f" d="${STAR}"/>`);
    }
    const done = chain.length === total;
    say.textContent = done ? t('board.starJoin.done', { total })
      : chain.length ? t('board.starJoin.some', { total, n: chain.length })
      : t('board.starJoin.none');
    note.hidden = !done;
    again.hidden = !done;
    if (memoryKey != null) chains.set(memoryKey, [...chain]);
    tab?.set('star', chain);
  }
  update();
  return el;
}
