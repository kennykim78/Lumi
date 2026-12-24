/* Guess-my-mind screens, frames 145-156 of the approved mockup, with one phone passed around.
 * Game state is memory only; the draw keeps its seen list on the phone. All words come from
 * content/ko/_play/guess-my-mind.json and parts.json.
 * The main player's answer and the others' guesses stay in the rules state: nothing marks an option
 * until the answer is opened. */
import { useSheet } from '../shell.js';
import { coverOnHide } from './hold.js';
import { PLAYERS, bet, callable, canBet, choose, createGame, currentTurn, guess, isOver, noCall, outcome, phase, pick, rest, reveal,
  shown, summary, waiting } from '../rules/mind.js';
import { createDraw } from '../draw.js';
import { face, prop, endArt, FACE_NAMES } from '../art/base.js';
import { equal, icon, party, spotlight } from '../art/mind.js';
import { answerPictures } from './mind-picks.js';
import { endsInConsonant, lobbyText } from './lobby.js';
import { carry } from './paused.js';
import { receiveText } from './handover.js';
import { openSheet } from './sheet.js';
import { keepAwake } from './awake.js';
import { isSpicyOptedOut } from '../../settingsStore.js';

const BUCKETS = ['inner', 'seen', 'if', 'likes', 'number'];
/* Frame 5's answers (lobby MOODS). Anything else, 'auto' included, prefers nothing. */
const MOOD_BUCKETS = { fun: ['likes', 'number'], tease: ['seen', 'if'], heart: ['inner', 'if'] };

/**
 * `count` questions, at least half of them (rounded up) from the mood's buckets. A preference only: the pool is
 * many times the session, nothing outside `count` is marked, and the draw's own order is kept.
 */
export function pickForMood(draw, mood, count) {
  const liked = MOOD_BUCKETS[mood];
  if (!liked) return draw.pick(count);
  const pool = draw.pick(count * 6);
  const half = Math.ceil(count / 2);
  const take = new Set([
    ...pool.filter(item => liked.includes(item.bucket)).slice(0, half),
    ...pool.filter(item => !liked.includes(item.bucket)).slice(0, count - half),
  ]);
  for (const item of pool) if (take.size < count) take.add(item);
  return pool.filter(item => take.has(item));
}

/** The question buckets of this game: romance and close-friend ones only with their flags. */
export function bucketsOf(pack, close, flags = {}) {
  const names = [...BUCKETS, ...(flags.v2PlayRomance === true ? ['romance'] : [])];
  const out = Object.fromEntries(names.filter(name => pack.buckets[name]).map(name => [name, pack.buckets[name]]));
  if (flags.v2PlayClose === true && close?.buckets.close) out.close = close.buckets.close;
  return out;
}

