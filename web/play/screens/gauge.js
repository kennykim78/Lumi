/* Mind-scale screens, frames 106-118 of the approved mockup, with one phone passed around.
 * Memory only. All words come from content/ko/_play/gauge.json and parts.json.
 * The main player's pin stays in the rules state: nothing paints it between the screen where it is
 * placed and the screen that opens it. */
import { useSheet } from '../shell.js';
import { coverOnHide } from './hold.js';
import { PLAYERS, STEPS, average, createGame, currentTurn, giveHint, guess, isOver, move, phase, reveal, setTarget,
  stay, summary, turnCount, waiting } from '../rules/gauge.js';
import { createDraw } from '../draw.js';
import { face, prop, FACE_NAMES } from '../art/base.js';
import { drumArt } from '../art/parts.js';
import { lobbyText } from './lobby.js';
import { carry } from './paused.js';
import { receiveText } from './handover.js';
import { openSheet } from './sheet.js';
import { keepAwake } from './awake.js';

const MIDDLE = STEPS / 2;
const FAR = 5; // steps: the guesses are split, or a guess is the lost compass

/**
 * The scales of one game, first those this phone has not shown yet; the romance bank only with its flag.
 * @returns {{ scales: Record<string, number[]>, mark: (scale: { kind: string, id: number }) => void }}
 *   `scales` as createGame takes them; `mark` when a scale reaches the screen
 */
export function dealScales(pack, count, { flags = {}, storage, seed } = {}) {
  const draw = createDraw({
    pack, buckets: Object.keys(pack.buckets), romance: flags.v2PlayRomance === true,
    ...(storage && { storage }), ...(seed !== undefined && { seed }),
  });
  const scales = {};
  for (const { bucket, n } of draw.pick(count)) (scales[bucket] ??= []).push(n);
  return { scales, mark: ({ kind, id }) => draw.mark({ bucket: kind, n: id }) };
}

const at = (transform, body) => `<g transform="${transform}">${body}</g>`;
const svg = (width, height, body, attrs = 'aria-hidden="true"') =>
  `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" ${attrs}>${body}</svg>`;
