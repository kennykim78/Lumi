/* Shared ending of the group games: frames 11-15, 18 and 19 of the approved mockup, then the gathered page
 * (frame 105). The private card uses hold-to-see (frames 16-17). All words come from
 * content/ko/_play/ending.json; what is said about whom comes from ../ending.js. Memory only. */
import { face, prop, endArt, daySun, seatFace as faceName } from '../art/base.js';
import { lobbyText } from './lobby.js';
import { showHold } from './hold.js';
import { playSound } from '../../sound.js';

const LOCK = '<svg viewBox="0 0 48 48" width="36" height="36" aria-hidden="true">'
  + '<path fill="none" stroke="var(--mascot-moon-ink)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M15 22v-6q0-9 9-9t9 9v6"/>'
  + '<rect x="9" y="21" width="30" height="22" rx="6" fill="var(--wood)"/>'
  + '<path fill="none" stroke="var(--mascot-sun-ink)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M24 29v5"/></svg>';
/* The footsteps beside the thing to do today, as drawn in the gathered pages of the mockup. */
const STEPS = '<svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true"><g fill="var(--mascot-cloud-ink)">'
  + '<ellipse cx="16" cy="29" rx="6" ry="9" transform="rotate(-10 16 29)"/><ellipse cx="17" cy="42" rx="4" ry="3.500"/>'
  + '<ellipse cx="32" cy="13" rx="6" ry="9" transform="rotate(10 32 13)"/><ellipse cx="31" cy="26" rx="4" ry="3.500"/></g></svg>';

/**
 * @param {object} options
 * @param {object} options.shell mounted play shell
 * @param {object} options.pack loaded ending pack
 * @param {object} options.parts loaded parts pack (hold-to-see)
 * @param {object} options.ending result of buildEnding
 * @param {{ label: string, run: () => void }} options.again same game once more
 * @param {{ label: string, run: () => void }} [options.next] quiet button of the gathered page
 * @param {(seat: number) => { art: string, title: string, text: string }[]} [options.lead] the game's own first cards
 * @param {{ head?: (seat: number) => { art: string, title: string, text: string },
 *   sections?: (box: object, seat: number) => void }} [options.game] the game's part of the gathered page
 * @param {(id: string) => void} [options.onBirthday] without it frame 19 has no birthday button
 * @param {() => void} [options.onBack] back from the first screen; the shell exits without it
 * @param {boolean} [options.auto] false: nothing shows yet. A game with screens of its own then uses
 *   count(seat) = cards including the game's first one; showCards(seat, { done, back }) = the cards after
 *   that first one; paint(box, seat, redo) = the shared blocks of the game's gathered page.
 */
