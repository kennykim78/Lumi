/* Balloon, frames 132, 133 and 135-144 of the approved mockup (134, the waiting room, is built elsewhere).
 * Everybody plays on an own phone. This module never holds the state: a `table` does, and tells each phone only
 * what rules/balloon.js publicView() allows.
 * The lobby offers this game only when the server answers for it (table.js).
 * All words come from content/ko/_play/balloon.json and parts.json. */
import { useSheet } from '../shell.js';
import { BALLOONS } from '../rules/balloon.js';
import { endArt, face, FACE_NAMES, prop } from '../art/base.js';
import { crowned } from '../art/stage.js';
import { lobbyText } from './lobby.js';
import { openSheet } from './sheet.js';
import { balloonIcon, chuteIcon, coverArt, duoIcon, howArt, leftIcon, popArt, saveArt, skyArt, starIcon,
  ticketIcon } from './balloon-art.js';
import { keepAwake } from './awake.js';

const COUNT_WORDS = 10;
/* How long the pop is shown before the picking page opens by itself. */
const PICK_AFTER_MS = 2200;

/**
 * @param {object} options
 * @param {object} options.shell mounted play shell
 * @param {object} options.pack loaded balloon pack
 * @param {object} options.parts loaded parts pack
 * @param {{ name: string }[]} options.players 2 to 8; player ids in the game are their indexes
 * @param {number} options.me index of the player holding this phone
 * @param {object} options.table holds the game: view(me) (publicView, null before the start), start(me),
 *   choose(me, 'go'|'off'), save(me, who|null), next(me), summary() once over, subscribe(fn) → unsubscribe.
 *   It also owns the time limits.
 * @param {object} [options.ending] the shared ending, as in bomb.js
 * @param {() => void} [options.onBack] back on frame 132; without it the shell closes
 * @param {() => void} [options.onDecide] opens the together game from frame 144; without it onOtherGame is offered
 * @param {() => void} [options.onOtherGame] without it the shell closes
 * @param {boolean} [options.guest] a guest phone: frame 144 has only the new-game button (Kenny 12/25)
 */