const faceName = seat => FACE_NAMES[seat % FACE_NAMES.length];
const hop = seat => `<g class="hop" style="--d:-${(seat * 0.43 % 2).toFixed(2)}s">${face(faceName(seat), { width: 54 })}</g>`;
const x = step => Math.round((24 + 27.2 * step) * 10) / 10;
const line = (d, color, width) => `<path d="${d}" fill="none" stroke="var(--${color})" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const bar = (top, left = 8, width = 304, height = 26) => {
  const r = height / 2, half = width / 2 - r;
  return `<rect x="${left}" y="${top}" width="${width}" height="${height}" rx="${r}" fill="var(--b-c)"/>`
    + `<path d="M${left + width / 2} ${top}h${half}a${r} ${r} 0 0 1 0 ${height}H${left + width / 2}Z" fill="var(--a-c)"/>`;
};

/** Pins on the same or the next step stand one level higher than each other. */
function levels(pins) {
  const taken = [];
  return [...pins].sort((a, b) => a.step - b.step).map(pin => {
    let level = 0;
    while (taken.some(t => t.level === level && Math.abs(t.step - pin.step) <= 1)) level++;
    const placed = { ...pin, level };
    taken.push(placed);
    return placed;
  });
}

/* The scale. pins: [{ who: 'own'|'guess', seat, step }]; main: { seat, step } only once it is opened. */
function scaleArt({ pins = [], main = null, avg = null, label, avgLabel = '', says = '' }) {
  const placed = levels(pins);
  const top = Math.max(91, 43 + 40 * Math.max(0, ...placed.map(p => p.level)));
  const height = top + (main ? 101 : 59);
  let body = bar(top);
  if (main) {
    const fills = ['primary', 'mascot-heart-cheek', 'illus-rose-light'];
    for (let step = 0; step <= STEPS; step++) {
      const off = Math.abs(step - main.step);
      if (off > 2) continue;
      body += `<rect x="${x(step) - 13.6}" y="${top}" width="27.2" height="26" fill="var(--${fills[off]})"/>`
        + `<text x="${x(step)}" y="${top + 18}" font-size="14" font-weight="700" text-anchor="middle" fill="var(--${off ? 'text' : 'surface'})">${3 - off}</text>`;
    }
  }
  /* The dots stay on the opened scale too, wherever the score zones do not cover them. */
  for (let step = 0; step <= STEPS; step++) {
    if (main && Math.abs(step - main.step) <= 2) continue;
    body += `<circle cx="${x(step)}" cy="${top + 13}" r="${step === 0 || step === STEPS ? 5 : 3}" fill="var(--surface)"/>`;
  }
  for (const pin of placed) {
    const lift = 40 * pin.level;
    body += `<g data-pin="${pin.who}" data-step="${pin.step}">${line(`M${x(pin.step)} ${top + 4}V${top - 10 - lift}`, 'mascot-moon-ink', 3)}`
      + `${at(`translate(${x(pin.step) - 19.98} ${top - 42.5 - lift}) scale(.74)`, hop(pin.seat))}</g>`;
  }
  if (main) {
    body += `<g data-pin="main" data-step="${main.step}">${line(`M${x(main.step)} ${top + 23}v14`, 'primary', 5)}`
      + `<g class="slide">${at(`translate(${x(main.step) - 30} ${top + 33}) scale(1.1)`, face(faceName(main.seat), { width: 54 }))}</g></g>`;
  }
  if (avg !== null) {
    body += `<path d="M${x(avg)} ${top + 29}l8 13h-16Z" fill="var(--mascot-moon-ink)"/>`
      + `<text x="${x(avg)}" y="${top + 57}" font-size="13" font-weight="600" text-anchor="middle" fill="var(--muted)">${avgLabel}</text>`;
  }
  /* The one pin being moved, or the opened place, is told by its number. No live role: a place is private. */
  const told = main ?? (pins.length === 1 && pins[0].who === 'own' ? pins[0] : null);
  /* `says` carries player names, so it is escaped for the attribute. */
  const spoken = says ? says.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
    : told ? `${label} ${told.step + 1}/${STEPS + 1}` : label;
  return svg(320, height, body, `role="img" aria-label="${spoken}"`);
}

const HEART = '<path class="beat" d="M0 10C-14 1-12-9-6-9-3-9 0-7 0-4 0-7 3-9 6-9 12-9 14 1 0 10Z" fill="var(--mascot-heart-cheek)"/>';
const QUESTION = line('M-7 -5q0-8 7-8t7 7q0 5-7 8v4', 'mascot-moon-ink', 4) + '<circle cy="13" r="2.600" fill="var(--mascot-moon-ink)"/>';

/* Frames 106 and 107. */
const introArt = svg(300, 200, bar(128, 16, 268, 30)
  + Array.from({ length: 9 }, (_, i) => `<circle cx="${34 + 29 * i}" cy="143" r="${i % 4 ? 3.5 : 6}" fill="var(--surface)"/>`).join('')
  + line('M208 136V96M92 136V92M150 136V74', 'mascot-moon-ink', 4)
  + [[60, 36, 1.2, 'mv', 'heart'], [176, 40, 1.2, 'mv', 'block'], [108, 2, 1.55, 'hop', 'cloud']]
    .map(([left, top, size, motion, name]) => at(`translate(${left} ${top}) scale(${size})`, `<g class="${motion}">${face(name, { width: 54 })}</g>`)).join('')
  + at('translate(262 48) scale(1.6)', HEART)
  + at('translate(34 50) scale(1.3)', `<g class="wig">${QUESTION}</g>`));

const icon = (body, size = 34) => `<svg viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">${body}</svg>`;
const DUMBBELL = line('M12 25h24', 'mascot-moon-ink', 5) + line('M11 16v18M37 16v18', 'illus-number-mark', 7)
  + line('M4 21v8M44 21v8', 'mascot-block-body', 5);
const FEET = '<g fill="var(--mascot-cloud-ink)"><ellipse cx="16" cy="29" rx="6" ry="9" transform="rotate(-10 16 29)"/><ellipse cx="17" cy="42" rx="4" ry="3.5"/>'
  + '<ellipse cx="32" cy="13" rx="6" ry="9" transform="rotate(10 32 13)"/><ellipse cx="31" cy="26" rx="4" ry="3.5"/></g>';