export function openEnding({ shell, pack, parts, ending, again, next, lead, game = {}, onBirthday, onBack, auto = true, doc = document }) {
  const t = lobbyText(pack);
  const { people, pair } = ending;
  const tag = () => shell.countTag(people.length, t('people', { n: people.length }));

  const el = (name, className = '', text = '') => {
    const node = doc.createElement(name);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const drawn = (name, className, art) => {
    const node = el(name, className);
    node.innerHTML = art;
    return node;
  };
  const add = (parent, ...children) => { children.forEach(child => parent.appendChild(child)); return parent; };
  const button = (className, text, fn) => {
    const node = el('button', className, text);
    node.type = 'button';
    node.addEventListener('click', fn);
    return node;
  };
  const picture = card => [drawn('div', 'art', card.art), add(el('div', 'h'), el('h3', '', card.title), el('p', '', card.text))];
  const cake = () => prop('cake');

  /* ---- what the cards say ---- */
  function cardsOf(seat) {
    const me = people[seat];
    const name = i => people[i].name;
    const cards = [...(lead?.(seat) ?? [])];
    const others = people.map((_, i) => i).filter(i => i !== seat);
    cards.push({ art: endArt('group', [seat, ...others].map(faceName)), title: t(`role.${me.role}`), text: t('group.sub', { name: me.name }) });
    if (me.neighbour) {
      cards.push({ art: endArt('spark', [seat, me.neighbour.seat].map(faceName)), title: t(`close.${me.neighbour.relation}`), text: t('neighbour.sub', { name: name(me.neighbour.seat) }) });
    }
    if (me.best) {
      cards.push({ art: endArt('heart', [seat, me.best.seat].map(faceName)), title: t(`best.${me.best.kind}`, { name: name(me.best.seat) }), text: t('best.sub') });
    }
    cards.push({ art: endArt('good', [faceName(seat)]), title: me.fortune.line, text: t('fortune.sub') });
    return cards;
  }
  function duoCards() {
    const { from, to, kind, relation } = ending.duo;
    const names = { from: people[from].name, to: people[to].name };
    const faces = [from, to].map(faceName);
    return [
      ...(lead?.(0) ?? []),
      { art: endArt('heart', faces), title: t(`duo.${kind}`, names), text: kind === 'feed' ? t('duo.snack', { name: names.to }) : t('duo.share') },
      { art: endArt('spark', faces), title: t(`close.${relation}`), text: t('duo.relation.sub') },
      { art: endArt('good', [faceName(0)]), title: people[0].fortune.line, text: t('duo.fortune.sub', { name: people[0].name }) },
    ];
  }

  /* ---- screens ---- */
  /* Frame 11. */
  function showPick() {
    shell.show({
      title: t('pick.title'), tag: tag(), onBack,
      paint(body) {
        const names = el('div', 'names');
        people.forEach((person, seat) => {
          const node = drawn('button', 'name', face(faceName(seat), { delay: (2.74 + seat * 0.73).toFixed(2) }));
          node.type = 'button';
          add(node, el('b', '', person.name));
          node.addEventListener('click', () => showPerson(seat));
          add(names, node);
        });
        add(body, add(el('div', 'h'), el('h3', '', t('pick.head'))), names);
      },
    });
  }
  function showPerson(seat) {
    if (!people[seat].ready) return showNoBirthday(seat, showPick);
    playSound('result');
    showDeck({ cards: cardsOf(seat), at: 0, title: t('person.title', { name: people[seat].name }), seat, first: showPick });
  }

  /* The card on screen last, so that Back from the pair's overview returns to it. */
  let shown = null;

  /* Frames 12-15 and 18: one picture and one sentence per card. */
  function showDeck(deck) {
    shown = deck;
    const { cards, at, title, seat, first, before = 0, done } = deck;
    const last = at === cards.length - 1;
    const back = at > 0 ? () => showDeck({ ...deck, at: at - 1 }) : first;
    shell.show({
      title, onBack: back,
      paint(body, foot) {
        body.className = 'body body--mid';
        const dots = el('div', 'dots');
        dots.setAttribute('role', 'img');
        dots.setAttribute('aria-label', t('dots', { total: before + cards.length, n: before + at + 1 }));
        Array.from({ length: before + cards.length }, (_, i) => add(dots, el('i', i === before + at ? 'on' : '')));
        add(body, ...picture(cards[at]), dots);
        if (!last) return add(foot, button('btn', t('next.card'), () => showDeck({ ...deck, at: at + 1 })));
        if (!pair && people[seat].distance) add(body, button('secret', t('secret.open'), () => showSecret(seat, () => showDeck(deck))));
        add(foot, button('btn', t('next.sum'), () => (done ? done() : showSum(seat))), button('quiet', t('again'), () => again.run()));
      },
    });
  }

  /* Frames 16-17. The other name is built only while the finger holds. */
  function showSecret(seat, back) {
    const other = people[seat].distance.seat;
    showHold({
      shell, pack: parts, doc, title: t('secret.title'), name: people[seat].name,
      art: endArt('snack', [faceName(seat)]),
      secret: () => ({
        art: endArt('spark', [seat, other].map(faceName)),
        heading: t('distance.head', { name: people[other].name }),
        text: t('distance.text'),
      }),
      onDone: back, onBack: back,
    });
  }

  /* Frame 19. */
  function showNoBirthday(seat, goOn, back = goOn) {
    shell.show({
      title: t('person.title', { name: people[seat].name }), onBack: back,
      paint(body, foot) {
        body.className = 'body body--mid';
        add(body, drawn('div', 'art', cake()), add(el('div', 'h'), el('h3', '', t('birthday.head'))));
        if (onBirthday) add(foot, button('btn', t('birthday.add'), () => onBirthday(people[seat].id)));
        add(foot, button('quiet', t('birthday.next'), () => goOn()));
      },
    });
  }

  /* ---- gathered page ---- */
  // Frame s29: each face on the page sways 0.73 later than the one before (from 2.49, over 5 s).
  let turn = 0;
  const staggered = (name, width) => face(name, { width, delay: ((2.49 + turn++ * 0.73) % 5).toFixed(2) });

  const row = (seats, small, strong, note) => {
    const pic = el('span', seats.length > 1 ? 'pic pic--two' : 'pic');
    for (const i of seats) add(pic, drawn('span', '', staggered(faceName(i), seats.length > 1 ? 32 : 48)));
    const words = add(el('span'), el('small', '', small), el('strong', '', strong));
    if (note) add(words, el('small', '', note));
    return add(el('li'), pic, words);
  };
  const boxOf = (art, key) => add(el('section', 'box'), add(drawn('h4', '', art), el('span', '', t(key))));

  /* Frame 166: the pair the board ranks first. Each is the best fit of the other, so the sentence is theirs. */
  function pairRow([a, b]) {
    const { kind } = people[a].best;
    const [from, to] = kind === 'toMe' ? [b, a] : [a, b];
    return row([a, b], t('best.pair'), t(`duo.${kind === 'toMe' || kind === 'fromMe' ? 'feed' : kind}`,
      { from: people[from].name, to: people[to].name }));
  }

  /* Frame 166, the row of the whole group: the heart and the cloud together, as the mockup draws them. */
  function groupRow() {
    const pic = drawn('span', 'pic', '<svg viewBox="0 0 48 48" width="50" height="50" aria-hidden="true">'
      + `<g transform="translate(0 10) scale(.52)">${staggered('heart', 54)}</g>`
      + `<g transform="translate(20 10) scale(.52)">${staggered('cloud', 54)}</g></svg>`);
    return add(el('li'), pic, add(el('span'), el('small', '', t('group.all')), el('strong', '', t('role.mvp'))));
  }

  function sajuBox(seat, mark) {
    const me = people[seat];
    const rows = el('ul', 'rows');
    if (mark?.pair) {
      add(rows, pairRow(mark.pair));
      // Kenny 12/24 10:35: the group row only when half or more of the pairs are good.
      if (ending.wellMatched) add(rows, groupRow());
      return add(boxOf(prop('moodLove', { width: 30, height: 30 }), 'box.saju'), rows);
    }
    // With two players the best fit and the neighbour are the same person.
    if (me.best && !pair) {
      add(rows, row([me.best.seat], t('best.sub'), t(`best.${me.best.kind}`, { name: people[me.best.seat].name }),
        mark?.seats?.includes(me.best.seat) ? mark.text : ''));
    }
    const tie = ending.ties?.[seat]?.[mark?.doubt];
    if (tie) add(rows, row([mark.doubt], t('doubt.head', { name: people[mark.doubt].name }), t(`tie.${tie}`)));
    const far = mark?.far?.seats.find(i => ending.relations?.[seat]?.[i]);
    if (far !== undefined) {
      add(rows, row([far], t('far.head', { name: people[far].name }), t(`close.${ending.relations[seat][far]}`),
        // Kenny 12/24 10:35: the far note does not stand under the sentence about filling each other in.
        ending.relations[seat][far] === 'control' ? '' : mark.far.text));
    } else if (me.neighbour) {
      const { seat: other, relation } = me.neighbour;
      add(rows, row([other], t('neighbour.sub', { name: people[other].name }), t(`close.${relation}`),
        mark?.near?.seats.includes(other) ? mark.near.text : t(`note.${relation}`)));
    }
    const beside = me.neighbour?.seat ?? people.findIndex((_, i) => i !== seat);
    add(rows, row([seat, beside], t('group.sub', { name: me.name }), t(`role.${me.role}`)));
    return add(boxOf(prop('moodLove', { width: 30, height: 30 }), 'box.saju'), rows);
  }
  /* The door to the private card, a block of its own between the two boxes. */
  function privyButton(seat, back) {
    const privy = button('privy', '', () => showSecret(seat, back));
    add(privy, drawn('span', '', LOCK),
      add(el('span'), el('b', '', t('secret.open')), el('small', '', t('secret.sum', { name: people[seat].name }))));
    return privy;
  }
  function fortuneBox(seat) {
    const { line, action, color, number } = people[seat].fortune;
    const box = add(boxOf(daySun(), 'box.fortune'), el('p', 'say', line));
    const todo = add(el('li'), drawn('span', 'pic', STEPS),
      add(el('span'), el('small', '', t('fortune.do')), el('strong', '', action)));
    add(box, add(el('ul', 'rows'), todo));
    if (color !== null && number !== null) {
      const lucky = (mark, key, value) => add(el('span'), mark, add(el('span'), el('span', '', t(key)), el('b', '', String(value))));
      const dot = el('i');
      // play.css paints the dot by this name; a name it does not know keeps the lavender.
      dot.setAttribute('data-color', color);
      add(box, add(el('div', 'luck'), lucky(dot, 'lucky.color', color), lucky(el('i', '', String(number)), 'lucky.number', number)));
    }
    return box;
  }

  /** What the birthdays say about one player; `redo` shows the same page again after the private card.
   *  `mark`, all of it optional:
   *  { seats, text } = what the game saw, said under the best fit when that player is one of them;
   *  near: { seats, text } = the same under the neighbour (frame 156);
   *  doubt: a seat the game saw this player doubt, shown with what that one is to them (frame 58);
   *  far: { seats, text } = who the game saw farthest from this player: the first of them takes the place of
   *  the neighbour, with `text` under it (frame 118);
   *  pair: [a, b] = the page of the whole group (frame 166): the top pair of the board instead of the seat's own
   *  rows. Both seats need a birthday, as open.js bestPair() gives them. */
  function paint(box, seat, redo, mark) {
    if (mark?.pair && !mark.pair.every(i => people[i].best)) mark = null;
    if (people[seat].ready) {
      add(box, sajuBox(seat, mark));
      if (!pair && people[seat].distance) add(box, privyButton(seat, redo));
      return void add(box, fortuneBox(seat));
    }
    const ask = add(el('section', 'box'), drawn('div', 'art', cake()), el('p', 'say', t('birthday.head')));
    if (onBirthday) add(ask, button('btn btn--ghost', t('birthday.add'), () => onBirthday(people[seat].id)));
    add(box, ask);
  }

  /* The cards after a game's first one. */
  function showCards(seat, { done, back }) {
    const missing = pair ? people.findIndex(p => !p.ready) : (people[seat].ready ? -1 : seat);
    if (missing >= 0) return showNoBirthday(missing, done, back);
    playSound('result');
    const title = pair ? t('pair.title') : t('person.title', { name: people[seat].name });
    showDeck({ cards: pair ? duoCards() : cardsOf(seat), at: 0, title, seat, first: back, before: 1, done });
  }
  function count(seat) {
    if (pair) return people.every(p => p.ready) ? 1 + duoCards().length : 1;
    return people[seat].ready ? 1 + cardsOf(seat).length : 1;
  }

  function showSum(seat) {
    const back = !pair ? showPick : () => (shown ? showDeck(shown) : start());
    shell.show({
      title: t('sum.title'), tag: tag(), onBack: back,
      paint(body, foot) {
        turn = 0;
        const sum = el('div', 'sum');
        const whos = el('div', 'whos');
        people.forEach((person, i) => {
          const node = button('', '', () => { if (i !== seat) showSum(i); });
          node.innerHTML = staggered(faceName(i), 36);
          node.setAttribute('aria-pressed', String(i === seat));
          node.setAttribute('aria-label', t('whos', { name: person.name }));
          add(whos, add(node, el('span', '', person.name)));
        });
        add(sum, whos);
        const head = game.head?.(seat);
        if (head) add(sum, add(drawn('div', 'shead', head.art), add(el('div'), el('h3', '', head.title), el('p', '', head.text))));
        game.sections?.(sum, seat);
        paint(sum, seat, () => showSum(seat));
        add(body, sum);
        add(foot, button('btn', again.label, () => again.run()));
        if (next) add(foot, button('quiet', next.label, () => next.run()));
      },
    });
  }

  function start() {
    if (!pair) return showPick();
    const missing = people.findIndex(p => !p.ready);
    if (missing >= 0) return showNoBirthday(missing, () => showSum(0), onBack);
    playSound('result');
    showDeck({ cards: duoCards(), at: 0, title: t('pair.title'), seat: 0, first: onBack });
  }

  /** What `other` is to `seat`, in the words of the best-fit card; null without both birthdays. */
  const tieLine = (seat, other) => {
    const kind = ending.ties?.[seat]?.[other] ?? null;
    return kind && t(`best.${kind}`, { name: people[other].name });
  };

  /** The sentence about the two of them (mafia frame 57); null without both birthdays. */
  const bondLine = (seat, other) => {
    const kind = ending.ties?.[seat]?.[other] ?? null;
    return kind && `${t(`tie.${kind}`)}.`;
  };

  if (auto) start();
  return { showSum, showCards, count, paint, tieLine, bondLine };
}
