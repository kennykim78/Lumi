/* One-card guessing screens, frames 92-105 of the approved mockup, with one phone passed around.
 * Memory only. All words come from content/ko/_play/nunchi.json and parts.json.
 * A chosen card stays in the rules state: nothing paints it until the cards are turned. */
import { useSheet } from '../shell.js';
import { coverOnHide } from './hold.js';
import { CARDS, createGame, currentRound, isOver, play, reveal, summary, waiting } from '../rules/nunchi.js';
import { face, prop, FACE_NAMES } from '../art/base.js';
import { lobbyText } from './lobby.js';
import { carry } from './paused.js';
import { receiveText } from './handover.js';
import { openSheet } from './sheet.js';
import { showFlip, playsRow } from './flip.js';
import { keepAwake } from './awake.js';

/* Chances of a dark cloud per prize and of each changed rule per round. */
export const DEFAULT_MIX = Object.freeze({ cloud: 0.2, reverse: 0.15, double: 0.15 });

const at = (transform, body) => `<g transform="${transform}">${body}</g>`;
const svg = (width, height, body, attrs = 'aria-hidden="true"') =>
  `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" ${attrs}>${body}</svg>`;
const faceName = seat => FACE_NAMES[seat % FACE_NAMES.length];
const faceAt = (transform, seat, size = 54) => at(transform, face(faceName(seat), { width: size }));

const COLORS = [['a-c', 'a-i'], ['b-c', 'b-i'], ['c-c', 'c-i'], ['d-t2', 'd-i']];
function cardShape(n) {
  const [color, ink] = COLORS[(n - 1) % COLORS.length];
  return `<rect x="-26" y="-36" width="52" height="72" rx="10" fill="var(--surface)" stroke="var(--${color})" stroke-width="4"/>`
    + `<circle r="19" fill="var(--${color})"/>`
    + `<text y="10" font-size="29" font-weight="700" text-anchor="middle" fill="var(--${ink})">${n}</text>`
    + `<circle cx="-18" cy="-28" r="2.500" fill="var(--${color})"/><circle cx="18" cy="28" r="2.500" fill="var(--${color})"/>`;
}
const cardArt = (n, width, height) => `<svg viewBox="0 0 60 80" width="${width}" height="${height}" data-card="${n}" aria-hidden="true">`
  + `${at('translate(30 40)', cardShape(n))}</svg>`;

const STAR_PATH = 'm0-20 6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2Z';
const STAR = `<path d="${STAR_PATH}" fill="var(--wood)" stroke="var(--wood-dark)" stroke-width="2.500" stroke-linejoin="round"/>`
  + '<g class="eye"><circle cx="-4.5" cy="-1" r="1.7" fill="var(--mascot-sun-ink)"/><circle cx="4.5" cy="-1" r="1.7" fill="var(--mascot-sun-ink)"/></g>'
  + '<path d="M-2.5 4q2.5 5 5 0" fill="none" stroke="var(--mascot-sun-ink)" stroke-width="2" stroke-linecap="round"/>';
const CLOUD = '<path d="M-34 22q-16 0-15-14 1-11 13-11 2-19 21-19 14 0 19 12 5-6 14-4 11 2 11 13 12 1 12 12 0 11-13 11Z" fill="var(--mascot-moon-ink)"/>'
  + '<g class="eye"><circle cx="-11" cy="4" r="2.5" fill="var(--surface)"/><circle cx="7" cy="4" r="2.5" fill="var(--surface)"/></g>'
  + '<path fill="none" stroke="var(--surface)" stroke-width="2.5" stroke-linecap="round" d="M-7 16q5-5 10 0"/>';
const RAIN = '<path fill="none" stroke="var(--illus-number-mark)" stroke-width="4" stroke-linecap="round" d="M-24 28l-5 12M0 30l-5 13M24 28l-5 12"/>';

