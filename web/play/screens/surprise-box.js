/* Surprise box, frames 119-131 of the approved mockup. One phone goes round.
 * What a closed box holds is on two screens only, both of the player holding the phone: choosing a box to put
 * down (frame 121) and choosing one's own box to lose. All other pages are painted from publicView().
 * All words come from content/ko/_play/surprise-box.json and parts.json. */
import { useSheet } from '../shell.js';
import { coverOnHide } from './hold.js';
import { callNumber, callRange, createGame, guessWinner, hand, loseBox, MIDDLE, onTable, openBox, openedCount,
  openTargets, pass, placeBox, publicView, SPECIALS, summary } from '../rules/surprise-box.js';
import { endArt, face, FACE_NAMES, prop } from '../art/base.js';
import { spotlight } from '../art/mind.js';
import { crowned } from '../art/stage.js';
import { lobbyText } from './lobby.js';
import { carry } from './paused.js';
import { receiveText, whoTag } from './handover.js';
import { openSheet } from './sheet.js';
import { boxIcon, burstArt, callIcon, closedBox, coverArt, howArt, knownBox, pileArt, specialArt, wonArt } from './surprise-box-art.js';
import { keepAwake } from './awake.js';

const COUNT_WORDS = 10;
/* With this many boxes or fewer a win is a comeback (frame 128). */
const FEW_BOXES = 2;

/** The largest entry of { from: { to: n } } as [from, to, n], or null. */
export function topPair(table) {
  let top = null;
  for (const [from, row] of Object.entries(table)) {
    for (const [to, n] of Object.entries(row)) if (!top || n > top[2]) top = [Number(from), Number(to), n];
  }
  return top;
}

/**
 * @param {object} options
 * @param {object} options.shell mounted play shell
 * @param {object} options.pack loaded surprise-box pack
 * @param {object} options.parts loaded parts pack (passing the phone)
 * @param {{ name: string }[]} options.players 3 to 6
 * @param {number[]} [options.order] seat order as player indexes (lobby setup.order)
 * @param {object} [options.ending] the shared ending, as in bomb.js plus tieLine(seat, other)
 * @param {() => void} [options.onBack] back on frame 119; without it the shell closes
 * @param {() => void} [options.onDecide] opens the together game from frame 131; without it onOtherGame is offered
 * @param {() => void} [options.onOtherGame] without it the shell closes
 * @param {() => number} [options.now] ms; a game ends after 15 minutes of play
 */