const HOW_ICONS = [
  icon(line('M15 22v-6q0-9 9-9t9 9v6', 'mascot-moon-ink', 4) + '<rect x="9" y="21" width="30" height="22" rx="6" fill="var(--wood)"/>'
    + line('M24 29v5', 'mascot-sun-ink', 4)),
  icon(bar(27, 3, 42, 12) + '<path d="M30 32V18" stroke="var(--mascot-moon-ink)" stroke-width="3"/><circle cx="30" cy="13" r="8" fill="var(--mascot-heart-body)"/>'
    + '<g class="eye"><circle cx="27" cy="12" r="1.2" fill="var(--mascot-heart-ink)"/><circle cx="33" cy="12" r="1.2" fill="var(--mascot-heart-ink)"/></g>'),
  icon('<path d="M34 20q0-13-12-13T10 20q0 7 4 11t4 7q1 5 6 4 4-1 5-6t4-8q1-4 1-8Z" fill="var(--mascot-sun-body)"/>'
    + line('M16 20q0-7 6-7t6 7q0 4-4 6', 'mascot-sun-ink', 2.5) + line('M39 11q5 8 0 17', 'primary', 3)),
  icon(DUMBBELL),
];

/* Frame 111: the clue. */
const GLASS = '<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">'
  + '<circle cx="13" cy="13" r="8.500" fill="var(--surface)" stroke="var(--wood-dark)" stroke-width="3.500"/>'
  + '<path d="m20 20 8 8" stroke="var(--wood-dark)" stroke-width="5" stroke-linecap="round"/></svg>';

/* Frame 114: under a spotlight. */
const lostArt = seat => svg(280, 200, '<path class="flick" d="M112 0h56l70 176H42Z" fill="var(--wood)" opacity=".28"/>'
  + '<ellipse cx="140" cy="178" rx="98" ry="16" fill="var(--wood)" opacity=".5"/>'
  + at('translate(83 66) scale(2.1)', hop(seat)));

/* Frame 117: a heart when scale and compatibility agree, the two bars when they do not. */
const pairArt = (a, b, agree) => svg(280, 150,
  at('translate(22 38) scale(1.75) rotate(-5 27 27)', face(faceName(a), { width: 54 }))
  + at('translate(164 38) scale(1.75) rotate(5 27 27)', face(faceName(b), { width: 54 }))
  + (agree ? at('translate(140 42) scale(2.1)', HEART) : `<g class="beat">${line('M128 28h24M128 42h24', 'primary', 6)}</g>`));

/**
 * @param {object} options
 * @param {object} options.shell mounted play shell
 * @param {object} options.pack loaded gauge pack
 * @param {object} options.parts loaded parts pack (turn words)
 * @param {{ name: string }[]} options.players 2 to 8 (one phone)
 * @param {number[]} [options.order] seat order as player indexes (lobby setup.order)
 * @param {{ v2PlayRomance?: boolean }} [options.flags]
 * @param {object} [options.ending] the shared ending (job A6), all optional:
 *   best(index) = the compatibility partner of that player (frames 117, 118);
 *   cards = number of cards (dots), or cards(index); onNext(index, showSummary, showAgain) shows the other cards;
 *   paint(box, index, redo) adds the shared blocks to frame 118.
 * @param {() => void} [options.onBack] back on frame 106; without it the shell closes
 * @param {() => void} [options.onOtherGame]
 * @param {() => void} [options.onDecide] opens the together game from frame 118; without it onOtherGame is offered
 */