/* Frames 92 and 93. */
const introArt = svg(300, 190,
  at('translate(72 92) rotate(-14) scale(1.5)', `<g class="mv">${cardShape(3)}</g>`)
  + at('translate(228 92) rotate(14) scale(1.5)', `<g class="mv" style="--d:-1.3s">${cardShape(8)}</g>`)
  + at('translate(150 78) scale(1.7)', `<g class="mv" style="--d:-2.6s">${cardShape(8)}</g>`)
  + [[28, 'cat'], [121, 'cloud'], [212, 'bear']]
    .map(([x, name]) => at(`translate(${x} 126) scale(1.15)`, `<g class="hop">${face(name, { width: 54 })}</g>`)).join(''));

const icon = body => `<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true">${body}</svg>`;
const HOW_ICONS = [
  icon(at('rotate(-12 18 24)', '<rect x="5" y="7" width="24" height="34" rx="5" fill="var(--surface)" stroke="var(--b-c)" stroke-width="3"/>')
    + at('rotate(10 30 24)', '<rect x="19" y="7" width="24" height="34" rx="5" fill="var(--surface)" stroke="var(--a-c)" stroke-width="3"/>'
      + '<text x="31" y="31" font-size="19" font-weight="700" text-anchor="middle" fill="var(--a-i)">8</text>')),
  icon(at('translate(0 10) scale(.52)', face('heart', { width: 54 })) + at('translate(20 10) scale(.52)', face('cloud', { width: 54 }))),
  icon('<path d="m24 5 6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2Z" fill="var(--wood-dark)" stroke="var(--wood-dark)" stroke-width="2" stroke-linejoin="round"/>'),
  icon('<circle cx="24" cy="26" r="17" fill="var(--surface)" stroke="var(--illus-rose-label)" stroke-width="4"/>'
    + '<path d="M24 17v9l6 4" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
    + '<path d="M9 9l5-4M39 9l-5-4" fill="none" stroke="var(--illus-rose-label)" stroke-width="4" stroke-linecap="round"/>'),
];

const badge = (transform, n, r = 25) => at(transform, `<g class="beat"><circle r="${r}" fill="var(--primary)"/>`
  + `<text y="9" font-size="25" font-weight="700" text-anchor="middle" fill="var(--surface)">${n}</text></g>`);

const BURST = 'm140 6 24 48 54-30-16 56 66 8-54 34 42 48-66-8-4 52-46-40-46 40-4-52-66 8 42-48-54-34 66-8-16-56 54 30Z';
/* Frames 96 and 98: the two cards of one number knock into each other. */
const clashArt = (n, a, b) => svg(300, 170,
  at('translate(48 -18) scale(.72)', `<path class="burst" d="${BURST}" fill="var(--wood)" stroke="var(--mascot-sun-ray)" stroke-width="6" stroke-linejoin="round"/>`)
  + at('translate(112 54) rotate(-20) scale(.95)', `<g class="shk">${cardShape(n)}</g>`)
  + at('translate(188 54) rotate(20) scale(.95)', `<g class="shk">${cardShape(n)}</g>`)
  + at('translate(14 72) scale(1.6) rotate(-12 27 27)', `<g class="shk">${face(faceName(a), { width: 54 })}</g>`)
  + at('translate(200 72) scale(1.6) rotate(12 27 27)', `<g class="shk">${face(faceName(b), { width: 54 })}</g>`));

const RAYS = 'M140 30V14M195.2 52.8 206.5 41.5M218 108h16M195.2 163.2l11.3 11.3M140 186v16M84.8 163.2 73.5 174.5M62 108H46M84.8 52.8 73.5 41.5';
/* Frame 97. */
const winArt = (seat, gain) => svg(280, 190,
  `<path class="tw" d="${RAYS}" fill="none" stroke="var(--wood)" stroke-width="6" stroke-linecap="round"/>`
  + faceAt('translate(86 56) scale(2)', seat)
  + [[60, 48, 1], [104, 24, 1.15], [150, 18, 1.3], [198, 30, 1.1], [232, 64, 1]]
    .map(([x, y, s]) => at(`translate(${x} ${y}) scale(${s})`, `<g class="hop">${STAR}</g>`)).join('')
  + badge('translate(226 142)', `+${gain}`, 28));