export function openBalloon({ shell, pack, parts, players, me, table, ending = {}, onBack = null, onDecide = null,
  onOtherGame, guest = false, doc = document }) {
  const words = { ...pack.ui.label, ...pack.ui.sentence };
  const t = (key, vars = {}) => {
    if (!Object.hasOwn(words, key)) throw new Error(`play balloon: no text "${key}"`);
    return words[key].replace(/\{(\w+)\}/g, (_, name) => String(vars[name]));
  };
  const part = lobbyText(parts);
  const seats = players.map((_, index) => index);
  const name = seat => players[seat].name;
  const faceName = seat => FACE_NAMES[seat % FACE_NAMES.length];
  const countWord = n => (n <= COUNT_WORDS ? t(`count.${n}`) : String(n));
  const allNames = list => list.map(seat => t('name', { name: name(seat) })).join(', ');
  const faceOf = (seat, size) => face(faceName(seat), { width: size, height: size });

  useSheet('play-balloon.css', doc);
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
  const art = (markup, className = 'art') => drawn('div', className, markup);
  const scene = (markup, label) => labelled(art(markup, 'scene scene--day'), label);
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
  const countTag = () => shell.countTag(players.length, t('people', { n: players.length }));

  /* `joined`: this phone is on the game's pages, so news from the table repaints it. `painted` is what the page
   * on screen was drawn from. `picking`: the picking page is open. */
  let joined = false, painted = '', picking = false;

  function show({ title = t('title'), tag = countTag(), mid = false, back = showStart, paint }) {
    shell.show({
      title, tag, onBack: back,
      paint(body, foot, screen) {
        body.className = mid ? 'body body--mid balloon-game' : 'body balloon-game';
        paint(body, foot, screen);
      },
    });
  }

  /** The page of the running game. Repaints only when something on it can have changed. */
  function render(force = false) {
    const view = table.view(me);
    if (!view) return;
    const key = [view.balloon, view.turn, view.phase, view.mine, view.targets.join(), view.saves.length, view.riders.join()].join('|');
    if (!force && key === painted) return;
    painted = key;
    if (view.phase !== 'pop') picking = false;
    if (view.phase === 'choose') return showRide(view);
    if (view.phase === 'moved') return showOff(view);
    if (view.phase === 'pop') return picking && view.targets.length ? showPick(view) : showPop(view);
    return view.phase === 'saved' ? showSaved(view) : showWinner();
  }
  shell.onCleanup(table.subscribe(() => { if (joined) render(); }));
  const join = () => { joined = true; render(true); };

  /* Frames 132 and 133. */
  function showStart() {
    joined = false;
    const view = table.view(me);
    show({
      back: onBack, mid: true,
      paint(body, foot, screen) {
        add(body, labelled(art(coverArt(seats.slice(0, 3).map(faceName))), t('art.cover')),
          head(t('start.head'), t('start.sub')));
        const how = button(screen, 'quiet', t('how.button'), () => {
          const list = add(el('ol', 'how'), ...howArt().map((icon, i) => add(drawn('li', '', icon), el('span', '', t(`how.${i + 1}`)))));
          openSheet({ shell, doc, body, opener: how, title: t('how'), content: [list], done: t('how.done') });
        });
        add(foot, button(screen, 'btn', t('start.go'), () => { joined = true; painted = ''; table.start(me); render(); }),
          ...(view && view.phase !== 'over' ? [button(screen, 'quiet', part('resume'), join)] : []), how);
      },
    });
  }

  /* The two tiles of frames 135 and 136. A choice is made once and shown pressed until all have chosen. */
  function tiles(screen, view) {
    const tile = (choice, icon, text) => {
      const node = add(onTap(screen, drawn('button', 'tile', icon), () => table.choose(me, choice)), el('b', '', text));
      node.setAttribute('aria-pressed', String(view.mine === choice));
      node.disabled = view.mine !== null;
      return node;
    };
    return add(el('div', 'two'), tile('go', balloonIcon(84), t('go')), tile('off', chuteIcon(84), t('getoff')));
  }

  /* Totals of everybody (frames 137, 140, 141). */
  function tally(view, hot, note) {
    const row = el('div', 'tally');
    row.setAttribute('style', `--n:${Math.min(seats.length, 4)}`);
    return add(row, ...seats.map(seat => {
      const cell = add(drawn('span', hot.includes(seat) ? 'hot' : '', faceOf(seat, 40)),
        el('small', '', name(seat)), el('b', '', String(view.bank[seat] + view.carried[seat])));
      const text = note(seat);
      if (text) add(cell, el('em', '', text));
      return cell;
    }));
  }
  const gain = view => seat => (view.gained[seat] ? t('up', { n: view.gained[seat] }) : '');

  /* Frames 135, 136 and 141. */
  function showRide(view) {
    const { riders, event } = view, aboard = riders.includes(me), crow = event.kind === 'crow';
    const alone = riders.length === 1 && !crow;
    /* Frame 141 draws everybody who got off still floating down. */
    const off = alone ? seats.filter(seat => !riders.includes(seat)) : [];
    const sky = () => scene(skyArt({ kind: event.kind, riders: riders.map(faceName), off: off.map(faceName) }),
      t(crow ? 'art.crow' : 'art.stars'));
    show({
      paint(body, foot, screen) {
        add(body, sky());
        if (alone) {
          const [last] = riders;
          add(body, head(t('alone.head', { name: name(last) }), t('alone.sub', { n: event.n })), tally(view, riders, gain(view)));
          if (aboard) add(foot, button(screen, 'btn', t('alone.off'), () => table.choose(me, 'off')),
            button(screen, 'quiet', t('go'), () => table.choose(me, 'go')));
          return;
        }
        add(body, crow ? head(t('crow.head'), t('crow.sub')) : head(t('stars.head', { n: event.n })));
        if (!crow) {
          const cell = (icon, value, label) => add(drawn('span', '', icon), el('b', '', value), el('small', '', label));
          add(body, add(el('div', 'bag'), cell(starIcon(34), t('stars', { n: view.carried[me] }), t('bag.mine')),
            cell(leftIcon(34), t('stars', { n: view.left }), t('bag.left')),
            cell(ticketIcon(34), t('tickets', { n: view.tickets }), t('bag.ticket'))));
        }
        if (aboard) add(body, tiles(screen, view));
      },
    });
  }

  /* After a balloon the next one goes up; after the third there is nothing left to fly. */
  const onward = view => t(view.balloon < BALLOONS ? 'again' : 'alone.off');
  const step = () => table.next(me);

  /* Frame 137. */
  function showOff(view) {
    const { off, riders } = view;
    show({
      paint(body, foot, screen) {
        add(body, scene(skyArt({ kind: null, riders: riders.map(faceName), off: off.map(faceName) }), t('art.off')),
          head(t('off.head', { names: allNames(off) }), t('off.sub', { n: view.took, left: view.gained[off[0]] })),
          tally(view, off, seat => (off.includes(seat) ? t('off') : '')));
        add(foot, button(screen, 'btn', riders.length ? t('off.more') : onward(view), step));
      },
    });
  }

  /* Frame 138. */
  function showPop(view) {
    const { fallen, lost } = view, fell = fallen.includes(me);
    show({
      paint(body, foot, screen) {
        add(body, scene(popArt(fallen.map(faceName)), t('art.pop')),
          head(t('pop.head'), t('pop.sub', { n: lost[fell ? me : fallen[0]] })),
          labelled(art(ticketIcon(56)), t('art.ticket')));
        /* Nobody left who could use a ticket: the page waits to be turned. */
        if (!view.waiting) add(foot, button(screen, 'btn', onward(view), step));
        else if (fell) {
          const plead = button(screen, 'btn', t('pop.plead'), () => { picking = true; showPick(view); });
          plead.disabled = !view.targets.length;
          add(foot, plead);
        } else if (view.targets.length) screen.later(() => { picking = true; showPick(view); }, PICK_AFTER_MS);
      },
    });
  }

  /* Frame 139. */
  function showPick(view) {
    const { targets } = view;
    let chosen = targets[0];
    /* The frame names the holder; the shared turn tag counts turns, and there are none here. */
    const tag = add(drawn('span', 'tag tag--who', faceOf(me, 24)), el('span', '', name(me)));
    show({
      tag, mid: true,
      paint(body, foot, screen) {
        const go = button(screen, 'btn', t('save.go', { name: name(chosen) }), () => table.save(me, chosen));
        const nodes = targets.map(seat => add(onTap(screen, drawn('button', 'name', faceOf(seat, 60)), () => {
          chosen = seat;
          go.textContent = t('save.go', { name: name(seat) });
          nodes.forEach((node, i) => node.setAttribute('aria-pressed', String(targets[i] === seat)));
        }), el('b', '', name(seat))));
        nodes.forEach((node, i) => node.setAttribute('aria-pressed', String(i === 0)));
        add(body, labelled(art(ticketIcon(110)), t('art.ticket')), head(t('save.head'), t('save.sub')), add(el('div', 'names'), ...nodes));
        add(foot, go, button(screen, 'quiet', t('save.keep'), () => table.save(me, null)));
      },
    });
  }

  /* Frame 140: the first save is the one told; every saved one is marked in the totals. */
  function showSaved(view) {
    const [{ by, who }] = view.saves;
    show({
      paint(body, foot, screen) {
        add(body, scene(saveArt(faceName(by), faceName(who)), t('art.save')),
          head(t('saved.head', { helper: name(by), name: name(who) }), t('saved.sub', { name: name(who), n: Math.ceil(view.lost[who] / 2) })),
          tally(view, view.saves.map(row => row.who), gain(view)));
        add(foot, button(screen, 'btn', onward(view), step));
      },
    });
  }

  /* Frame 142. */
  function showWinner() {
    const result = table.summary(), { winners } = result;
    show({
      mid: true,
      paint(body, foot, screen) {
        const crowns = winners.length === 1 ? art(crowned(faceName(winners[0])))
          : add(el('div', 'crowns'), ...winners.map(seat => drawn('span', '', crowned(faceName(seat)))));
        add(body, labelled(crowns, t('art.winner')),
          head(t('end.head', { names: allNames(winners) }), result.comeback ? t('end.comeback') : ''));
        add(foot, button(screen, 'btn', t('end.go'), () => showPair(result)));
      },
    });
  }

  /* Frame 143: who this phone's player rode with the longest. */
  function showPair(result) {
    const { other, n } = result.partner[me];
    const here = () => showPair(result), done = () => showSummary(result, me, here);
    const cards = typeof ending.cards === 'function' ? ending.cards(me) : ending.cards;
    show({
      title: ending.pairTitle?.(me) ?? t('pair.title', { name: name(me) }), tag: null, mid: true, back: showWinner,
      paint(body, foot, screen) {
        add(body, art(endArt('heart', [faceName(me), faceName(other)])),
          head(t('pair.head'), t('pair.sub', { name: name(other), count: countWord(n) })));
        if (cards > 1) {
          add(body, add(labelled(el('div', 'dots'), t('pair.dots', { total: cards })),
            ...Array.from({ length: cards }, (_, i) => el('i', i ? '' : 'on'))));
        }
        add(foot, button(screen, 'btn', t('pair.next'), () => (ending.onNext ? ending.onNext(me, done, here) : done())));
      },
    });
  }

  /* Frame 144. */
  function showSummary(result, selected, back) {
    const { winners, bank, saves, longest } = result, [first] = winners;
    const again = seat => showSummary(result, seat, back);
    /* "Climbed to the end alone": the winner was the only one to get off the last balloon. */
    const last = table.view(me).history.at(-1)?.last ?? [];
    const lone = winners.length === 1 && last.length === 1 && last[0] === first;
    const most = Math.max(1, bank[first]);
    show({
      title: t('sum.title'), back,
      paint(body, foot, screen) {
        const sum = el('div', 'sum'), whos = el('div', 'whos');
        for (const seat of seats) {
          const who = onTap(screen, drawn('button', '', face(faceName(seat), { width: 34 })), () => again(seat));
          who.setAttribute('aria-pressed', String(seat === selected));
          who.setAttribute('aria-label', t('sum.who', { name: name(seat) }));
          add(whos, add(who, el('span', '', name(seat))));
        }
        const section = (icon, title, ...rows) => add(el('section', 'box'),
          add(el('h4'), drawn('span', 'pic', icon), el('span', '', title)), ...rows);
        const bars = add(el('div', 'bars'), ...[...seats].sort((a, b) => bank[b] - bank[a]).map(seat => {
          const bar = el('i');
          bar.setAttribute('style', `--w:${Math.round((bank[seat] / most) * 100)}%`);
          return add(drawn('div', '', faceOf(seat, 34)), el('b', '', name(seat)), bar, el('em', '', t('stars', { n: bank[seat] })));
        }));
        const stars = section(prop('balloon', { width: 42, height: 32 }), t('sum.stars'), bars);
        if (saves.length) {
          add(stars, add(el('ul', 'rows'), ...saves.map(({ by, who }) => add(el('li'), drawn('span', 'pic', ticketIcon(46)),
            add(el('span'), el('small', '', t('sum.saved')), el('strong', '', t('sum.saved.row', { helper: name(by), name: name(who) })))))));
        }
        const [a, b] = longest.pair;
        const together = section(duoIcon(faceName(a), faceName(b), 30), t('sum.long'),
          add(el('ul', 'rows'), add(el('li'), drawn('span', 'pic pic--two', faceOf(a, 32) + faceOf(b, 32)),
            add(el('span'), el('small', '', t('sum.long.row')), el('strong', '', t('sum.long.pair', { a: name(a), b: name(b) }))),
            el('em', '', t('steps', { n: longest.n })))));
        add(sum, whos, add(el('div', 'shead'), drawn('span', '', faceOf(first, 72)),
          head(t('end.head', { names: allNames(winners) }), lone ? t('sum.alone') : '')), stars, together);
        ending.paint?.(sum, selected, () => again(selected), { seats: [result.partner[selected].other], text: t('sum.best.note') });
        add(body, sum);
        add(foot, button(screen, 'btn', t('sum.again'), () => { joined = true; painted = ''; table.start(me); render(); }),
          ...(guest ? [] : [onDecide ? button(screen, 'quiet', t('sum.decide'), onDecide)
            : button(screen, 'quiet', t('sum.other'), () => (onOtherGame ? onOtherGame() : shell.exit()))]));
      },
    });
  }

  showStart();
  /** Opened again from the list: true when a running game is still here. */
  function reopen() {
    const view = table.view(me);
    if (!view || view.phase === 'over') return false;
    showStart();
    return true;
  }
  /* join: straight to the running page, for a phone that did not start the game itself. */
  return { showStart, reopen, join };
}
