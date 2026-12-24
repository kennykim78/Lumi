/* Ideal-type game after the cards are made: frames 76-87 of the approved mockup. A card's owner is not on any
 * screen until the chooser presses and holds (frame 79); a name kept private stays off every shared page. */
import { battleView, dealRanking, gathered, mutualPairs, myOrder, openName, pick, publish, revealRanking,
  shownBefore, winner } from '../rules/ideal-battle.js';
import { faces } from '../rules/ideal-type.js';
import { endArt, face, prop } from '../art/base.js';
import { drumArt } from '../art/parts.js';
import { crowned, podium } from '../art/stage.js';
import { createLines } from '../lines.js';
import { whoTag } from './handover.js';
import { openBragCard } from './brag-card.js';
import { focusIfLost, coverOnHide, onVisibility } from './hold.js';
import { chipArt, pictureArt, PICTURE_NAMES } from './ideal-type-art.js';

export const PRESS_MS = 600;
const PODIUM_FROM = 5;
const STAR = '<svg viewBox="0 0 48 48" width="30" height="30" aria-hidden="true"><path d="m24 5 6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2Z" '
  + 'fill="var(--wood-dark)" stroke="var(--wood-dark)" stroke-width="2" stroke-linejoin="round"/></svg>';

/**
 * @param {object} kit the helpers of ideal-type.js
 * @param {object} state rules state in the battle phase
 * @param {{ ending: object, onOtherGame: (() => void) | null, random: () => number, storage?: object, seed?: number }} options
 *   `ending` as in bomb.js plus tieLine(seat, other), all of it optional; `storage` and `seed` as in draw.js
 */