/* Frame 100. */
const rainArt = seat => svg(260, 190,
  faceAt('translate(82 84) scale(1.8)', seat) + at('translate(132 44) scale(1.7)', `<g class="nc-drop">${RAIN}</g><g class="mv">${CLOUD}</g>`));

/* Frame 103. */
const CONFETTI = ['primary', 'wood', 'd-i', 'mascot-cloud-body', 'mascot-sun-body'];
const crownArt = seat => svg(200, 190,
  Array.from({ length: 16 }, (_, i) => {
    const x = (35 + 47 * i) % 200, y = 10 + ((45 + 29 * i) % 90);
    return `<g class="cf" style="--d:-${(i * 0.73 % 5).toFixed(2)}s"><rect x="${x}" y="${y}" width="${i % 2 ? 7 : 10}" height="5" rx="1.500" `
      + `transform="rotate(${(5 + 37 * i) % 180} ${x} ${y})" fill="var(--${CONFETTI[i % CONFETTI.length]})"/></g>`;
  }).join('')
  + faceAt('translate(39 66) scale(2.25)', seat)
  + '<path class="crownhop" d="M66 62 60 30l22 14 18-24 18 24 22-14-6 32Z" fill="var(--wood)" stroke="var(--wood-dark)" stroke-width="4" stroke-linejoin="round"/>');

/* Frame 104. */
const pairArt = (a, b) => svg(280, 150,
  faceAt('translate(22 38) rotate(-5 47 47) scale(1.75)', a)
  + faceAt('translate(164 38) rotate(5 47 47) scale(1.75)', b)
  + '<path class="beat" d="M128 28h24M128 42h24" fill="none" stroke="var(--primary)" stroke-width="6" stroke-linecap="round"/>');

const sum = (prizes, kind) => prizes.reduce((total, p) => total + (p.kind === kind ? p.value : 0), 0);

/**
 * @param {object} options
 * @param {object} options.shell mounted play shell
 * @param {object} options.pack loaded nunchi pack
 * @param {object} options.parts loaded parts pack (turn and flip words)
 * @param {{ name: string }[]} options.players 2 to 8 (one phone)
 * @param {number[]} [options.order] seat order as player indexes (lobby setup.order)
 * @param {{ cloud: number, reverse: number, double: number }} [options.mix]
 * @param {object} [options.ending] the shared ending (job A6), all optional:
 *   pairLine(a, b) headline and pairTitle(a) header of frame 104; cards = number of cards (dots), or cards(index);
 *   onNext(index, showSummary, showAgain) shows the other cards; paint(box, index, redo) adds the shared blocks to frame 105.
 * @param {() => void} [options.onBack] back on frame 92; without it the shell closes
 * @param {() => void} [options.onOtherGame]
 * @param {() => void} [options.onDecide] opens the together game from frame 105; without it onOtherGame is offered
 */