const faceName = seat => FACE_NAMES[seat % FACE_NAMES.length];
const mark = (d, color) => `<svg viewBox="0 0 48 48" width="56" height="56" aria-hidden="true">`
  + `<path d="${d}" fill="none" stroke="var(--${color})" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const CHECK = mark('M10 25l10 10 19-21', 'primary');
const CROSS = mark('M13 13l22 22M35 13 13 35', 'mascot-moon-ink');

/**
 * @param {object} options
 * @param {object} options.shell mounted play shell
 * @param {object} options.pack loaded guess-my-mind pack
 * @param {object} [options.close] the close-friend pack, used only with flags.v2PlayClose
 * @param {object} [options.parts] loaded parts pack (turn words)
 * @param {{ name: string }[]} options.players 2 to 8 (one phone)
 * @param {number[]} [options.order] seat order as player indexes (lobby setup.order)
 * @param {{ v2PlayRomance?: boolean, v2PlayClose?: boolean }} [options.flags]
 * @param {object} [options.ending] the shared ending (job A6), all optional:
 *   best(index) = the compatibility partner of that player, null without a birthday
 *   (no partner: frames 148 and 150 are skipped); cards(index) = number of cards (dots);
 *   pairTitle(index) = title of frame 155; onNext(index, showSummary, showPair) shows the other cards;
 *   paint(box, index, redo, mark) adds the shared blocks to frame 156.
 * @param {() => void} [options.onBack] back on frame 145; without it the shell closes
 * @param {() => void} [options.onDecide] opens the together game from frame 156; without it onOtherGame is offered
 * @param {() => void} [options.onOtherGame]
 * @param {object} [options.storage] for the seen list; the phone's by default
 */
export function openMind({ shell, pack, close = null, parts, players, order = null, flags = {}, mood = null,
  ending = {}, earlier = null, onBack = null, onDecide = null, onOtherGame, random = Math.random, storage, doc = document }) {
  if (players.length < PLAYERS.min || players.length > PLAYERS.max) throw new RangeError('play mind: 2 to 8 players');
  const words = { ...pack.ui.label, ...pack.ui.sentence };
  const t = (key, vars = {}) => {
    if (!Object.hasOwn(words, key)) throw new Error(`play mind: no text "${key}"`);
    // {br} is the line break of a two-line heading.
    return words[key].replace(/\{(\w+)\}/g, (_, name) => (name === 'br' ? '\n' : String(vars[name])));
  };
  const part = lobbyText(parts);
  const seats = order ? [...order] : players.map((_, index) => index);
  const two = players.length === 2;
  const name = seat => players[seat].name;
  let buckets = bucketsOf(pack, isSpicyOptedOut() ? null : close, flags);
  /* Asked each time: a paused game dealt with close questions is dropped after an opt-out. */
  const dropClose = () => {
    if (!buckets.close || !isSpicyOptedOut()) return false;
    buckets = bucketsOf(pack, null, flags);
    resume = null;
    return true;
  };
  const item = question => buckets[question.kind].items.find(entry => entry.n === question.id);
  const partnerOf = seat => (two ? null : ending.best?.(seat) ?? null);
  let state = null, draw = null, drawn_ = [];

  useSheet('play-mind.css', doc);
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
  const held = carry(earlier, () => (resume && !over ? () => (dropClose() ? showStart() : resume()) : null));
  /** Back from a screen without its own `back`: the start page, which then offers this same screen again. */
  function show(options) {
    const { title = t('title'), tag = null, paint, back = () => { resume = () => show(options); showStart(); } } = options;
    shell.show({
      title, tag, onBack: back,
      paint(body, foot, screen) {
        body.className = 'body mind';
        paint(body, foot, screen);
      },
    });
  }
  const middle = body => { body.className = 'body body--mid mind'; };
  const countTag = () => shell.countTag(players.length, t('count', { n: players.length }));
  const faceSpan = (seat, width) => drawn('span', '', face(faceName(seat), { width }));
  /** The large face; `moment` is a motion of play.css that belongs to the screen, whatever was answered. */
  const big = (seat, moment) => drawn('div', `art ${moment}`, face(faceName(seat), { width: 84 }));
  const faces = (art, ...list) => drawn('div', 'art', art(...list.map(faceName)));
  /** A big tile: the picture, then its words. */
  const tile = (screen, art, key, fn) => {
    const node = button(screen, 'tile', '', fn);
    node.innerHTML = art;
    return add(node, el('b', '', t(key)));
  };

  /* Frames 145 and 146. */
  function showStart() {
    if (held.moved()) return;
    dropClose();
    const again = held.paused();
    show({
      tag: countTag(), back: onBack,
      paint(body, foot, screen) {
        middle(body);
        add(body, add(el('div', 'art'), drawn('span', 'disc disc--s', icon('heart', 84))),
          head(t('start.head'), t('start.sub', { name: name(seats[0]) })));
        const how = button(screen, 'quiet', t('how.button'), () => {
          const betting = seats.some(seat => partnerOf(seat) !== null);
          const lines = [['how.hide', 'lock'], ['how.guess', 'thought'], ...(betting ? [['how.bet', 'heart']] : []),
            [two ? 'how.two' : 'how.call', 'hand']];
          const list = el('ol', 'how');
          lines.forEach(([key, art]) => add(list, add(el('li'), drawn('span', '', icon(art)), el('span', '', t(key)))));
          openSheet({ shell, doc, body, opener: how, title: t('how'), content: [list], done: t('how.done') });
        });
        add(foot, button(screen, 'btn', t('start.button'), start),
          ...(again ? [button(screen, 'quiet', part('resume'), () => (dropClose() ? showStart() : again()))] : []), how);
      },
    });
  }

  function start() {
    draw = createDraw({
      pack: { game: pack.game, buckets }, buckets: Object.keys(buckets), storage,
      seed: Math.floor(random() * 0xffffffff), romance: flags.v2PlayRomance === true,
    });
    drawn_ = pickForMood(draw, mood, players.length);
    over = false;
    held.forget();
    state = createGame({
      players: seats,
      questions: drawn_.map(entry => ({ kind: entry.bucket, id: entry.n })),
      partners: Object.fromEntries(seats.map(seat => [seat, partnerOf(seat)])),
    });
    showMain();
  }

  /** Header tag of a private screen: whose it is, and which of how many. */
  function turnTag(seat) {
    const turn = currentTurn(state);
    let n = turn.number, total = turn.total;
    if (seat !== turn.main) {
      const others = seats.filter(other => other !== turn.main);
      n = others.indexOf(seat) + 1;
      total = others.length;
    }
    const tag = el('span', 'tag tag--who');
    tag.setAttribute('aria-label', t('turn.label', { name: name(seat), n, total }));
    return add(tag, faceSpan(seat, 24), el('span', '', part('turn.count', { n, total })));
  }

  /** Pass the phone before every private screen; then `next` paints it. A guesser may `skip` there. */
  function hand(seat, next, skip = null) {
    show({
      tag: turnTag(seat),
      paint(body, foot, screen) {
        middle(body);
        add(body, drawn('div', 'art m-hide', prop('handover')), head(part('turn.head', { name: name(seat) }), part('turn.give')));
        add(foot, button(screen, 'btn', receiveText(part, name(seat)), () => next(seat)),
          ...(skip ? [button(screen, 'quiet', part('skip'), () => skip(seat))] : []));
      },
    });
  }

  const showMain = () => hand(currentTurn(state).main, showHide);
  const handGuess = seat => hand(seat, showGuess, restGuesser);
  const showNextGuess = () => handGuess(waiting(state)[0]);
  function restGuesser(seat) {
    state = rest(state, seat);
    afterGuesser();
  }

  /** The four answers as tiles; one tap picks, the button below sends. */
  function options(screen, foot, question, label, send) {
    let picked = null;
    const box = el('div', 'pics pics--2');
    const go = button(screen, 'btn', label, () => send(picked));
    go.disabled = true;
    const pictures = answerPictures(question.kind, question.id);
    const tiles = item(question).options.map((text, i) => {
      const tile = button(screen, '', '', () => {
        picked = i;
        tiles.forEach((other, j) => other.setAttribute('aria-pressed', String(j === i)));
        go.disabled = false;
      });
      tile.setAttribute('aria-pressed', 'false');
      if (pictures) tile.innerHTML = pictures[i];
      add(tile, el('span', '', text.replace(/\.$/, '')));
      add(box, tile);
      return tile;
    });
    add(foot, go);
    return box;
  }

  /* Frame 147: only the main player looks. */
  function showHide(seat) {
    const { question } = currentTurn(state);
    draw.mark(drawn_[currentTurn(state).number - 1]);
    show({
      tag: turnTag(seat), back: showMain,
      paint(body, foot, screen) {
        coverOnHide(doc, shell, screen, showMain);
        add(body, big(seat, 'm-peek'), head(item(question).text, t('hide.sub', { name: name(seat) })));
        add(body, options(screen, foot, question, t('hide.button'), picked => {
          state = choose(state, picked);
          if (currentTurn(state).partner === null) showNextGuess();
          else showPartner();
        }));
      },
    });
  }

  /* Frame 148: the compatibility speaks first. */
  function showPartner() {
    const { main, partner } = currentTurn(state);
    show({
      tag: countTag(),
      paint(body, foot, screen) {
        middle(body);
        add(body, faces((...list) => endArt('heart', list), main, partner), head(t('partner.head', { name: name(partner), main: name(main) }), t('partner.sub')));
        add(foot, button(screen, 'btn', t('partner.button'), showNextGuess));
      },
    });
  }

  function afterGuesser() {
    if (phase(state) === 'guess') showNextGuess();
    else if (phase(state) === 'counter') hand(currentTurn(state).main, showCall);
    else showAnswer();
  }

  /* Frame 149. */
  function showGuess(seat) {
    const { main, question } = currentTurn(state);
    show({
      tag: turnTag(seat), back: () => handGuess(seat),
      paint(body, foot, screen) {
        coverOnHide(doc, shell, screen, () => handGuess(seat));
        add(body, big(main, 'm-hide'), head(item(question).text, t('guess.sub', { name: name(main) })));
        add(body, options(screen, foot, question, t('guess.button'), picked => {
          state = guess(state, seat, picked);
          if (canBet(state, seat)) showBet(seat);
          else afterGuesser();
        }));
        add(foot, button(screen, 'quiet', t('skip.question'), () => restGuesser(seat))); // frame 7
      },
    });
  }

  /* Frame 150: straight after the guess, on the same phone turn. */
  function showBet(seat) {
    const { partner } = currentTurn(state);
    show({
      tag: turnTag(seat), back: () => hand(seat, showBet),
      paint(body, foot, screen) {
        middle(body);
        const send = right => () => {
          state = bet(state, seat, right);
          afterGuesser();
        };
        add(body, faces(spotlight, partner), head(t('bet.head', { name: name(partner) }), t('bet.sub')),
          add(el('div', 'two'), tile(screen, icon('heart', 84), 'bet.yes', send(true)), tile(screen, icon('question', 84), 'bet.no', send(false))));
      },
    });
  }

  /* Frame 151: the main player strikes back. */
  function showCall(seat) {
    const others = two ? seats.filter(other => other !== seat) : callable(state);
    show({
      tag: turnTag(seat), back: () => hand(seat, showCall),
      paint(body, foot, screen) {
        middle(body);
        const send = call => {
          state = pick(state, call);
          showAnswer();
        };
        add(body, big(seat, 'm-peek'), head(two ? t('call.two', { name: name(others[0]) }) : t('call.head'), t('call.sub')));
        if (two) {
          add(body, add(el('div', 'two'), tile(screen, CHECK, 'call.right', () => send(true)), tile(screen, CROSS, 'call.wrong', () => send(false))));
          return;
        }
        let picked = null;
        const box = el('div', 'names');
        const go = button(screen, 'btn', t('call.wait'), () => send(picked));
        go.disabled = true;
        const tiles = others.map(other => {
          const node = button(screen, 'name', '', () => {
            picked = other;
            tiles.forEach((tile, i) => tile.setAttribute('aria-pressed', String(others[i] === other)));
            go.disabled = false;
            go.textContent = t('call.button', { name: name(other) });
          });
          node.setAttribute('aria-pressed', 'false');
          add(node, faceSpan(other, 60), el('b', '', name(other)));
          add(box, node);
          return node;
        });
        add(body, box);
        add(foot, go);
      },
    });
  }

  const votes = (list, text, width) => add(el('div', 'votes'),
    add(el('span', 'faces'), ...list.map(seat => labelled(faceSpan(seat, width), name(seat)))), el('b', '', text));

  /* Opens the reveals of `turn` up to the nth; the last one also scores the turn. Coming back opens nothing twice. */
  const openTo = (turn, n) => { while (state.log.length < turn.number && shown(state).length < n) state = reveal(state); };
  let lastCalled = null;

  /* Frame 152: first reveal. */
  function showAnswer(turn = currentTurn(state), result = outcome(state), unasked = noCall(state)) {
    openTo(turn, 1);
    const option = item(turn.question).options[result.answer];
    show({
      tag: countTag(),
      paint(body, foot, screen) {
        middle(body);
        const said = /[!?]$/.test(option) ? option : t('answer.head', { option: option.replace(/\.$/, '') });
        // frame 152: the picture of the answer, large; a question without pictures keeps the face
        const picture = answerPictures(turn.question.kind, turn.question.id)?.[result.answer];
        add(body, picture ? drawn('div', 'art m-pic', picture) : big(turn.main, ''),
          head(said, t('answer.sub', { name: name(turn.main) })));
        add(body, result.right.length ? votes(result.right, t('right'), 40) : el('p', 'say', t('answer.none')));
        // nobody answered (two players): no right or wrong page, straight to what comes next
        if (unasked) {
          lastCalled = () => showAnswer(turn, result, true);
          add(foot, onward(screen));
        } else add(foot, result.partner === null
          ? button(screen, 'btn', t('call.open', { name: name(turn.main) }), () => showCalled(turn, result))
          : button(screen, 'btn', t('match.button'), () => showMatch(turn, result)));
      },
    });
  }

  /* Frame 153: second reveal. */
  function showMatch(turn, result) {
    openTo(turn, 2);
    const option = item(turn.question).options[result.guesses[turn.partner]];
    const choseKey = endsInConsonant(option) ? 'match.sub.consonant' : 'match.sub.vowel';
    show({
      tag: countTag(), back: () => showAnswer(turn, result),
      paint(body, foot, screen) {
        middle(body);
        add(body, faces((...list) => endArt(result.matched ? 'heart' : 'spark', list), turn.main, turn.partner), head(t(result.matched ? 'match.yes' : 'match.no'),
          t(choseKey, { name: name(turn.partner), option: option.replace(/[.!?]$/, '') })));
        add(body, result.winners.length ? votes(result.winners, t('bet.won'), 36) : el('p', 'say', t('bet.lost')));
        add(foot, button(screen, 'btn', t('call.open', { name: name(turn.main) }), () => showCalled(turn, result)));
      },
    });
  }

  function tally(delta, main) {
    const row = el('div', 'tally');
    row.setAttribute('style', `--n:${Math.min(4, seats.length)}`);
    for (const seat of seats) {
      const cell = add(el('span', delta[seat] && seat === main ? 'hot' : ''), faceSpan(seat, 40), el('small', '', name(seat)),
        el('b', '', String(state.scores[seat])));
      if (delta[seat]) add(cell, el('em', '', `+${delta[seat]}`));
      add(row, cell);
    }
    return row;
  }

  /* The way on from a scored turn: the next main player, or the ending. */
  function onward(screen) {
    const final = isOver(state);
    const label = final ? t('final.button') : t('next.button', { name: name(currentTurn(state).main) });
    return button(screen, 'btn', label, final ? showPair : showMain);
  }

  /* Frame 154: third reveal. */
  function showCalled(turn, result) {
    openTo(turn, Infinity);
    lastCalled = () => showCalled(turn, result);
    let sub;
    if (two) sub = t(!result.called ? 'called.sub.other' : result.call ? 'called.sub.right' : 'called.sub.wrong');
    else sub = t(result.called ? 'called.sub.pick' : 'called.sub.miss', { name: name(result.call) });
    const friend = two ? seats.find(seat => seat !== turn.main) : result.call;
    show({
      tag: countTag(), back: () => (result.partner === null ? showAnswer : showMatch)(turn, result),
      paint(body, foot, screen) {
        middle(body);
        add(body, result.called ? faces(party, turn.main, friend) : faces((...list) => endArt('spark', list), turn.main, friend),
          head(result.called ? t('called.yes', { name: name(turn.main) }) : t('called.no'), sub),
          tally(result.points, turn.main));
        add(foot, onward(screen));
      },
    });
  }

  /* Frame 155: today's pair of the first main player. */
  function showPair() {
    const main = seats[0];
    const { partner, today, agree } = summary(state).byPlayer[main];
    const done = () => showSummary(main);
    const title = today === null ? t('pair.none') : t(agree ? 'pair.agree' : 'pair.head', { name: name(today) });
    let sub = t('pair.sub', { main: name(main) });
    if (today === null) sub = t('pair.none.sub', { main: name(main) });
    else if (agree) sub = t('pair.agree.sub');
    else if (partner !== null) sub = t('pair.partner', { name: name(partner) });
    const cards = ending.cards?.(main) ?? 1;
    show({
      title: ending.pairTitle?.(main) ?? t('pair.title', { name: name(main) }),
      back: lastCalled,
      paint(body, foot, screen) {
        middle(body);
        add(body, today === null ? big(main, 'm-peek') : faces(equal, main, today), head(title, sub));
        if (cards > 1) {
          const dots = labelled(el('div', 'dots'), t('dots.label', { total: cards, n: 1 }));
          add(dots, ...Array.from({ length: cards }, (_, i) => el('i', i ? '' : 'on')));
          add(body, dots);
        }
        add(foot, button(screen, 'btn', t('pair.button'), () => (ending.onNext ? ending.onNext(main, done, showPair) : done())));
      },
    });
  }

  /* Frame 156. */
  function showSummary(selected) {
    over = true;
    const result = summary(state);
    const { entry, partner, today, agree } = result.byPlayer[selected];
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
        const title = today === null ? t('sum.nobody', { main: name(selected) })
          : t('sum.knows', { main: name(selected), name: name(today) });
        const words_ = el('div');
        add(words_, el('h3', '', title));
        if (partner !== null) add(words_, el('p', '', t('sum.said', { name: name(partner) })));
        add(page, whos, add(el('div', 'shead'), faceSpan(selected, 72), words_));

        const box = add(el('section', 'box'),
          add(el('h4'), drawn('span', '', prop('mindMatch', { width: 42, height: 32 })), el('span', '', t(partner === null ? 'title' : 'sum.box'))));
        if (partner !== null && today !== null) {
          const side = (key, seat) => add(el('span'), add(el('span', 'close'), faceSpan(selected, 32), faceSpan(seat, 32)),
            el('small', '', t(key)), el('b', '', t('sum.pair', { a: name(selected), b: name(seat) })));
          add(box, add(el('div', 'duo'), side('sum.partner', partner), side('sum.today', today)),
            el('p', 'say', agree ? t('sum.agree') : t('sum.differ', { name: name(partner) })));
        }
        const bars = el('div', 'bars');
        const most = Math.max(1, ...seats.map(seat => result.scores[seat]));
        for (const seat of result.ranking) {
          const bar = el('i');
          bar.setAttribute('style', `--w:${Math.round((result.scores[seat] / most) * 100)}%`);
          add(bars, add(el('div'), faceSpan(seat, 34), el('b', '', name(seat)), bar,
            el('em', '', t('points', { n: result.scores[seat] }))));
        }
        const question = item(entry.question);
        const row = add(el('li'), add(el('span', 'pic'), faceSpan(selected, 46)), add(el('span'),
          el('small', '', question.text), el('strong', '', question.options[entry.answer].replace(/\.$/, ''))));
        add(page, add(box, add(el('ul', 'rows'), row), el('h5', '', t('sum.score')), bars));
        // What this game saw, said under the best fit of the shared block.
        const missed = partner !== null && !entry.matched ? { seats: [partner], text: t('sum.missed') } : null;
        ending.paint?.(page, selected, () => showSummary(selected),
          { ...(missed ?? {}), near: { seats: today !== null ? [today] : [], text: t('sum.hit') } });
        add(body, page);
        add(foot, button(screen, 'btn', t('sum.again'), fresh), onDecide
          ? button(screen, 'quiet', t('sum.decide'), onDecide)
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
