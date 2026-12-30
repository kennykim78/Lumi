/* 같이 할 일 정하기 screens, frames 157-166 of the approved mockup, with one phone passed around.
 * Memory only. All words come from content/ko/_play/together-screens.json, together.json and parts.json.
 * A player's picks stay in the rules state and are never painted for the next one. */
import { useSheet } from '../shell.js';
import { coverOnHide } from './hold.js';
import { DECIDED_SKIP, KINDS, PLAYERS, choose, count, createGame, phase, pick, pickRoles, result, settle, votes, waiting } from '../rules/together.js';
import { createDraw } from '../draw.js';
import { face, prop, endArt, seatFace as faceName } from '../art/base.js';
import { icon, spotlight, torn } from '../art/mind.js';
import { wheelArt } from '../art/parts.js';
import { lobbyText } from './lobby.js';
import { carry } from './paused.js';
import { receiveText, saysConsonant } from './handover.js';
import { openSheet } from './sheet.js';
import { keepAwake } from './awake.js';

const at = name => size => prop(name, { width: size, height: size });
const KIND_ART = { do: at('askFood'), where: size => icon('suitcase', size), how: at('askTogether'), what: size => icon('photo', size) };
const HOW = [['how.pick', 'heart'], ['how.drop', 'question'], ['how.final', 'cards'], ['how.double', 'dumbbell']];
const kindArt = (kind, size = 52) => KIND_ART[kind](size);
/** A card as a title: its sentence without the last full stop. */
export const cardName = card => card.text.replace(/\.$/, '');

/**
 * @param {object} options
 * @param {object} options.shell mounted play shell
 * @param {object} options.pack loaded together pack (the card bank)
 * @param {object} options.words loaded together-screens pack
 * @param {object} options.parts loaded parts pack (turn words)
 * @param {{ name: string }[]} options.players 2 to 8 (one phone)
 * @param {number[]} [options.order] seat order as player indexes (lobby setup.order)
 * @param {object} [options.ending] the shared ending (job A6), all optional:
 *   pair = the two player indexes that fit best (they settle a tie); roles[index] = the shared role;
 *   onNext(index, showSummary, showAgain) shows the compatibility cards; paint(box, index, redo).
 * @param {() => void} [options.onBack] back on frame 157; without it the shell closes
 */