export function openNunchi({ shell, pack, parts, players, order = null, mix = DEFAULT_MIX, ending = {},
  onBack = null, onDecide = null, onOtherGame, earlier = null, random = Math.random, doc = document }) {
  const words = { ...pack.ui.label, ...pack.ui.sentence };
  const t = (key, vars = {}) => {
    if (!Object.hasOwn(words, key)) throw new Error(`play nunchi: no text "${key}"`);
    return words[key].replace(/\{(\w+)\}/g, (_, name) => String(vars[name]));
  };
  const part = lobbyText(parts);
  const seats = order ? [...order] : players.map((_, index) => index);
  const name = seat => players[seat].name;
  /** A card number with the particle that follows it. */
  const numbered = n => ({ n, eul: t(`eul.${n}`), ro: t(`ro.${n}`), wa: t(`wa.${n}`), ga: t(`ga.${n}`) });
  const countWord = n => (Object.hasOwn(words, `count.${n}`) ? t(`count.${n}`) : String(n));
  let state = null;

  useSheet('play-nunchi.css', doc);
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
  const leave = again => () => { resume = again; showStart(); };
  function show(options) {
    const { title = t('title'), tag = null, paint, back = leave(() => show(options)) } = options;
    shell.show({ title, tag, onBack: back, paint });
  }
  const countTag = () => shell.countTag(players.length, String(players.length));
  const faceSpan = (seat, width) => drawn('span', '', face(faceName(seat), { width }));

  /* Frames 92 and 93. */
  function showStart() {
    if (held.moved()) return;
    const again = held.paused();
    show({
      tag: countTag(), back: onBack,
      paint(body, foot, screen) {
        body.className = 'body body--mid nunchi-game';
        add(body, drawn('div', 'art', introArt), head(t('start.head'), t('start.sub')));
        const how = button(screen, 'quiet', t('how.button'), () => {
          const rounds = createGame({ players: seats, phones: 'one', mix: DEFAULT_MIX }, () => 0).rounds.length;
          const lines = [t('how.pick'), t('how.clash'), t('how.win'), t('how.once', { n: countWord(rounds) })];
          const list = el('ul', 'nc-how');
          lines.forEach((line, i) => add(list, add(el('li'), drawn('span', '', HOW_ICONS[i]), el('span', '', line))));
          openSheet({ shell, doc, body, opener: how, title: t('how'), content: [list], done: t('how.done') });
        });
        add(foot, button(screen, 'btn', t('start.button'), start),
          ...(again ? [button(screen, 'quiet', part('resume'), again)] : []), how);
      },
    });
  }

  function start() {
    over = false;
    held.forget();
    state = createGame({ players: seats, phones: 'one', mix }, random);
    showTurn();
  }

  /** Header tag of a turn: whose it is, and which round. */
  function turnTag(seat) {
    const { number, total } = currentRound(state);
    const tag = el('span', 'tag tag--who');
    tag.setAttribute('aria-label', t('turn.label', { name: name(seat), n: number, total }));
    return add(tag, faceSpan(seat, 24), el('span', '', `${number} / ${total}`));
  }

  /* Pass the phone before every hand of cards, so nobody sees another hand being played.
   * There is no skip: every player has to hand in a card. */
  function showTurn() {
    const [seat] = waiting(state);
    show({
      tag: turnTag(seat),
      paint(body, foot, screen) {
        body.className = 'body body--mid';
        add(body, drawn('div', 'art m-hide', prop('handover')), head(part('turn.head', { name: name(seat) }), part('turn.give')));
        add(foot, button(screen, 'btn', receiveText(part, name(seat)), () => showDeck(seat)));
      },
    });
  }

  /** `piled` (carried or last round, frames 99 and 102): two small stars beside the big one. */
  function prizeArt(prizes, piled = false) {
    const stars = sum(prizes, 'star'), clouds = sum(prizes, 'cloud');
    const star = (x, scale) => at(`translate(${x} 72) scale(${scale})`, `<g class="hop">${STAR}</g>`);
    const cloud = (x, scale) => at(`translate(${x} 72) scale(${scale})`, `<g class="mv">${CLOUD}</g>`);
    const body = '<ellipse cx="120" cy="134" rx="84" ry="11" fill="var(--wood)" opacity=".4"/>'
      + (stars && clouds ? star(68, 2.2) + cloud(172, 1) + badge('translate(96 34)', stars, 20) + badge('translate(214 34)', clouds, 20)
        : stars ? (piled ? [46, 196].map(x => at(`translate(${x} 92) scale(1.5)`, `<g class="hop">${STAR}</g>`)).join('') : '')
          + star(120, 3.1) + badge('translate(186 34)', stars)
          : cloud(120, 1.7) + badge('translate(200 34)', clouds));
    const label = [stars && t('prize.star', { n: stars }), clouds && t('prize.cloud', { n: clouds })].filter(Boolean).join(', ');
    return { art: svg(240, 150, body), label };
  }

  function tally({ hot, delta = {} }) {
    const row = el('div', 'tally nc-tally');
    row.setAttribute('style', `--n:${seats.length > 5 ? 4 : seats.length}`); // six to eight go in two rows
    for (const seat of seats) {
      const cell = add(el('span', seat === hot ? 'hot' : ''), faceSpan(seat, 40), el('small', '', name(seat)),
        el('b', '', String(state.scores[seat])));
      if (delta[seat]) add(cell, el('em', '', delta[seat] > 0 ? `+${delta[seat]}` : String(delta[seat])));
      add(row, cell);
    }
    return row;
  }

  /* Frames 94, 99, 101 and 102. */
  function showDeck(seat) {
    const { number, total, rule, prizes } = currentRound(state);
    const last = number === total, carried = state.pot.length > 0;
    const stars = sum(prizes, 'star'), clouds = sum(prizes, 'cloud');
    let heading = t('plain.head');
    if (last) heading = stars ? t('last.head', { n: stars }) : t('last.plain.head');
    else if (carried) heading = stars ? t('pot.head', { n: stars }) : t('pot.cloud.head');
    else if (rule === 'reverse') heading = t('reverse.head');
    else if (rule === 'double') heading = t('double.head');
    const sub = [rule === 'reverse' && t('reverse.sub'), rule !== 'reverse' && clouds > 0 && t('cloud.sub'), last && t('last.sub')]
      .filter(Boolean).join(' ');
    show({
      tag: turnTag(seat), back: showTurn,
      paint(body, foot, screen) {
        coverOnHide(doc, shell, screen, showTurn);
        const { art, label } = prizeArt(prizes, carried || last);
        add(body, labelled(drawn('div', 'art nc-peek', art), label), head(heading, sub));
        if (last) add(body, tally({ hot: seat }));
        const hand = state.hands[seat];
        let picked = null;
        const choices = [];
        const send = button(screen, 'btn', t('play.button'), () => {
          state = play(state, seat, picked);
          if (waiting(state).length) showTurn();
          else showReady();
        });
        send.disabled = true;
        const box = el('div', last ? 'last nc-hand' : 'deck nc-hand');
        for (const card of last ? hand : CARDS) {
          const choice = button(screen, '', '', () => {
            picked = card;
            choices.forEach(([node, value]) => node.setAttribute('aria-pressed', String(value === card)));
            send.disabled = false;
            if (last) send.textContent = t('play.last', numbered(card));
          });
          choice.innerHTML = cardArt(card, last ? 66 : 46, last ? 88 : 61);
          choice.setAttribute('aria-label', t('card.pick', { n: card }));
          choice.setAttribute('aria-pressed', 'false');
          choice.disabled = !hand.includes(card);
          choices.push([choice, card]);
          add(box, choice);
        }
        add(body, box);
        if (carried && !last) {
          const seen = el('div', 'seen');
          for (const other of seats.filter(s => s !== seat)) {
            const who = labelled(faceSpan(other, 28), t('seen.who', { name: name(other) }));
            add(seen, add(el('span'), who, ...CARDS.filter(c => !state.hands[other].includes(c)).map(c => el('i', '', String(c)))));
          }
          add(body, seen);
        }
        add(foot, send);
      },
    });
  }

  /* Frame 95. */
  function showReady() {
    const { prizes } = currentRound(state);
    showFlip({
      shell, pack: parts, title: t('title'), tag: countTag(), art: prizeArt(prizes, state.pot.length > 0).art, count: seats.length,
      onBack: leave(showReady), doc,
      onFlip() {
        state = reveal(state);
        showResult();
      },
    });
  }

  const lastEntry = () => state.log[state.log.length - 1];

  const plays = entry => playsRow({
    players: seats.map(seat => ({ name: name(seat), art: cardArt(entry.cards[seat], 44, 59), out: entry.clashed.includes(seat) })),
    doc,
  });

  function clashSentence(clashed) {
    const names = clashed.map(name);
    if (names.length === 2) return t('clash.two', { a: names[0], b: names[1] });
    const list = names.slice(0, -1).reduceRight((rest, a) => t('clash.name', { a, rest }), names[names.length - 1]);
    return t('clash.list', { names: list });
  }

  /** One result screen: picture, words, extras and the button to what follows. */
  function resultScreen({ art, mood = 'nc-joy', title, sub, extra = [], label, next, back }) {
    show({
      tag: countTag(), back,
      paint(body, foot, screen) {
        body.className = 'body body--mid';
        add(body, drawn('div', `art ${mood}`, art), head(title, sub), ...extra);
        add(foot, button(screen, 'btn', label, next));
      },
    });
  }

  /* What leads on from the last screen of a round. */
  function forward(label) {
    const { number } = currentRound(state);
    return { label: label ?? (sum(state.pot, 'star') ? t('pot.button') : t('next.button', { nth: t(`ordinal.${number}`) })), next: showTurn };
  }

  function showResult() {
    if (isOver(state)) return showFinal();
    const entry = lastEntry();
    const clashedNumbers = [...new Set(entry.clashed.map(seat => entry.cards[seat]))];
    if (entry.clashed.length === seats.length) return showAllOut(entry, clashedNumbers[0]);
    if (!clashedNumbers.length) return showTaker(entry, []);
    const [n] = clashedNumbers;
    const pair = entry.clashed.filter(seat => entry.cards[seat] === n);
    resultScreen({
      art: clashArt(n, pair[0], pair[1]),
      mood: 'nc-shut',
      title: clashedNumbers.length > 1 ? t('clash.many') : t('clash.head', numbered(n)),
      sub: clashSentence(entry.clashed),
      extra: [plays(entry)],
      label: entry.starsTo === null ? t('clash.button.cloud') : t('clash.button'),
      next: () => showTaker(entry, [], showResult),
    });
  }

  /* Frame 98. */
  function showAllOut(entry, n) {
    const stars = sum(entry.prizes, 'star');
    resultScreen({
      art: clashArt(n, entry.clashed[0], entry.clashed[1]),
      mood: 'nc-shut',
      title: t('allOut.head'),
      sub: stars ? t('allOut.sub', { n: stars }) : t('allOut.cloud'),
      extra: [plays(entry)],
      ...forward(),
    });
  }

  /* Frame 97, then frame 100 when a cloud was taken, by another player or the same one. */
  function showTaker(entry, extra, back) {
    const { starsTo, cloudTo, delta } = entry;
    if (starsTo === null) return showCloud(entry, extra, back);
    const n = entry.cards[starsTo], gain = sum(entry.prizes, 'star');
    const key = entry.rule === 'reverse' ? 'win.reverse' : n <= 4 ? 'win.low' : 'win.high';
    const also = cloudTo !== null;
    resultScreen({
      art: winArt(starsTo, gain),
      title: t('win.head', { name: name(starsTo), n: gain }),
      sub: t(key, numbered(n)),
      extra: [tally({ hot: starsTo, delta }), ...extra],
      back,
      ...(also ? { label: t('clash.button.cloud'), next: () => showCloud(entry, [], () => showTaker(entry, extra, back)) } : forward()),
    });
  }

  /* delta is the net of the round: one player may have taken the stars too. */
  const lostToCloud = ({ starsTo, cloudTo, delta, prizes }) =>
    (cloudTo === starsTo ? sum(prizes, 'star') : 0) - (delta[cloudTo] ?? 0);

  function cloudSentence(entry) {
    const lost = lostToCloud(entry);
    return t(lost > 0 ? 'final.cloud' : 'final.cloud.none', { name: name(entry.cloudTo), k: lost });
  }

  /** Frame 103: the last line of a round in which only some cards were the same. */
  function lastClash(entry) {
    const { clashed, cards } = entry;
    if (clashed.length !== 2 || cards[clashed[0]] !== cards[clashed[1]]) return clashSentence(clashed);
    const again = state.log.slice(0, -1).some(past => clashed.every(seat => past.clashed.includes(seat))
      && past.cards[clashed[0]] === past.cards[clashed[1]]);
    return t(again ? 'final.clashAgain' : 'final.clash',
      { a: name(clashed[0]), b: name(clashed[1]), n: cards[clashed[0]] });
  }

  /* Frame 100. */
  function showCloud(entry, extra, back) {
    const { starsTo, cloudTo, delta } = entry;
    const lost = lostToCloud(entry);
    resultScreen({
      art: rainArt(cloudTo),
      mood: 'nc-shut',
      title: t('cloud.head', { name: name(cloudTo) }),
      sub: t(lost > 0 ? 'cloud.lost' : 'cloud.none', { ...numbered(entry.cards[cloudTo]), k: lost }),
      extra: [tally({ hot: cloudTo, delta }), ...extra],
      back,
      ...forward(t('cloud.button')),
    });
  }

  /** Scores as they stood before the last round. */
  const before = () => seats.map(seat => [seat, state.scores[seat] - (lastEntry().delta[seat] ?? 0)]);

  /* Frame 103. */
  function showFinal() {
    const entry = lastEntry(), { winners } = summary(state);
    const earlier = Object.fromEntries(before());
    const top = Math.max(...Object.values(earlier));
    let title = t('final.tie', { n: winners.length });
    if (winners.length === 1) {
      title = t(earlier[winners[0]] === top ? 'final.kept' : 'final.turned', { name: name(winners[0]) });
    }
    let sub = '';
    if (entry.clashed.length === seats.length) sub = t('final.allOut');
    else if (entry.clashed.length) sub = lastClash(entry); // frame 103: one sentence
    else {
      let stars = '';
      if (entry.starsTo !== null) {
        /* The card sentence has no name: it fits only when the title names the same player. */
        const n = entry.cards[entry.starsTo];
        stars = winners.length === 1 && winners[0] === entry.starsTo
          ? t(entry.rule === 'reverse' ? 'win.reverse' : n <= 4 ? 'win.low' : 'win.high', numbered(n))
          : t('win.head', { name: name(entry.starsTo), n: sum(entry.prizes, 'star') });
      }
      sub = [stars, entry.cloudTo !== null && cloudSentence(entry)].filter(Boolean).join(' ');
    }
    resultScreen({
      art: crownArt(winners[0]), title, sub,
      extra: [tally({ hot: winners[0], delta: entry.delta })],
      label: t('final.button'), next: showPair,
    });
  }

  /* Frame 104. Without a shared number there is nobody to pair: straight to the results. */
  function showPair() {
    const result = summary(state);
    const [pair] = result.topPairs;
    if (!pair) return showSummary(result.winners[0]);
    const done = () => showSummary(result.winners[0]);
    const next = () => (ending.onNext ? ending.onNext(pair.a, done, showPair) : done());
    const cards = typeof ending.cards === 'function' ? ending.cards(pair.a) : ending.cards;
    show({
      title: ending.pairTitle?.(pair.a), back: showFinal,
      paint(body, foot, screen) {
        body.className = 'body body--mid';
        const names = { a: name(pair.a), b: name(pair.b), n: countWord(pair.count) };
        add(body, drawn('div', 'art nc-joy', pairArt(pair.a, pair.b)),
          head(ending.pairLine?.(pair.a, pair.b) ?? t('pair.head'), t(pair.count > 1 ? 'pair.sub' : 'pair.once', names)));
        if (cards > 1) {
          const dots = labelled(el('div', 'dots'), t('dots.label', { total: cards, n: 1 }));
          add(dots, ...Array.from({ length: cards },(_, i) => el('i', i ? '' : 'on')));
          add(body, dots);
        }
        add(foot, button(screen, 'btn', t('pair.button'), next));
      },
    });
  }

  function summaryHead(result, selected) {
    const score = result.scores[selected];
    const rank = 1 + seats.filter(seat => result.scores[seat] > score).length;
    const vars = { name: name(selected), n: rank };
    if (rank > 1) return t('sum.rank', vars);
    return t(result.winners.length > 1 ? 'sum.tie' : 'sum.first', vars);
  }

  /* Frame 105. */
  function showSummary(selected) {
    over = true;
    const result = summary(state), record = result.byPlayer[selected];
    const earlier = before();
    const low = Math.min(...earlier.map(([, score]) => score)), high = Math.max(...earlier.map(([, score]) => score));
    const comeback = result.winners.includes(selected) && low < high && Object.fromEntries(earlier)[selected] === low;
    show({
      title: t('sum.title'), tag: countTag(), back: result.topPairs.length ? showPair : showFinal,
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
        const shead = add(el('div', 'shead nc-hero'), faceSpan(selected, 72),
          add(el('div'), el('h3', '', summaryHead(result, selected)),
            el('p', '', comeback ? t('sum.comeback') : t('sum.got', { n: result.scores[selected] }))));

        const boxTitle = text => add(el('h4', 'nc-mark'), drawn('span', '', prop('noticeCard', { width: 42, height: 32 })), el('span', '', text));
        const bars = el('div', 'bars nc-bars');
        const most = Math.max(1, ...seats.map(seat => result.scores[seat]));
        for (const seat of result.ranking) {
          const bar = el('i');
          bar.setAttribute('style', `--w:${Math.round((result.scores[seat] / most) * 100)}%`);
          add(bars, add(el('div'), faceSpan(seat, 34), el('b', '', name(seat)), bar,
            el('em', '', t('points', { n: result.scores[seat] }))));
        }
        const mine = el('div', 'mine nc-mine');
        record.cards.forEach((card, i) => add(mine,
          drawn('span', state.log[i].starsTo === selected ? 'won' : '', cardArt(card, 30, 40))));
        const box = add(el('section', 'box'), boxTitle(t('sum.stars')), bars, el('h5', '', t('sum.mine', { name: name(selected) })), mine);
        const [best] = record.best;
        if (best) {
          const lines = add(el('span'), el('small', '', t('sum.best', { name: name(selected) })),
            el('strong', '', t('sum.best.line', { ...numbered(best.card), k: best.stars })));
          add(box, add(el('ul', 'rows nc-best'), add(el('li'), drawn('span', 'pic', cardArt(best.card, 34, 45)), lines)));
        }
        add(page, whos, shead, box);
        const [pair] = result.topPairs;
        if (pair) {
          const pics = drawn('span', 'pic pic--two', face(faceName(pair.a), { width: 32 }) + face(faceName(pair.b), { width: 32 }));
          const lines = add(el('span'), el('small', '', t('sum.pair.small')),
            el('strong', '', t('sum.pair', { a: name(pair.a), b: name(pair.b) })));
          add(page, add(el('section', 'box'), add(el('h4', 'nc-mark'), drawn('span', '', HOW_ICONS[1]), el('span', '', t('sum.pair.title'))),
            add(el('ul', 'rows nc-rows'), add(el('li'), pics, lines, el('em', '', t('times', { n: pair.count }))))));
        }
        const thought = result.topPairs.flatMap(p => (p.a === selected ? [p.b] : p.b === selected ? [p.a] : []));
        ending.paint?.(page, selected, () => showSummary(selected), { seats: thought, text: t('sum.best.note') });
        add(body, page);
        add(foot, button(screen, 'btn', t('sum.again'), fresh),
          onDecide ? button(screen, 'quiet', t('sum.decide'), onDecide)
            : button(screen, 'quiet', t('sum.other'), () => (onOtherGame ? onOtherGame() : shell.exit())));
      },
    });
  }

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
