/* The end of the mafia game, frames 56-58 of the approved mockup. Every role is shown here for the first time:
 * all of it comes from summary(), which the rules refuse before the game is over. */
import { MAX_ROUNDS, summary } from '../rules/mafia.js';
import { daySun, face, prop } from '../art/base.js';
import { roleArt } from './mafia-art.js';
import { CLOCK_ART, doubtArt, MOON_ART, pairArt, winArt } from './mafia-day-art.js';

/**
 * @param {object} kit the helpers of mafia.js
 * @param {object} state rules state after the game
 * @param {{ ending: object, onOtherGame: (() => void) | null }} options `ending` as in bomb.js, all of it optional
 */
export function openMafiaEnd(kit, state, { ending, onOtherGame }) {
  const { shell, t, seats, name, el, drawn, add, labelled, head, button, faceName, countTag, showStart, leave } = kit;
  const { winner, roles, out, nights, votes } = summary(state);
  const total = seats.length;
  const isMafia = seat => roles[seat] === 'mafia';
  const picture = (seat, width, height) => labelled(drawn('span', 'pic', roleArt(roles[seat], width, height)), t(`role.${roles[seat]}`));

  /* What each player did: { from: { to: times } }. Counted as in summary(). */
  const none = () => Object.fromEntries(seats.map(seat => [seat, Object.fromEntries(seats.map(to => [to, 0]))]));
  const suspected = none(), trusted = none(), guess = {};
  for (const { ballots } of votes) {
    for (const [from, { trust, suspect }] of Object.entries(ballots)) {
      if (suspect !== null) suspected[from][suspect]++;
      if (trust !== undefined) trusted[from][trust]++;
    }
  }
  for (const { night, taps, guesses } of nights) {
    for (const [from, to] of Object.entries(taps)) {
      if (roles[from] === 'detective') suspected[from][to]++;
      if (roles[from] === 'doctor' && night > 1) trusted[from][to]++;
    }
    Object.assign(guess, guesses);
  }
  /** The seat with the highest count, or null when every count is 0. */
  const most = count => seats.reduce((best, seat) => (count(seat) > (best === null ? 0 : count(best)) ? seat : best), null);

  /* Frame 56. */
  function showRoles() {
    const alive = seats.filter(seat => !out.some(gone => gone.id === seat));
    const capped = votes.at(-1)?.round === MAX_ROUNDS && alive.filter(isMafia).length * 2 < alive.length;
    const doctor = seats.some(seat => roles[seat] === 'doctor');
    shell.show({
      title: t('end.title'), tag: countTag(total), onBack: leave(showRoles),
      paint(body, foot, screen) {
        const town = winner === 'citizens';
        const art = town ? winArt(['citizen', doctor ? 'doctor' : 'citizen', 'detective']) : winArt([null, null, 'mafia']);
        const label = !town ? 'art.win.mafia' : doctor ? 'art.win.citizens' : 'art.win.small';
        add(body, labelled(drawn('div', 'art', art), t(label)),
          town ? head(t('win.citizens')) : head(t('win.mafia'), t(capped ? 'win.cap' : 'win.even')),
          add(el('div', 'reveal'), ...seats.map(seat => add(el('span'), picture(seat, 74, 81),
            el('b', '', name(seat)), el('small', '', t(`role.${roles[seat]}`))))));
        add(foot, button(screen, 'btn', t('end.button'), showPair));
      },
    });
  }

  /* Frame 57: the first seat and the player they suspected most. */
  function showPair() {
    const [seat] = seats, doubted = most(to => suspected[seat][to]);
    // everyone trusts somebody on the first day, so there is always a partner
    const other = doubted ?? most(to => trusted[seat][to]), n = doubted === null ? 0 : suspected[seat][doubted];
    const cards = typeof ending.cards === 'function' ? ending.cards(seat) : ending.cards;
    const next = () => (ending.onNext ? ending.onNext(seat, () => showSummary(seat), showPair) : showSummary(seat));
    shell.show({
      title: ending.pairTitle?.(seat) ?? t('pair.title', { name: name(seat) }), onBack: showRoles,
      paint(body, foot, screen) {
        body.className = 'body body--mid';
        const text = n === 0 ? t('pair.trust', { name: name(other) }) : n === 1 ? t('pair.suspect.1', { name: name(other) })
          : t('pair.suspect', { name: name(other), n: n <= 10 ? t(`times.${n}`) : n });
        add(body, labelled(drawn('div', 'art', pairArt(faceName(seat), faceName(other))), t('art.pair', { a: name(seat), b: name(other) })),
          head(text, ending.bondLine?.(seat, other) ?? t(cards > 1 ? 'pair.more' : 'pair.only')));
        if (cards > 1) {
          add(body, add(labelled(el('div', 'dots'), t('pair.dots', { total: cards })),
            ...Array.from({ length: cards }, (_, i) => el('i', i ? '' : 'on'))));
        }
        add(foot, button(screen, 'btn', t('pair.next'), next));
      },
    });
  }

  /** [icon, when, what, seat or null] for every night and day, in order. */
  function log() {
    const lines = [];
    let caught = 0;
    for (const { night, out: gone } of nights) {
      const when = t(`night.${night}`);
      if (gone !== null) lines.push([MOON_ART, when, t('log.gone', { name: name(gone) }), gone]);
      else if (night === 1) lines.push([MOON_ART, when, t('log.safe'), null]);
      else lines.push([MOON_ART, when, t('log.saved'), seats.find(seat => roles[seat] === 'doctor')]);
      const vote = votes.filter(({ round }) => round === night).at(-1);
      if (!vote) continue;
      const seat = vote.out, noon = t(`noon.${night + 1}`);
      const key = seat === null ? (Object.values(vote.ballots).some(({ suspect }) => suspect !== null) ? 'log.tie' : 'log.nobody')
        : !isMafia(seat) ? 'log.voted' : caught++ ? 'log.caught.too' : 'log.caught';
      lines.push([daySun(), noon, t(key, { name: seat === null ? '' : name(seat) }), seat]);
    }
    return lines;
  }

  /* Frame 58. */
  function showSummary(selected) {
    const mine = suspected[selected], doubted = most(to => mine[to]), believed = most(to => trusted[selected][to]);
    const by = most(from => suspected[from][selected]), last = guess[selected];
    const row = (key, seat, note, n) => add(el('li'), drawn('span', 'pic', face(faceName(seat), { width: 50 })),
      add(el('span'), el('small', '', t(key)), el('strong', '', t('person', { name: name(seat) })), el('small', '', t(note))),
      ...(n ? [el('em', '', t('sum.times', { n }))] : []));
    const title = (icon, text) => add(el('h4'), drawn('span', 'pic', icon), el('span', '', text));
    shell.show({
      title: t('sum.title'), tag: countTag(total), onBack: showPair,
      paint(body, foot, screen) {
        const sum = el('div', 'sum'), whos = el('div', 'whos');
        for (const seat of seats) {
          const who = button(screen, '', '', () => showSummary(seat));
          who.innerHTML = face(faceName(seat), { width: 34, delay: (2.49 + seat * 0.73).toFixed(2) });
          who.setAttribute('aria-pressed', String(seat === selected));
          who.setAttribute('aria-label', t('sum.who', { name: name(seat) }));
          add(whos, add(who, el('span', '', name(seat))));
        }
        const shead = add(el('div', 'shead'), drawn('span', '', face(faceName(selected), { width: 72 })),
          add(el('div'), el('h3', '', t(`win.${winner}`)), el('p', '', t(`sum.was.${roles[selected]}`, { name: name(selected) }))));
        const table = add(el('div', 'line6'), ...seats.map(seat => add(el('span', isMafia(seat) ? 'out' : ''), picture(seat, 46, 51),
          el('b', '', name(seat)), el('span', '', t(`role.${roles[seat]}`)))));
        const rows = add(el('ul', 'rows'),
          ...(doubted === null ? [] : [row('sum.suspect', doubted, `suspect.${roles[doubted]}`, mine[doubted])]),
          ...(believed === null ? [] : [row('sum.trust', believed, `trust.${roles[believed]}`, trusted[selected][believed])]),
          ...(by === null ? [] : [row('sum.by', by, by === doubted ? 'by.both' : 'by.one', suspected[by][selected])]),
          ...(last === undefined ? [] : [row('sum.guess', last, isMafia(last) ? 'guess.hit' : 'guess.miss')]));
        const days = add(el('ul', 'tl'), ...log().map(([icon, when, what, seat]) => add(el('li'), drawn('span', 'pic', icon),
          add(el('span'), el('small', '', when), el('b', '', what)),
          ...(seat === null ? [] : [drawn('span', 'pic', face(faceName(seat), { width: 34 }))]))));
        add(sum, whos, shead,
          add(el('section', 'box'), title(prop('mafia', { width: 42, height: 32 }), t('sum.roles')), table),
          add(el('section', 'box'), title(doubtArt(30), t('sum.eye', { name: name(selected) })), rows),
          add(el('section', 'box'), title(CLOCK_ART, t('sum.days')), days));
        ending.paint?.(sum, selected, () => showSummary(selected), { seats: believed === null ? [] : [believed], text: t('best.note'), doubt: doubted });
        add(body, sum);
        add(foot, button(screen, 'btn', t('sum.again'), showStart),
          button(screen, 'quiet', t('sum.other'), () => (onOtherGame ? onOtherGame() : shell.exit())));
      },
    });
  }

  showRoles();
}