export function openTogether({ shell, pack, words, parts, players, order = null, ending = {}, earlier = null,
  onBack = null, random = Math.random, storage, doc = document }) {
  const t = lobbyText(words);
  const part = lobbyText(parts);
  const seats = order ? [...order] : players.map((_, index) => index);
  const name = seat => players[seat].name;
  /** Names before a written "님": every name but the last carries its own. */
  const named = list => list.map(name).join(t('names.honored'));
  /** One name, or two joined with the particle that fits the first. */
  const bothNames = ([a, b]) => (b === undefined ? name(a)
    : t(saysConsonant(name(a)) ? 'names.and.consonant' : 'names.and.vowel', { a: name(a), b: name(b) }));
  const pair = ending.pair?.every(seat => seats.includes(seat)) ? [...ending.pair] : null;
  let state = null;

  /** A bank holding only one not-yet-seen item per card kind and one closing line. */
  function freshBank() {
    const bank = {};
    const closing = { decided: { items: pack.buckets.decided.items.filter(item => !DECIDED_SKIP.includes(item.n)) } };
    const take = (names, buckets) => {
      const draw = createDraw({
        pack: { game: 'together', buckets }, buckets: names, storage, seed: Math.floor(random() * 0xffffffff),
      });
      const [item] = draw.pick(1);
      draw.mark(item);
      bank[item.bucket] = { items: [item] };
    };
    Object.values(KINDS).forEach(names => take(names, pack.buckets));
    take(['decided'], closing);
    return bank;
  }

  useSheet('play-together.css', doc);
  keepAwake(shell, doc);

  const el = (tag, className = '', text = '') => {
    const node = doc.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const drawn = (tag, className, art) => { const node = el(tag, className); node.innerHTML = art; return node; };
  const add = (parent, ...children) => { children.forEach(child => parent.appendChild(child)); return parent; };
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
  const countTag = () => shell.countTag(players.length, t('count', { n: players.length }));
  let resume = null, over = false;
  const held = carry(earlier, () => (resume && !over ? resume : null));
  /** Back from a screen without its own `back`: the start page, which then offers this same screen again. */
  function show(options) {
    const { title = t('title'), tag = countTag(), paint, back = () => { resume = () => show(options); showStart(); } } = options;
    shell.show({
      title, tag, onBack: back,
      paint(body, foot, screen) {
        body.className = 'body together';
        paint(body, foot, screen);
      },
    });
  }
  const middle = body => { body.className = 'body body--mid together'; };
  const faceSpan = (seat, width) => drawn('span', '', face(faceName(seat), { width }));

  function showStart() {
    if (held.moved()) return;
    const again = held.paused();
    show({
      back: onBack,
      paint(body, foot, screen) {
        middle(body);
        // Each slice: its picture, and its word under it.
        const wheel = drawn('div', 'art', wheelArt(Object.keys(KIND_ART).map(kind => kindArt(kind, 40)
          + `<text x="20" y="53" text-anchor="middle" font-size="14" font-weight="600" fill="var(--text)">${t(`kind.${kind}`)}</text>`)));
        wheel.setAttribute('role', 'img');
        wheel.setAttribute('aria-label', part('wheel.art'));
        add(body, wheel, head(t('start.head'), t('start.sub')));
        const how = button(screen, 'quiet', t('how.button'), () => {
          const list = el('ol', 'how');
          HOW.forEach(([key, art]) => add(list, add(el('li'), drawn('span', '', icon(art)), el('span', '', t(key)))));
          openSheet({ shell, doc, body, opener: how, title: t('how'), content: [list], done: t('how.done') });
        });
        add(foot, button(screen, 'btn', t('start.button'), () => {
          over = false;
          held.forget();
          state = createGame({ players: seats, bank: freshBank(), pair }, random);
          hand(waiting(state)[0], showPick);
        }), ...(again ? [button(screen, 'quiet', part('resume'), again)] : []), how);
      },
    });
  }

  /** Header tag: whose screen it is. */
  function turnTag(seat, label = null) {
    const n = seats.indexOf(seat) + 1;
    const tag = el('span', 'tag tag--who');
    tag.setAttribute('aria-label', part('turn.label', { name: name(seat), n, total: players.length }));
    return add(tag, faceSpan(seat, 24), el('span', '', label ?? part('turn.count', { n, total: players.length })));
  }

  /** Pass the phone before every private screen; then `next` paints it. */
  function hand(seat, next) {
    show({
      tag: turnTag(seat),
      paint(body, foot, screen) {
        middle(body);
        add(body, drawn('div', 'art m-hide', prop('handover')), head(part('turn.head', { name: name(seat) }), part('turn.give')));
        add(foot, button(screen, 'btn', receiveText(part, name(seat)), () => next(seat)));
      },
    });
  }

  /* Frame 159. A first tap wants, a second tap on another card vetoes; one card cannot be both. */
  function showPick(seat) {
    let want = null, veto = null;
    show({
      tag: turnTag(seat), back: () => hand(seat, showPick),
      paint(body, foot, screen) {
        coverOnHide(doc, shell, screen, () => hand(seat, showPick));
        const send = button(screen, 'btn', t('pick.button'), () => {
          state = pick(state, seat, { want, veto }, random);
          if (phase(state) === 'pick') hand(waiting(state)[0], showPick);
          else showDropped();
        });
        const tiles = state.cards.map((card, i) => {
          const node = button(screen, '', '', () => {
            if (want === i) want = null;
            else if (veto === i) veto = null;
            else if (want === null) want = i;
            else veto = i;
            update();
          });
          const mark = el('em');
          add(node, el('small', '', t(`kind.${card.kind}`)), drawn('span', 'pic', kindArt(card.kind)), el('span', '', cardName(card)), mark);
          return { node, mark };
        });
        function update() {
          tiles.forEach(({ node, mark }, i) => {
            node.setAttribute('aria-pressed', String(want === i));
            node.className = veto === i ? 'no' : '';
            mark.textContent = veto === i ? t('veto') : '';
          });
          send.disabled = want === null || veto === null;
        }
        update();
        add(body, head(t('pick.head')), add(el('div', 'pics pics--2 kindy'), ...tiles.map(tile => tile.node)));
        add(foot, send);
      },
    });
  }

  /* Frame 160. */
  function showDropped() {
    const card = state.cards[state.dropped];
    show({
      paint(body, foot, screen) {
        middle(body);
        add(body, drawn('div', 'art', torn(kindArt(card.kind))),
          head(t('drop.head', { card: cardName(card) }), t('drop.sub', { n: t(`num.${count(state.picks, 'veto', state.dropped)}`) })));
        if (state.doubles.length) {
          add(body, add(el('div', 'votes'), add(el('span', 'faces'), ...state.doubles.map(seat => faceSpan(seat, 40))),
            el('b', '', t('drop.double', { names: named(state.doubles) }))));
        }
        add(foot, button(screen, 'btn', t('final.go'), () => hand(waiting(state)[0], showFinal)));
      },
    });
  }

  function answered() {
    const at = phase(state);
    if (at === 'final') hand(waiting(state)[0], showFinal);
    else if (at === 'tie') showTie();
    else showReveal();
  }

  /* Frame 161. */
  function showFinal(seat) {
    show({
      tag: turnTag(seat, state.doubles.includes(seat) ? t('two') : null), back: () => hand(seat, showFinal),
      paint(body, foot, screen) {
        middle(body);
        const send = chosen => {
          state = choose(state, seat, chosen, random);
          answered();
        };
        const tiles = state.finalists.map(i => {
          const card = state.cards[i];
          const node = button(screen, 'tile tile--tall', '', () => send(i));
          node.innerHTML = kindArt(card.kind, 84);
          return add(node, el('b', '', cardName(card)));
        });
        add(body, head(t('final.head')), add(el('div', 'vs'), ...tiles, el('i', 'low', t('vs'))));
        add(foot, button(screen, 'quiet', t('either'), () => send(null)));
      },
    });
  }

  /* Frame 163. */
  function showTie() {
    show({
      paint(body, foot, screen) {
        middle(body);
        const tiles = state.finalists.map(i => {
          const card = state.cards[i];
          const node = button(screen, '', '', () => {
            state = settle(state, i);
            showReveal();
          });
          return add(node, drawn('span', '', kindArt(card.kind)), el('b', '', cardName(card)));
        });
        add(body, drawn('div', 'art', endArt('heart', pair.map(faceName))), head(t('tie.head'), t('tie.sub')),
          add(el('div', 'duo pick'), ...tiles));
        add(foot, button(screen, 'quiet', t('tie.split'), () => {
          state = settle(state, null, random);
          showReveal();
        }));
      },
    });
  }

  const winnerCard = () => state.cards[state.winner];
  const decidedLine = card => {
    const said = cardName(card);
    // A language without a noun ending has '' here, and every text ends with ''.
    const end = t('noun.end');
    return t(end && said.endsWith(end) ? 'reveal.noun' : 'reveal.said', { card: said });
  };

  /* Frame 162. */
  function showReveal() {
    const out = result(state);
    const title = out.by === 'pair' ? t('reveal.pair') : out.by === 'wheel' ? t('reveal.wheel')
      : out.turned.length ? t('reveal.turned', { names: named(out.turned) }) : t('reveal.head');
    show({
      paint(body, foot, screen) {
        middle(body);
        const art = out.by === 'wheel'
          ? wheelArt(state.finalists.map(i => kindArt(state.cards[i].kind, 40)))
          : out.turned.length ? spotlight(faceName(out.turned[0])) : endArt('group', seats.map(faceName));
        const sides = state.finalists.map(i => add(el('span', i === out.winner ? 'won' : ''),
          drawn('span', '', kindArt(state.cards[i].kind)), el('b', '', cardName(state.cards[i])),
          el('small', '', t('votes', { n: out.votes[i] }))));
        add(body, drawn('div', 'art', art), head(title, decidedLine(winnerCard())), add(el('div', 'duo'), ...sides));
        add(foot, button(screen, 'btn', t('roles.button'), showRoles));
      },
    });
  }

  const roles = () => pickRoles(seats, seat => ending.roles?.[seat] ?? null);

  /* Frame 164. */
  function showRoles() {
    const { guide, mood } = roles();
    show({
      back: showReveal,
      paint(body, foot, screen) {
        middle(body);
        const spec = (art, title, sub) => add(el('div', 'spec'), art, add(el('span'), el('b', '', title), el('small', '', sub)));
        const list = add(el('div', 'wide'),
          spec(faceSpan(guide, 64), t('roles.guide', { name: name(guide) }), t('roles.guide.sub')),
          spec(faceSpan(mood, 64), t('roles.mood', { name: name(mood) }), t('roles.mood.sub')));
        if (pair) {
          const two = spec(add(el('span', 'twof'), ...pair.map(seat => faceSpan(seat, 52))), t('roles.seats'), t('roles.seats.sub'));
          two.setAttribute('data-on', '1');
          add(list, two);
        }
        add(body, head(t('roles.head')), list);
        add(foot, button(screen, 'btn', t('promise.button'), showPromise));
      },
    });
  }

  function promiseCard() {
    const card = winnerCard(), { guide, mood } = roles();
    const who = (seatList, key) => add(el('span'), ...seatList.slice(0, 1).map(seat => faceSpan(seat, 40)),
      el('b', '', t(key)), el('span', '', bothNames(seatList)));
    const mini = add(el('div', 'mini3'), who([guide], 'role.guide'), who([mood], 'role.mood'));
    if (pair) add(mini, who(pair, 'role.seats'));
    else mini.className = 'mini3 mini3--two';
    return add(el('div', 'promise'), el('small', '', t('promise.small')), drawn('span', '', kindArt(card.kind, 92)),
      el('h3', '', t('promise.head', { card: cardName(card) })), mini, el('p', '', state.line));
  }

  /* Frame 165. */
  function showPromise() {
    const main = seats[0];
    show({
      back: showRoles,
      paint(body, foot, screen) {
        middle(body);
        add(body, promiseCard());
        add(foot, button(screen, 'btn', t('pair.button'), () => (ending.onNext ? ending.onNext(main, showSummary, showPromise) : showSummary())));
      },
    });
  }

  /* Frame 166. */
  function showSummary() {
    over = true;
    const out = result(state);
    show({
      title: t('sum.title'), back: showPromise,
      paint(body, foot, screen) {
        const page = el('div', 'sum');
        const box = add(el('section', 'box'), add(el('h4'), drawn('span', '', prop('decide', { width: 42, height: 32 })), el('span', '', t('sum.how'))));
        const total = votes(state);
        const all = Math.max(1, state.finalists.reduce((sum, i) => sum + total[i], 0));
        // The name column of the mockup holds about two short lines; anything longer takes the large-text layout.
        const long = [out.winner, out.loser].some(i => cardName(state.cards[i]).length > 12);
        const bars = el('div', long ? 'bars bars--wide bars--long' : 'bars bars--wide');
        for (const i of [out.winner, out.loser]) {
          const fill = el('i');
          fill.setAttribute('style', `--w:${Math.round((total[i] / all) * 100)}%`);
          add(bars, add(el('div'), drawn('span', '', kindArt(state.cards[i].kind, 34)), el('b', '', cardName(state.cards[i])), fill,
            el('em', '', t('votes', { n: total[i] }))));
        }
        add(box, bars);
        if (out.turned.length) {
          const pic = add(el('span', 'pic'), ...out.turned.slice(0, 1).map(seat => faceSpan(seat, 50)));
          add(box, add(el('ul', 'rows'), add(el('li'), pic,
            add(el('span'), el('small', '', t('sum.turned')), el('strong', '', t('sum.two', { names: named(out.turned) }))))));
        }
        add(page, promiseCard(), box);
        ending.paint?.(page, seats[0], showSummary, { pair });
        add(body, page);
        add(foot, button(screen, 'btn', t('sum.done'), () => shell.exit()),
          button(screen, 'quiet', t('sum.other'), fresh));
      },
    });
  }

  if (players.length < PLAYERS.min || players.length > PLAYERS.max) throw new RangeError('play together: 2 to 8 players');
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