export function openSurpriseBox({ shell, pack, parts, players, order = null, ending = {}, earlier = null, onBack = null, onDecide = null,
  onOtherGame, random = Math.random, now = Date.now, doc = document }) {
  const words = { ...pack.ui.label, ...pack.ui.sentence };
  const t = (key, vars = {}) => {
    if (!Object.hasOwn(words, key)) throw new Error(`play surprise-box: no text "${key}"`);
    return words[key].replace(/\{(\w+)\}/g, (_, name) => String(vars[name]));
  };
  const part = lobbyText(parts);
  const seats = order ? [...order] : players.map((_, index) => index);
  const name = seat => players[seat].name;
  const faceName = seat => FACE_NAMES[seat % FACE_NAMES.length];
  const countWord = n => (n <= COUNT_WORDS ? t(`count.${n}`) : String(n));
  const columns = seats.length > 4 ? 3 : seats.length;
  let state = null, called = {};

  useSheet('play-box.css', doc);
  keepAwake(shell, doc);

  /* The 15 minutes are play time: the clock stands on the start page, on any screen that is not this game's,
   * and while the page is hidden. The rules get the play time as `now`. */
  let spent = 0, since = null, playing = null;
  const played = () => spent + (since === null ? 0 : now() - since);
  const halt = () => { spent = played(); since = null; };
  const run = () => { if (since === null && doc.visibilityState !== 'hidden') since = now(); };
  const onVisibility = () => {
    if (doc.visibilityState === 'hidden') halt();
    else if (playing && shell.current === playing) run();
  };
  doc.addEventListener?.('visibilitychange', onVisibility);
  shell.onCleanup(() => doc.removeEventListener?.('visibilitychange', onVisibility));

  const el = (tag, className = '', text = '') => {
    const node = doc.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const drawn = (tag, className, art) => { const node = el(tag, className); node.innerHTML = art; return node; };
  const add = (parent, ...children) => { children.forEach(child => parent.appendChild(child)); return parent; };
  const labelled = (node, label) => { node.setAttribute('role', 'img'); node.setAttribute('aria-label', label); return node; };
  const art = markup => drawn('div', 'art', markup);
  const head = (text, sub) => {
    const box = add(el('div', 'h'), el('h3', '', text));
    if (sub) add(box, el('p', '', sub));
    return box;
  };
  const onTap = (screen, node, fn) => {
    node.type = 'button';
    node.addEventListener('click', () => { if (shell.current === screen && !node.disabled) fn(); });
    return node;
  };
  const button = (screen, className, text, fn) => onTap(screen, el('button', className, text), fn);
  let resume = null, over = false;
  const held = carry(earlier, () => (resume && !over ? resume : null));
  /** Back from a screen without its own `back`: the start page, which then offers this same screen again. */
  function show(options) {
    const { title = t('title'), tag = countTag(), moment = '', paused = false, paint, back = () => { resume = () => show(options); showStart(); } } = options;
    shell.show({
      title, tag, onBack: back,
      /* data-moment picks how the pictures react (play-box.css); it never depends on what a box holds. */
      paint(body, foot, screen) {
        if (!paused) {
          playing = screen;
          run();
          screen.onCleanup(halt); // runs before the next screen is painted
        }
        body.className = 'body body--mid box-game';
        body.setAttribute('data-moment', moment);
        paint(body, foot, screen);
      },
    });
  }
  function countTag() { return shell.countTag(players.length, t('people', { n: players.length })); }
  /** Where a player sits among those still in the round, from the one who started it. */
  const seatTag = seat => {
    const view = publicView(state), from = state.players.indexOf(state.starter);
    const inRound = [...state.players.slice(from), ...state.players.slice(0, from)].filter(id => !view.seats[id].out);
    return whoTag({ doc, t: part, name: name(seat), seat, at: inRound.indexOf(seat) + 1, total: inRound.length });
  };

  /* Frames 119 and 120. */
  function showStart() {
    if (held.moved()) return;
    const again = held.paused();
    show({
      back: onBack, paused: true,
      paint(body, foot, screen) {
        add(body, labelled(art(coverArt()), t('art.cover')), head(t('start.head'), t('start.sub')));
        const how = button(screen, 'quiet', t('how.button'), () => {
          const list = add(el('ol', 'how'), ...howArt().map((icon, i) => add(drawn('li', '', icon), el('span', '', t(`how.${i + 1}`)))));
          openSheet({ shell, doc, body, opener: how, title: t('how'), content: [list], done: t('how.done') });
        });
        add(foot, button(screen, 'btn', t('start.go'), begin),
          ...(again ? [button(screen, 'quiet', part('resume'), again)] : []), how);
      },
    });
  }

  function begin() {
    over = false;
    held.forget();
    spent = 0;
    since = null;
    state = createGame({ players: seats }, random, played());
    showSpecial();
  }

  /* Frame 127, at the start of every round. */
  function showSpecial() {
    called = {};
    show({
      paint(body, foot, screen) {
        add(body, head(t('special.head')), add(el('div', 'wide'), ...SPECIALS.map(kind => {
          const row = add(el('div', 'spec'), drawn('span', 'pic', specialArt[kind]()),
            add(el('span'), el('b', '', t(`special.${kind}`)), el('small', '', t(`special.${kind}.sub`))));
          if (kind === state.special) row.setAttribute('data-on', '1');
          return row;
        })));
        add(foot, button(screen, 'btn', t(`special.${state.special}.go`), nextTurn));
      },
    });
  }

  /** The page of whoever has to do something now. */
  function nextTurn() {
    const seat = state.turn;
    if (state.phase === 'place') return showHandover(seat, seatTag(seat), () => showHand(seat, nextTurn));
    if (state.phase === 'turn') return showTurn(seat);
    if (state.phase === 'call') return showCall(seat);
    return showOpen(false);
  }

  /** Before every page with the content of a box, unless the player already took the phone. */
  function showHandover(seat, tag, start) {
    show({
      tag, moment: 'hide',
      paint(body, foot, screen) {
        add(body, art(prop('handover')), head(part('turn.head', { name: name(seat) }), part('turn.give')));
        add(foot, button(screen, 'btn', receiveText(part, name(seat)), start));
      },
    });
  }

  /** A row of boxes, one of them picked. */
  function boxRow(screen, foot, nodes, text, done) {
    let picked = 0;
    const go = button(screen, 'btn', text, () => { go.disabled = true; done(picked); });
    nodes.forEach((node, i) => {
      onTap(screen, node, () => {
        picked = i;
        nodes.forEach((other, k) => other.setAttribute('aria-pressed', String(k === i)));
      });
      node.setAttribute('aria-pressed', String(i === 0));
    });
    add(foot, go);
    return add(el('div', 'mybox'), ...nodes);
  }
  const known = (kind, i) => add(drawn('button', '', knownBox(kind, i)), el('b', '', t(`box.${kind}`)));

  /* Frame 121: this player's eyes only. */
  function showHand(seat, back) {
    const left = hand(state, seat);
    const kinds = ['gift', 'surprise'].flatMap(kind => Array(left[kind]).fill(kind));
    show({
      tag: seatTag(seat), back, moment: 'pick',
      paint(body, foot, screen) {
        coverOnHide(doc, shell, screen, back);
        add(body, head(t('hand.head'), t('hand.sub')), boxRow(screen, foot, kinds.map(known), t('hand.go'), i => {
          state = placeBox(state, seat, kinds[i]);
          nextTurn();
        }));
      },
    });
  }

  /** Everybody's stack; `note` gives the words under a name. */
  function piles(hot, note = () => '') {
    const view = publicView(state), row = el('div', 'piles');
    row.setAttribute('style', `--n:${columns}`);
    return add(row, ...seats.map(seat => {
      const { stacked, open, out } = view.seats[seat];
      const cell = add(drawn('span', seat === hot ? 'hot' : '', pileArt(stacked - open.length, open.length, seat) + face(faceName(seat), { width: 38, height: 38 })),
        el('b', '', name(seat)));
      const text = out ? t('seat.out') : note(seat);
      if (text) add(cell, el('em', '', text));
      return labelled(cell, [t('pile.seen', { name: name(seat), closed: stacked - open.length, open: open.length }), text].filter(Boolean).join(', '));
    }));
  }
  const callNote = seat => (seat === state.turn ? t('seat.me') : state.passed.includes(seat) ? t('seat.passed')
    : called[seat] ? t('seat.call', { n: called[seat] }) : '');

  /* Frame 122. */
  function showTurn(seat) {
    const left = hand(state, seat), canPlace = left.gift + left.surprise > 0;
    show({
      tag: seatTag(seat), moment: 'peek',
      paint(body, foot, screen) {
        const tile = (icon, text, fn) => add(onTap(screen, drawn('button', 'tile', icon), fn), el('b', '', text));
        const tiles = el('div', canPlace ? 'two' : 'two two--one');
        if (canPlace) add(tiles, tile(boxIcon(84), t('turn.place'), () => showHand(seat, nextTurn)));
        add(tiles, tile(callIcon(84), t('turn.call'), () => showNumbers(seat)));
        add(body, head(t('turn.head', { name: name(seat) })), piles(seat, callNote), tiles);
      },
    });
  }

  const say = (seat, n) => { called[seat] = n; state = callNumber(state, seat, n); nextTurn(); };

  /* The first number of a round. */
  function showNumbers(seat) {
    show({
      tag: seatTag(seat), back: () => showTurn(seat), moment: 'peek',
      paint(body, foot, screen) {
        add(body, head(t('call.head'), t('call.sub', { n: onTable(state) })), piles(seat, callNote),
          add(el('div', 'calls'), ...callRange(state, seat).map(n => button(screen, '', t('seat.call', { n }), () => say(seat, n)))));
      },
    });
  }

  /* Frame 123: one more than the last number, or out. */
  function showCall(seat) {
    const { by, n } = state.call;
    show({
      moment: 'peek',
      paint(body, foot, screen) {
        add(body, art(spotlight(faceName(by))), head(t('call.said', { name: name(by), n })), piles(by, callNote));
        add(foot, button(screen, 'btn', t('call.more', { n: n + 1 }), () => say(seat, n + 1)),
          button(screen, 'quiet', t('call.pass'), () => { state = pass(state, seat); nextTurn(); }));
      },
    });
  }

  /* Frame 124. */
  function showOpen(special) {
    const seat = state.turn, count = openedCount(state), left = state.call.n - count, targets = openTargets(state);
    const own = targets[0] === seat;
    const title = special ? t(`open.${state.special}`) : count === 0 ? t('open.first', { name: name(seat) })
      : count === 1 ? t('open.nth.1') : count <= COUNT_WORDS ? t('open.nth', { count: countWord(count) }) : t('open.nth.many', { n: count });
    const sub = count === 0 ? t('open.first.sub') : left < 1 ? t('open.rest') : left === 1 ? t('open.one') : t('open.left', { n: left });
    show({
      tag: whoTag({ doc, t: part, name: name(seat), seat, at: count, total: state.call.n }),
      moment: 'peek',
      paint(body, foot, screen) {
        add(body, head(title, sub), piles(seat));
        if (own) return void add(foot, button(screen, 'btn', t('open.mine'), () => open(seat, seat)));
        const names = add(el('div', 'names'), ...targets.map(owner => (owner === MIDDLE
          ? add(onTap(screen, el('button', 'name'), () => open(seat, owner)), drawn('span', 'pic', closedBox(0)), el('b', '', t(`special.${state.special}`)))
          : add(onTap(screen, drawn('button', 'name', face(faceName(owner), { width: 60, height: 60 })), () => open(seat, owner)), el('b', '', name(owner))))));
        add(body, add(el('div', 'h'), el('p', '', t('open.who'))), names);
      },
    });
  }

  function open(seat, owner) {
    const { call, rounds } = state;
    state = openBox(state, seat, owner, random, played());
    if (state.phase === 'lose') return showBurst(seat, owner, false);
    if (state.rounds.length === rounds.length) return showOpen(owner === MIDDLE);
    if (state.rounds.at(-1).result === 'undone') return showBurst(seat, owner, true);
    return state.phase === 'over' ? showWinner() : showWon(seat, call.n);
  }

  /** After a round: the next one, or the winner. */
  const nextRound = () => (state.phase === 'over' ? showWinner() : showSpecial());

  /* Frame 125. */
  function showBurst(seat, owner, undone) {
    show({
      paint(body, foot, screen) {
        add(body, art(burstArt(faceName(seat), owner === seat ? null : faceName(owner))),
          head(t('burst.head'), undone ? t('burst.undo') : t(owner === seat ? 'burst.own' : 'burst.other', { name: name(owner) })));
        if (undone) return void add(foot, button(screen, 'btn', t('burst.safe'), nextRound));
        const tag = () => whoTag({ doc, t: part, name: name(owner), seat: owner, at: 1, total: 1 });
        add(foot, button(screen, 'btn', t('burst.lose'), () => (owner === seat
          ? showHandover(seat, tag(), () => showLose(seat, tag())) : showLose(owner, tag()))));
      },
    });
  }

  /* Frame 126: face down for the owner of the surprise, face up for a player who opened their own. */
  function showLose(chooser, tag) {
    const { loser, boxes } = state.loss, own = chooser === loser;
    show({
      tag, moment: own ? 'pick' : 'hide',
      // an own hand is private: Back passes the phone again
      ...(own && { back: () => showHandover(chooser, tag, () => showLose(chooser, tag)) }),
      paint(body, foot, screen) {
        if (own) coverOnHide(doc, shell, screen, () => showHandover(chooser, tag, () => showLose(chooser, tag)));
        const nodes = boxes.map((kind, i) => (own ? known(kind, i) : drawn('button', '', closedBox(i))));
        if (!own) nodes.forEach((node, i) => node.setAttribute('aria-label', t('box.nth', { n: i + 1 })));
        if (!own) add(body, art(face(faceName(loser), { width: 84, height: 84 })));
        add(body, own ? head(t('drop.head'), t('drop.sub')) : head(t('lose.head', { name: name(loser) }), t('lose.sub')),
          boxRow(screen, foot, nodes, t(own ? 'drop.go' : 'lose.go'), i => {
            state = loseBox(state, chooser, i, random, played());
            if (state.phase !== 'over' && publicView(state).seats[loser].out) showGuess(loser);
            else nextRound();
          }));
      },
    });
  }

  /* A player without boxes watches and says who will win. */
  function showGuess(seat) {
    const view = publicView(state);
    show({
      paint(body, foot, screen) {
        add(body, head(t('guess.head', { name: name(seat) }), t('guess.sub')),
          add(el('div', 'names'), ...seats.filter(other => !view.seats[other].out).map(other =>
            add(onTap(screen, drawn('button', 'name', face(faceName(other), { width: 60, height: 60 })), () => {
              state = guessWinner(state, seat, other);
              nextRound();
            }), el('b', '', name(other))))));
      },
    });
  }

  /* Frame 128. */
  function showWon(seat, boxes) {
    const view = publicView(state), left = view.seats[seat].boxes;
    const near = seats.filter(other => !view.seats[other].out && view.wins[other] > 0).length > 1;
    show({
      moment: 'win',
      paint(body, foot, screen) {
        const tally = el('div', 'tally');
        tally.setAttribute('style', `--n:${columns}`);
        for (const other of seats) {
          const cell = add(drawn('span', other === seat ? 'hot' : '', face(faceName(other), { width: 40, height: 40 })),
            el('small', '', name(other)), el('b', '', t('wins', { n: view.wins[other] })));
          if (other === seat) add(cell, el('em', '', t('wins.up', { n: 1 })));
          add(tally, cell);
        }
        add(body, art(wonArt(faceName(seat), boxes)),
          head(t(left <= FEW_BOXES ? 'won.back' : 'won.head', { name: name(seat) }), t('won.sub', { count: countWord(left) })), tally);
        add(foot, button(screen, 'btn', t(near ? 'won.last' : 'won.next'), showSpecial));
      },
    });
  }

  const allNames = list => list.map(seat => t('name', { name: name(seat) })).join(', ');
  const total = row => Object.values(row ?? {}).reduce((sum, n) => sum + n, 0);

  /* Frame 129. */
  function showWinner() {
    const result = summary(state), { winners } = result, [first] = winners;
    const lost = total(result.tricked[first]), won = result.wins[first];
    show({
      moment: 'win',
      paint(body, foot, screen) {
        if (winners.length === 1) {
          add(body, art(crowned(faceName(first))), head(t('end.one', { name: name(first) }), won === 0 ? t('end.stayed')
            : t(lost ? 'end.tricked' : 'end.clean', { lost: lost && countWord(lost), won: countWord(won) })));
        } else {
          add(body, add(el('div', 'crowns'), ...winners.map(seat => drawn('span', '', crowned(faceName(seat))))),
            head(t('end.many', { names: allNames(winners) }), t('end.time')));
        }
        add(foot, button(screen, 'btn', t('end.go'), () => showPair(result)));
      },
    });
  }

  /* Frame 130: whose surprise was opened most often, and by whom. */
  function showPair(result) {
    const [winner] = result.winners, trick = topPair(result.tricked), trust = topPair(result.trust);
    const best = ending.best?.(winner) ?? null;
    const [kind, picture, seat, other] = trick ? ['trick', 'spark', trick[1], trick[0]] : trust ? ['trust', 'heart', trust[0], trust[1]]
      : best !== null ? ['best', 'heart', winner, best] : ['any', 'heart', winner, seats.find(id => id !== winner)];
    const here = () => showPair(result), done = () => showSummary(result, seat, here);
    const line = ending.tieLine?.(seat, other) ?? '';
    const sub = line && kind === 'trick' ? `${t('pair.still')} ${line}.` : line; // frame 130
    const cards = typeof ending.cards === 'function' ? ending.cards(seat) : ending.cards;
    show({
      title: ending.pairTitle?.(seat) ?? t('pair.title', { name: name(seat) }), tag: null, back: showWinner, moment: 'win',
      paint(body, foot, screen) {
        add(body, art(endArt(picture, [faceName(seat), faceName(other)])), head(t(`pair.${kind}`), sub));
        if (cards > 1) {
          add(body, add(labelled(el('div', 'dots'), t('pair.dots', { total: cards })),
            ...Array.from({ length: cards }, (_, i) => el('i', i ? '' : 'on'))));
        }
        add(foot, button(screen, 'btn', t('pair.next'), () => (ending.onNext ? ending.onNext(seat, done, here) : done())));
      },
    });
  }

  /* Frame 131: only counts of who opened whose boxes. */
  function showSummary(result, selected, back) {
    over = true;
    const { winners, wins, rounds, surprises, trust, tricked, guesses } = result, [first] = winners;
    const again = seat => showSummary(result, seat, back);
    const left = publicView(state).seats[first].boxes;
    show({
      title: t('sum.title'), back, moment: 'win',
      paint(body, foot, screen) {
        body.className = 'body box-game';
        const sum = el('div', 'sum'), whos = el('div', 'whos'), rows = el('ul', 'rows');
        for (const seat of seats) {
          const who = onTap(screen, drawn('button', '', face(faceName(seat), { width: 34 })), () => again(seat));
          who.setAttribute('aria-pressed', String(seat === selected));
          who.setAttribute('aria-label', t('sum.who', { name: name(seat) }));
          add(whos, add(who, el('span', '', name(seat))));
        }
        const row = (who, small, strong, sub, times) => {
          const line = add(el('li'), drawn('span', who.length > 1 ? 'pic pic--two' : 'pic', who.map(seat => face(faceName(seat), { width: 32, height: 32 })).join('')),
            add(el('span'), el('small', '', small), el('strong', '', strong), el('small', '', sub)));
          return times ? add(line, el('em', '', t('sum.times', { n: times }))) : line;
        };
        const trusted = topPair(trust), trick = topPair(tricked);
        if (trusted) {
          const [opener, owner, n] = trusted;
          const sub = tricked[opener]?.[owner] ? t('sum.trust.some', { name: name(owner), n }) : t('sum.trust.all', { name: name(owner) });
          add(rows, row([opener, owner], t('sum.trust'), t('sum.pair', { a: name(opener), b: name(owner) }), sub, n));
        }
        if (trick) {
          const [opener, owner, n] = trick;
          add(rows, row([owner, opener], t('sum.trick'), t('sum.pair', { a: name(owner), b: name(opener) }),
            t('sum.trick.sub', { name: name(owner), count: countWord(n) }), n));
        }
        const right = seats.filter(seat => winners.includes(guesses[seat]));
        if (right.length) add(rows, row(right.slice(0, 2), t('sum.guess'), allNames(right), t('sum.guess.sub')));
        const stat = (big, small) => add(el('span'), el('b', '', big), el('small', '', small));
        const record = add(el('section', 'box'), add(el('h4'), drawn('span', 'pic', prop('surpriseBox', { width: 42, height: 32 })), el('span', '', t('sum.record'))),
          add(el('div', 'stats'), stat(t('sum.rounds', { n: rounds.length }), t('sum.rounds.sub')),
            stat(t('sum.surprises', { n: surprises }), t('sum.surprises.sub')),
            stat(t('wins', { n: wins[first] }), winners.length > 1 ? t('sum.wins.all') : t('sum.wins.sub', { name: name(first) }))));
        if (rows.children.length) add(record, rows);
        add(sum, whos, add(el('div', 'shead'), drawn('span', '', face(faceName(first), { width: 72, height: 72 })),
          winners.length > 1 ? head(t('sum.many', { names: allNames(winners) }), t('end.time'))
            : head(t('sum.one', { name: name(first) }), left <= FEW_BOXES ? t('sum.turned', { count: countWord(left) }) : t('sum.kept', { n: left }))), record);
        const fooled = seats.filter(seat => tricked[selected]?.[seat] || tricked[seat]?.[selected]);
        ending.paint?.(sum, selected, () => again(selected), { seats: fooled, text: t('sum.best.note') });
        add(body, sum);
        add(foot, button(screen, 'btn', t('sum.again'), begin),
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