export function openGauge({ shell, pack, parts, players, order = null, flags = {}, ending = {},
  onBack = null, onDecide = null, onOtherGame, earlier = null, random = Math.random, storage, seed, doc = document }) {
  const words = { ...pack.ui.label, ...pack.ui.sentence };
  const t = (key, vars = {}) => {
    if (!Object.hasOwn(words, key)) throw new Error(`play gauge: no text "${key}"`);
    return words[key].replace(/\{(\w+)\}/g, (_, name) => String(vars[name]));
  };
  const part = lobbyText(parts);
  const seats = order ? [...order] : players.map((_, index) => index);
  const name = seat => players[seat].name;
  const item = scale => pack.buckets[scale.kind].items.find(entry => entry.n === scale.id);
  let state = null, deal = null;

  useSheet('play-gauge.css', doc);
  keepAwake(shell, doc);

  const el = (tag, className = '', text = '') => {
    const node = doc.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const drawn = (tag, className, art) => { const node = el(tag, className); node.innerHTML = art; return node; };
  const add = (parent, ...children) => { children.forEach(child => parent.appendChild(child)); return parent; };
  const labelled = (node, label) => { node.setAttribute('role', 'img'); node.setAttribute('aria-label', label); return node; };
  const head = (text, sub) => {
    const box = add(el('div', 'h'), el('h3', '', text));
    if (sub) add(box, el('p', '', sub));
    return box;
  };
  /** A button that works only while its own screen is up. */
  const button = (screen, className, text, fn) => {
    const node = el('button', className, text);
    node.type = 'button';
    node.addEventListener('click', () => { if (shell.current === screen && !node.disabled) fn(); });
    return node;
  };
  let resume = null, over = false;
  const held = carry(earlier, () => (resume && !over ? resume : null));
  /** Back from a screen without its own `back`: the start page, which then offers this same screen again. */
  function show(options) {
    const { title = t('title'), tag = null, night = false, paint, back = () => { resume = () => show(options); showStart(); } } = options;
    shell.show({ title, tag, night, onBack: back, paint });
  }
  const countTag = () => shell.countTag(players.length, t('count', { n: players.length }));
  const faceSpan = (seat, width) => drawn('span', '', face(faceName(seat), { width }));
  const ends = scale => {
    const [left, right] = item(scale).options;
    return add(el('div', 'ends'), el('b', '', left), el('b', '', right));
  };
  const art = (options, extra = '') => drawn('div', `art${extra}`, scaleArt({ label: t('scale'), avgLabel: t('average'), ...options }));
  const guessPins = pins => Object.entries(pins).map(([seat, step]) => ({ who: 'guess', seat: Number(seat), step }));
  const others = () => seats.filter(seat => seat !== currentTurn(state).main);

  function showStart() {
    if (held.moved()) return;
    const again = held.paused();
    show({
      tag: countTag(), back: onBack,
      paint(body, foot, screen) {
        body.className = 'body body--mid gauge-game';
        add(body, drawn('div', 'art', introArt), head(t('start.head'), t('start.sub')));
        const how = button(screen, 'quiet', t('how.button'), () => {
          const list = el('ul', 'gg-how');
          ['how.hide', 'how.guess', 'how.hint', 'how.double'].forEach((key, i) =>
            add(list, add(el('li'), drawn('span', '', HOW_ICONS[i]), el('span', '', t(key)))));
          openSheet({ shell, doc, body, opener: how, title: t('how'), content: [list], done: t('how.done') });
        });
        add(foot, button(screen, 'btn', t('start.button'), () => {
          deal = dealScales(pack, turnCount(seats.length), { flags, storage, seed });
          over = false;
          held.forget();
          state = createGame({ players: seats, scales: deal.scales }, random);
          showHide();
        }), ...(again ? [button(screen, 'quiet', part('resume'), again)] : []), how);
      },
    });
  }

  /** Header tag: whose screen it is, and which of how many. */
  function turnTag(seat) {
    const turn = currentTurn(state);
    let key = 'turn.label', n, total;
    if (seat !== turn.main) {
      n = others().indexOf(seat) + 1;
      total = others().length; // mock frames 109/111: guessers are counted among guessers
    } else {
      n = turn.number;
      total = turn.total;
      if (total !== players.length) key = 'turn.rounds';
    }
    const tag = el('span', 'tag tag--who');
    tag.setAttribute('role', 'img');
    tag.setAttribute('aria-label', t(key, { name: name(seat), n, total }));
    return add(tag, faceSpan(seat, 24), el('span', '', `${n} / ${total}`));
  }

  /** Pass the phone before every private screen; then `next` paints it. */
  function hand(seat, next) {
    show({
      tag: turnTag(seat),
      paint(body, foot, screen) {
        body.className = 'body body--mid';
        add(body, drawn('div', 'art m-hide', prop('handover')), head(part('turn.head', { name: name(seat) }), part('turn.give')));
        add(foot, button(screen, 'btn', receiveText(part, name(seat)), () => next(seat)));
      },
    });
  }

  const showHide = () => hand(currentTurn(state).main, showPlaceMain);
  const showNextGuess = () => hand(waiting(state)[0], showGuess);
  const showNextMove = () => hand(waiting(state)[0], showChoice);

  /* A pin the player moves between min and max: arrow keys, the two round buttons, or a tap on the scale. */
  function mover(screen, body, { seat, from, min = 0, max = STEPS, avg = null, onChange = () => {} }) {
    let step = from;
    const picture = art({ pins: [{ who: 'own', seat, step }], avg });
    for (const [key, value] of [['role', 'slider'], ['tabindex', '0'], ['aria-label', t('scale')], ['aria-valuemin', min], ['aria-valuemax', max]]) picture.setAttribute(key, value);
    const speak = () => ['aria-valuenow', 'aria-valuetext'].forEach(key => picture.setAttribute(key, step));
    speak();
    const set = next => {
      if (shell.current !== screen) return;
      step = Math.min(max, Math.max(min, next));
      picture.innerHTML = scaleArt({ pins: [{ who: 'own', seat, step }], avg, label: t('scale'), avgLabel: t('average') });
      speak();
      onChange(step);
    };
    picture.addEventListener('click', event => {
      const box = picture.querySelector('svg')?.getBoundingClientRect?.();
      if (box?.width) set(Math.round(((event.clientX - box.left) / box.width * 320 - 24) / 27.2));
    });
    const onKey = event => {
      const onSlider = event.target === picture; // up and down only there, so the page still scrolls
      const way = event.key === 'ArrowLeft' || (onSlider && event.key === 'ArrowDown') ? -1
        : event.key === 'ArrowRight' || (onSlider && event.key === 'ArrowUp') ? 1 : 0;
      if (!way) return;
      event.preventDefault();
      set(step + way);
    };
    doc.addEventListener('keydown', onKey);
    screen.onCleanup(() => doc.removeEventListener('keydown', onKey));
    const arrow = (way, key, text) => {
      const node = button(screen, '', text, () => set(step + way));
      node.setAttribute('aria-label', t(key));
      return node;
    };
    add(body, picture, add(el('div', 'move'), arrow(-1, 'pin.left', '←'), el('b', '', t('pin.tap')), arrow(1, 'pin.right', '→')));
    return () => step;
  }

  /* Frame 108: only the main player looks. */
  function showPlaceMain(seat) {
    const turn = currentTurn(state);
    deal.mark(turn.scale);
    show({
      tag: turnTag(seat), back: showHide,
      paint(body, foot, screen) {
        coverOnHide(doc, shell, screen, showHide);
        body.className = 'body body--mid';
        add(body, head(t('hide.head', { name: name(seat) }), t('hide.sub')), ends(turn.scale));
        const value = mover(screen, body, { seat, from: MIDDLE });
        body.className += ' gg-peek';
        add(foot, button(screen, 'btn', t('hide.button'), () => {
          state = setTarget(state, value());
          showNextGuess();
        }));
      },
    });
  }

  /* Frame 109. */
  function showGuess(seat) {
    const turn = currentTurn(state);
    show({
      tag: turnTag(seat), back: () => hand(seat, showGuess),
      paint(body, foot, screen) {
        coverOnHide(doc, shell, screen, () => hand(seat, showGuess));
        body.className = 'body body--mid';
        add(body, drawn('div', 'art m-hide', face(faceName(turn.main), { width: 84 })),
          head(t('guess.head', { name: name(turn.main) }), item(turn.scale).text), ends(turn.scale));
        const value = mover(screen, body, { seat, from: MIDDLE });
        add(foot, button(screen, 'btn', t('guess.button'), () => {
          state = guess(state, seat, value());
          if (phase(state) === 'guess') showNextGuess();
          else hand(turn.main, showHint);
        }));
      },
    });
  }

  /* Frame 110: the main player can press only the true side. */
  function showHint(seat) {
    const turn = currentTurn(state), steps = Object.values(state.pins), avg = average(state);
    const { hint } = giveHint(state);
    show({
      tag: turnTag(seat), back: () => hand(seat, showHint),
      paint(body, foot, screen) {
        body.className = 'body body--mid';
        const split = Math.max(...steps) - Math.min(...steps) >= FAR;
        add(body, head(t(split ? 'split.head' : 'close.head'), t('hint.sub', { name: name(seat) })), ends(turn.scale),
          art({ pins: guessPins(state.pins), avg }));
        const row = el('div', 'lr');
        const side = (way, arrow) => {
          const node = button(screen, '', '', () => {
            state = giveHint(state);
            showNextMove();
          });
          const mark = el('i', '', arrow), label = el('span', '', t(`hint.${way}`));
          add(node, ...(way === 'right' ? [label, mark] : [mark, label]));
          node.disabled = way !== hint;
          node.setAttribute('aria-pressed', String(way === hint));
          return node;
        };
        add(row, ...(hint === 'middle' ? [side('middle', '•')] : [side('left', '←'), side('right', '→')]));
        add(body, row);
      },
    });
  }

  function answered() {
    if (phase(state) === 'move') showNextMove();
    else showDrum();
  }

  /* Frame 111. */
  function showChoice(seat) {
    const turn = currentTurn(state), from = state.pins[seat], { hint, average: avg } = state;
    const room = (hint === 'left' && from > 0) || (hint === 'right' && from < STEPS);
    show({
      tag: turnTag(seat), back: () => hand(seat, showChoice),
      paint(body, foot, screen) {
        const clue = add(el('div', 'clue gg-clue'), drawn('span', '', GLASS),
          el('p', '', t(`clue.${hint}`, { name: name(turn.main) })));
        add(body, clue, ends(turn.scale), art({ pins: guessPins(state.pins), avg }));
        const tile = (mark, key, fn) => {
          const node = button(screen, 'tile', '', fn);
          add(node, drawn('span', '', mark), el('b', '', t(key)));
          return node;
        };
        const go = tile(icon(FEET, 84), 'move.button', () => showMove(seat));
        go.disabled = !room;
        add(body, add(el('div', 'two gg-two'), go, tile(icon(DUMBBELL, 84), 'stay.button', () => {
          state = stay(state, seat);
          answered();
        })), add(el('div', 'h'), el('p', '', t('stay.head'))));
      },
    });
  }

  /* Moving: at least one step, only the hinted way. */
  function showMove(seat) {
    const turn = currentTurn(state), from = state.pins[seat], { hint, average: avg } = state;
    show({
      tag: turnTag(seat), back: () => showChoice(seat),
      paint(body, foot, screen) {
        add(body, head(t(`clue.${hint}`, { name: name(turn.main) }), item(turn.scale).text), ends(turn.scale));
        const send = button(screen, 'btn', t('moved.button'), () => {
          state = move(state, seat, value());
          answered();
        });
        send.disabled = true;
        const value = mover(screen, body, {
          seat, from, avg,
          min: hint === 'left' ? 0 : from, max: hint === 'right' ? STEPS : from,
          onChange: step => { send.disabled = step === from; },
        });
        add(foot, send);
      },
    });
  }

  /* Frame 112. */
  function showDrum() {
    const { main } = currentTurn(state);
    show({
      night: true,
      paint(body, foot, screen) {
        body.className = 'body body--mid';
        add(body, labelled(drawn('div', 'art', drumArt('card')), part('drum.art')), head(t('drum.head', { name: name(main) })));
        add(foot, button(screen, 'btn', t('open.button'), () => {
          state = reveal(state);
          showReveal();
        }));
      },
    });
  }

  const lastEntry = () => state.log[state.log.length - 1];

  function tally(hot, delta) {
    const row = el('div', 'tally gg-tally');
    row.setAttribute('style', `--n:${Math.min(4, seats.length)}`);
    for (const seat of seats) {
      const cell = add(el('span', seat === hot ? 'hot' : ''), faceSpan(seat, 40), el('small', '', name(seat)),
        el('b', '', String(state.scores[seat])));
      if (delta?.[seat]) add(cell, el('em', '', `+${delta[seat]}`));
      add(row, cell);
    }
    return row;
  }

  /* No one is highlighted when no one gained. */
  const topGain = entry => seats.reduce((best, seat) => (entry.points[seat] > (entry.points[best] ?? 0) ? seat : best), null);
  /** The opened scale says in words what it draws: the true place, then every guess. */
  const opened = (entry, extra = '') => {
    const pins = guessPins(entry.pins);
    const says = [t('opened.main', { name: name(entry.main), total: STEPS + 1, n: entry.target + 1 }),
      ...pins.map(pin => t('opened.guess', { name: name(pin.seat), n: pin.step + 1 }))].join(' ');
    return art({ pins, main: { seat: entry.main, step: entry.target }, says }, extra);
  };

  /** Scores before the last turn; the winner that was last then. */
  function comeback(winner) {
    const { points } = lastEntry();
    const earlier = seats.map(seat => [seat, state.scores[seat] - points[seat]]);
    const low = Math.min(...earlier.map(([, score]) => score)), high = Math.max(...earlier.map(([, score]) => score));
    const mine = Object.fromEntries(earlier)[winner];
    return { turned: mine < high, fromLow: mine === low && low < high, shared: earlier.filter(([, s]) => s === low).length > 1 };
  }

  /* Frames 113 and 116. */
  function showReveal() {
    const entry = lastEntry(), final = isOver(state), hot = topGain(entry);
    const guessers = seats.filter(seat => seat !== entry.main);
    const off = seat => Math.abs(entry.pins[seat] - entry.target);
    const closest = [...guessers].sort((a, b) => off(a) - off(b))[0];
    const held = guessers.find(seat => entry.held.includes(seat) && off(seat) <= 2);
    let title = t('reveal.head');
    let sub = held !== undefined ? t('reveal.held', { name: name(held) })
      : off(closest) <= 2 ? t('reveal.near', { name: name(closest) }) : t('reveal.far');
    if (final) {
      const { winners } = summary(state);
      const [winner] = winners;
      if (winners.length > 1) title = t('final.tie', { n: winners.length });
      else {
        const past = comeback(winner);
        const exact = winner !== entry.main && off(winner) === 0;
        title = t(exact && past.turned ? 'final.exact' : past.turned ? 'final.turned' : 'final.kept', { name: name(winner) });
        if (past.fromLow) sub = t(past.shared ? 'final.comeback' : 'final.low');
      }
    }
    const lost = !final && guessers.filter(seat => off(seat) >= FAR).sort((a, b) => off(b) - off(a))[0];
    const onward = () => (currentTurn(state).last ? showLast() : showHide());
    show({
      tag: countTag(),
      paint(body, foot, screen) {
        body.className = 'body body--mid';
        const turn = { kind: entry.scale.kind, id: entry.scale.id };
        add(body, head(title, sub), ends(turn), opened(entry), tally(hot, entry.points));
        const label = final ? t('final.button') : t('next.button', { name: name(currentTurn(state).main) });
        add(foot, button(screen, 'btn', label, () => {
          if (final) showPair();
          else if (typeof lost === 'number') showLost(lost, entry.main, onward);
          else onward();
        }));
      },
    });
  }

  /* Frame 114. */
  function showLost(seat, main, onward) {
    show({
      tag: countTag(), back: showReveal,
      paint(body, foot, screen) {
        body.className = 'body body--mid';
        add(body, drawn('div', 'art gg-shut', lostArt(seat)), head(t('lost.head', { name: name(seat) }), t('lost.sub', { name: name(main) })));
        add(foot, button(screen, 'btn', t('lost.button'), onward));
      },
    });
  }

  /* Frame 115: the leader is marked; a shared first place marks nobody. */
  function showLast() {
    const turn = currentTurn(state);
    const top = Math.max(...seats.map(seat => state.scores[seat]));
    const ahead = seats.filter(seat => state.scores[seat] === top);
    const leader = ahead.length === 1 ? ahead[0] : null;
    show({
      tag: countTag(), back: showReveal,
      paint(body, foot, screen) {
        body.className = 'body body--mid';
        add(body, drawn('div', 'art gg-peek', face(faceName(turn.main), { width: 96 })),
          head(t('last.head'), t('last.sub', { name: name(turn.main) })), ends(turn.scale), tally(leader, null));
        add(foot, button(screen, 'btn', t('last.button'), showHide));
      },
    });
  }

  /** The closest guesser of a player by the scale, and the partner the compatibility names. */
  function partners(seat) {
    const { best } = summary(state).byPlayer[seat];
    const match = ending.best?.(seat) ?? null;
    const agree = match === null || best.includes(match);
    // In a tie the scale names the compatibility partner too, so the two never contradict each other.
    return { scale: best.includes(match) ? match : best[0], match, agree };
  }

  /* Frame 117. */
  function showPair() {
    const main = seats[0];
    const { scale, match, agree } = partners(main);
    const shown = match !== null && agree ? match : scale;
    const title = match === null ? t('pair.scale', { name: name(shown) })
      : agree ? t('pair.agree', { name: name(shown) }) : t('pair.differ');
    const done = () => showSummary(main);
    const cards = typeof ending.cards === 'function' ? ending.cards(main) : ending.cards;
    show({
      title: t('pair.title', { name: name(main) }), back: showReveal,
      paint(body, foot, screen) {
        body.className = 'body body--mid';
        add(body, drawn('div', 'art gg-pair', pairArt(main, shown, match !== null && agree)), head(title,
          t(match !== null && !agree ? 'pair.sub' : 'pair.sub.named', { name: name(shown), main: name(main) })));
        if (cards > 1) {
          const dots = labelled(el('div', 'dots'), t('dots.label', { total: cards, n: 1 }));
          add(dots, ...Array.from({ length: cards }, (_, i) => el('i', i ? '' : 'on')));
          add(body, dots);
        }
        add(foot, button(screen, 'btn', t('pair.button'), () => (ending.onNext ? ending.onNext(main, done, showPair) : done())));
      },
    });
  }

  /* Frame 118. */
  function showSummary(selected) {
    over = true;
    const result = summary(state), { scale, match, agree } = partners(selected);
    const shown = match !== null && agree ? match : scale;
    const own = state.log.filter(entry => entry.main === selected);
    const entry = own[own.length - 1];
    show({
      title: t('sum.title'),
      tag: countTag(), back: showPair,
      paint(body, foot, screen) {
        const page = el('div', 'sum');
        const whos = el('div', 'whos');
        for (const seat of seats) {
          const who = button(screen, '', '', () => showSummary(seat));
          who.setAttribute('aria-pressed', String(seat === selected));
          who.setAttribute('aria-label', t('sum.who', { name: name(seat) }));
          add(who, faceSpan(seat, 34), el('span', '', name(seat)));
          add(whos, who);
        }
        const exact = own.every(turn => turn.pins[shown] === turn.target);
        const shead = add(el('div', 'shead gg-hero'), faceSpan(selected, 72),
          add(el('div'), el('h3', '', t(agree ? 'sum.knows' : 'sum.knew', { main: name(selected), name: name(scale) })),
            el('p', '', agree ? t(exact ? 'sum.exact' : 'sum.close') : t('sum.said', { name: name(match) }))));

        const boxTitle = (mark, text) => add(el('h4'), drawn('span', '', mark), el('span', '', text));
        const bars = el('div', 'bars gg-bars');
        const most = Math.max(1, ...seats.map(seat => result.scores[seat]));
        for (const seat of result.ranking) {
          const fill = el('i');
          fill.setAttribute('style', `--w:${Math.round((result.scores[seat] / most) * 100)}%`);
          add(bars, add(el('div'), faceSpan(seat, 34), el('b', '', name(seat)), fill,
            el('em', '', t('points', { n: result.scores[seat] }))));
        }
        add(page, whos, shead, add(el('section', 'box'),
          boxTitle(prop('mindGauge', { width: 42, height: 32 }), t('sum.mine', { name: name(selected) })),
          ends(entry.scale), opened(entry), el('h5', '', t('sum.score')), bars));
        if (match !== null) {
          const side = (key, seat) => add(el('span'), faceSpan(seat, 54), el('small', '', t(key)), el('b', '', t('sum.person', { name: name(seat) })));
          add(page, add(el('section', 'box'), boxTitle(prop('moodLove', { width: 30, height: 30 }), t('sum.both')),
            add(el('div', 'duo'), side('sum.scale.small', scale), side('sum.pair.small', match)),
            el('p', 'say', t(agree ? 'sum.agree' : 'sum.differ'))));
        }
        const { best, worst } = result.byPlayer[selected];
        // When every guess was as far as the closest one, nobody was the farthest.
        // Every sentence about two people is a kind one, so it always differs from the farthest pin.
        const far = { seats: worst.filter(seat => !best.includes(seat)), text: `${t('pair.differ')}.` };
        ending.paint?.(page, selected, () => showSummary(selected), { seats: best, text: t('sum.best.note'), far });
        add(body, page);
        add(foot, button(screen, 'btn', t('sum.again'), fresh),
          onDecide ? button(screen, 'quiet', t('sum.decide'), onDecide)
            : button(screen, 'quiet', t('sum.other'), () => (onOtherGame ? onOtherGame() : shell.exit())));
      },
    });
  }

  if (players.length < PLAYERS.min || players.length > PLAYERS.max) throw new RangeError('play gauge: 2 to 8 players');
  /* From outside and from "once more" it is a new game. */
  function fresh() { resume = null; showStart(); }
  /** Opened again from the list: true when a paused game was still here. A finished one is not offered. */
  function reopen() {
    if (!held.paused()) return false;
    showStart();
    return true;
  }

  showStart();
  return { showStart: fresh, reopen, handOff: held.handOff };
}