export function openIdealBattle(kit, state, { ending, onOtherGame, random, storage, seed }) {
  const { shell, doc, pack, pictures, t, part, seats, name, faceName, el, drawn, add, labelled, head, onTap, button,
    countTag, showStart, ended, leave, showTurn } = kit;
  const total = seats.length;
  function show(options) {
    const { title = t('title'), tag = null, night = false, back = leave(() => show(options)), moment = '', paint } = options;
    shell.show({
      title, tag, night, onBack: back,
      paint(body, foot, screen) { body.className = 'body body--mid ideal'; body.setAttribute('data-moment', moment); paint(body, foot, screen); },
    });
  }
  const tagOf = (seat, at, all) => whoTag({ doc, t: part, name: name(seat), seat, at, total: all });
  const rankText = (row, rows) => t(rows.filter(other => other.rank === row.rank).length > 1 ? 'rank.tie' : 'rank.one', { rank: row.rank });

  const turn = at => showTurn(at, () => showBattle(at, state, []));

  /* Frames 76-78. `before` holds the states of the earlier picks, for Back. */
  function showBattle(at, now, before) {
    const seat = seats[at], view = battleView(now, seat);
    if (!view) return showPress(at, now, before);
    const back = before.length ? () => showBattle(at, before.at(-1), before.slice(0, -1)) : () => turn(at);
    const last = view.last && view.of > 1;
    const tag = tagOf(seat, view.step, view.of);
    tag.setAttribute('aria-label', t('battle.tag', { name: name(seat), of: t(`count.${view.of}`), step: t(last ? 'nth.last' : `nth.${view.step}`) }));
    // the owners stay in here: only their pictures go on the screen
    const owners = faces(now, seat).cards.map(card => card.id);
    show({
      tag, back,
      paint(body, foot, screen) {
        body.className = 'body ideal';
        const strong = (className, chip) => add(drawn('span', className, chipArt(chip, 34)), el('b', '', chip.text));
        const cards = view.cards.map(({ rows }, side) => {
          const card = onTap(screen, el('button', 'vcard'), () => showBattle(at, pick(now, seat, side), [...before, now]));
          const picture = pictures[owners[side]];
          if (picture.url) {
            const photo = el('img', 'photo');
            photo.alt = '';
            // a file that cannot be shown leaves a drawn picture in its place
            photo.addEventListener('error', () => {
              const cover = drawn('span', 'cover', pictureArt(PICTURE_NAMES[0]));
              card.replaceChildren(...[...card.children].map(node => (node === photo ? cover : node)));
            });
            photo.src = picture.url;
            add(card, photo);
          } else add(card, drawn('span', 'cover', pictureArt(picture.name)));
          const small = el('span', 'mini');
          for (const { category, chip } of rows) {
            if (category === 'strength') add(card, strong('good', chip));
            else if (category === 'flaw' || category === 'close') add(card, strong('weak', chip));
            else add(small, add(drawn('span', '', chipArt(chip, 36)), el('span', '', chip.text)));
          }
          if (small.children.length) add(card, small);
          return card;
        });
        add(body, head(t(last ? 'battle.last' : 'battle.head')), add(el('div', 'vs'), ...cards, el('i', '', t('battle.vs'))));
        const earlier = last ? shownBefore(now, seat) : { strength: [], flaw: [] };
        if (earlier.strength.length + earlier.flaw.length) {
          const more = button(screen, 'quiet', t('battle.before'), () => {
            add(cards[0], ...earlier.strength.map(chip => strong('good', chip)), ...earlier.flaw.map(chip => strong('weak', chip)));
            more.remove();
            focusIfLost(doc, cards[0]);
          });
          add(foot, more);
        }
      },
    });
  }

  /* Frame 79: a finger that stays, or a keyboard press. */
  function showPress(at, now, before) {
    const seat = seats[at];
    const back = before.length ? () => showBattle(at, before.at(-1), before.slice(0, -1)) : () => turn(at);
    show({
      night: true, tag: tagOf(seat, at + 1, total), back, moment: 'hide',
      paint(body, foot, screen) {
        let run = 0;
        const open = () => { state = openName(now, seat); showName(at, () => showPress(at, now, before)); };
        const press = onTap(screen, drawn('button', 'hold hold--card', drumArt('card')), () => {});
        add(press, el('b', '', t('open.press')));
        press.addEventListener('pointerdown', event => {
          if (event.button > 0) return;
          const mine = ++run;
          screen.later(() => { if (mine === run) open(); }, PRESS_MS);
        });
        for (const type of ['pointerup', 'pointercancel', 'pointerleave']) press.addEventListener(type, () => { run++; });
        // a finger that was down when the phone locked opens nothing
        onVisibility(doc, shell, screen, () => { run++; });
        press.addEventListener('contextmenu', event => event.preventDefault());
        // a click without a pointer comes from the keyboard or a screen reader
        press.addEventListener('click', event => { if (!event?.detail && shell.current === screen) open(); });
        add(body, press);
      },
    });
  }

  /* Frame 80. */
  function showName(at, back) {
    const seat = seats[at], id = winner(state, seat);
    const next = () => (at + 1 < total ? turn(at + 1) : showMutual(mutualPairs(state), 0));
    show({
      back, moment: 'win',
      paint(body, foot, screen) {
        coverOnHide(doc, shell, screen, back);
        add(body, drawn('div', 'art', crowned(faceName(id))), head(t('open.head', { name: name(id) }), t('open.sub', { name: name(seat) })));
        add(foot, button(screen, 'btn', t('open.tell'), () => { state = publish(state, seat); next(); }),
          button(screen, 'quiet', t('open.keep'), next),
          button(screen, 'quiet', t('open.order'), () => showOrder(seat, () => showName(at, back), back)));
      },
    });
  }

  function rankList(rows, { me = null, detail = false } = {}) {
    return add(el('ul', 'rank'), ...rows.map(row => {
      const words = add(el('span'), el('strong', '', name(row.id)));
      if (detail) add(words, el('small', '', row.title.text));
      const line = add(el('li', row.id === me ? 'me' : ''), el('b', '', rankText(row, rows)),
        drawn('span', '', face(faceName(row.id), { width: 42 })), words);
      if (detail && 'votes' in row) add(line, el('em', '', t('rank.votes', { n: row.votes })));
      return line;
    }));
  }

  /* Frame 81: this player's screen only. */
  function showOrder(seat, back, away) {
    show({
      title: t('order.title'), back, moment: 'win',
      paint(body, foot, screen) {
        coverOnHide(doc, shell, screen, away);
        body.className = 'body ideal';
        add(body, rankList(myOrder(state, seat)));
        add(foot, button(screen, 'btn', t('order.back'), back));
      },
    });
  }

  /* Frame 82, once per pair. */
  function showMutual(pairs, i) {
    const rows = dealRanking(state, pack.buckets, random, createLines({ game: pack.game, storage, seed }));
    const ranks = () => showRank(rows, 1, false, pairs.length ? () => page(pairs.length - 1) : undefined);
    const page = at => show({
      tag: countTag(), back: at ? () => page(at - 1) : undefined, moment: 'win',
      paint(body, foot, screen) {
        const [a, b] = pairs[at];
        add(body, drawn('div', 'art', endArt('heart', [faceName(a), faceName(b)])),
          head(t('mutual.head'), t('mutual.names', { a: name(a), b: name(b) })));
        add(foot, at + 1 < pairs.length ? button(screen, 'btn', t('mutual.next'), () => page(at + 1))
          : button(screen, 'btn', t('mutual.rank'), ranks));
      },
    });
    if (pairs.length) page(i);
    else ranks();
  }

  /* Frame 83, from the bottom: first the question, then who it is. */
  function showRank(rows, count, isOpen, back) {
    const here = () => showRank(rows, count, isOpen, back);
    const row = revealRanking(rows, count).at(-count);
    const rank = rankText(row, rows);
    show({
      title: t('rank.title'), night: true, back, moment: isOpen ? 'win' : '',
      paint(body, foot, screen) {
        add(body, labelled(drawn('div', 'art', drumArt(isOpen ? faceName(row.id) : 'disc')), part('drum.art')),
          isOpen ? head(t('rank.is', { rank, name: name(row.id) }), row.title.text) : head(t('rank.who', { rank })));
        const more = count < rows.length;
        add(foot, button(screen, 'btn', t(!isOpen ? 'rank.open' : more ? 'rank.next' : 'rank.all'),
          () => (!isOpen ? showRank(rows, count, true, here) : more ? showRank(rows, count + 1, false, here) : showRanking(rows, here))));
        if (!isOpen || more) add(foot, button(screen, 'quiet', t('rank.all'), () => showRanking(rows, here)));
      },
    });
  }

  /* Frames 84 and 85. */
  function showRanking(rows, back) {
    const here = () => showRanking(rows, back);
    const told = seats.find(seat => gathered(state, seat, rows).told);
    show({
      title: t('rank.title'), tag: countTag(), back, moment: 'win',
      paint(body, foot, screen) {
        body.className = 'body ideal';
        const top = rows.slice(0, 3);
        // one crown would hide the others who came first with the same number of votes
        const stage = total >= PODIUM_FROM || rows[1].rank === 1;
        add(body, stage ? labelled(drawn('div', 'art', podium(top.map(row => faceName(row.id)), top.map(row => row.rank))), t('art.podium'))
          : drawn('div', 'art', crowned(faceName(rows[0].id))), rankList(rows, { detail: true }));
        add(foot, told === undefined ? button(screen, 'btn', t('sum.next'), () => showSummary(rows, seats[0], here))
          : button(screen, 'btn', t('rank.pair'), () => showPair(rows, told, here)));
      },
    });
  }

  /* Frame 86: the first player who told everyone. */
  function showPair(rows, seat, back) {
    const other = winner(state, seat), here = () => showPair(rows, seat, back);
    const cards = typeof ending.cards === 'function' ? ending.cards(seat) : ending.cards;
    const done = () => showSummary(rows, seat, here);
    show({
      title: ending.pairTitle?.(seat) ?? t('pair.title', { name: name(seat) }), back, moment: 'win',
      paint(body, foot, screen) {
        const best = ending.best?.(seat) ?? null;
        add(body, drawn('div', 'art', endArt('heart', [faceName(seat),faceName(other)])),
          head(ending.tieLine?.(seat, other) ?? t('pair.head', { a: name(seat), b: name(other) }),
            best === null ? '' : t(best === other ? 'pair.best' : 'pair.other')));
        if (cards > 1) {
          add(body, add(labelled(el('div', 'dots'), t('pair.dots', { total: cards })),
            ...Array.from({ length: cards }, (_, i) => el('i', i ? '' : 'on'))));
        }
        add(foot, button(screen, 'btn', t('pair.next'), () => (ending.onNext ? ending.onNext(seat, done, here) : done())),
          button(screen, 'quiet', t('brag.button'), () => openBragCard({ ...kit, show }, state, seat, here)));
      },
    });
  }

  /* Frame 87. */
  function showSummary(rows, selected, back) {
    ended?.();
    const page = gathered(state, selected, rows), again = seat => showSummary(rows, seat, back);
    const title = (icon, text) => add(el('h4'), drawn('span', 'pic', icon), el('span', '', text));
    show({
      title: t('sum.title'), tag: countTag(), back, moment: 'win',
      paint(body, foot, screen) {
        body.className = 'body ideal';
        const sum = el('div', 'sum'), whos = el('div', 'whos');
        for (const seat of seats) {
          const who = button(screen, '', '', () => again(seat));
          who.innerHTML = face(faceName(seat), { width: 34, delay: (2.49 + seat * 0.73).toFixed(2) });
          who.setAttribute('aria-pressed', String(seat === selected));
          who.setAttribute('aria-label', t('sum.who', { name: name(seat) }));
          add(whos, add(who, el('span', '', name(seat))));
        }
        const words = add(el('div'), add(el('h3'), el('span', '', t('sum.head', { a: name(selected) })), el('br'),
          el('span', '', page.told ? t('sum.ideal', { b: name(page.ideal) }) : t('sum.private'))));
        if (!page.told) add(words, el('p', '', t('sum.private.sub')));
        else if (page.mutual) add(words, el('p', '', t('sum.mutual')));
        add(sum, whos, add(el('div', 'shead'), drawn('span', '', face(faceName(selected), { width: 72 })), words));
        if (page.told) {
          add(sum, add(el('section', 'box'), title(prop('idealType', { width: 42, height: 32 }), t('sum.charm')),
            add(el('div', 'traits'), ...page.charms.map(({ chip }) => add(drawn('span', '', chipArt(chip, 42)), el('span', '', chip.text))))));
        }
        add(sum, add(el('section', 'box'), title(STAR, t('sum.rank')), rankList(rows, { me: selected, detail: true })));
        ending.paint?.(sum, selected, () => again(selected), { seats: page.told ? [page.ideal] : [], text: t('best.note') });
        add(body, sum);
        add(foot, button(screen, 'btn', t('sum.again'), showStart),
          button(screen, 'quiet', t('sum.other'), () => (onOtherGame ? onOtherGame() : shell.exit())));
      },
    });
  }

  turn(0);
}
