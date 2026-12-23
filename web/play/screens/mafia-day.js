/* The day of the mafia game, frames 45-49, 52, 53 and 55 of the approved mockup: morning, two taps each, result.
 * Everyone looks at these screens, so nothing here reads a role: the news comes from morning() only. */
import { dayTargets, drawClue, morning, resolveVote } from '../rules/mafia.js';
import { face } from '../art/base.js';
import { showDrum } from './drum.js';
import { focusIfLost } from './hold.js';
import { CLUE_ART, doubtArt, goneScene, outArt, pairArt, safeScene, savedScene, trustArt } from './mafia-day-art.js';

/* Which lines of the `day-out` bucket fit whom, by number. */
export const CAUGHT_LINES = [4, 5, 7, 8, 9, 10, 11, 20, 21, 22, 23, 24, 25, 26];
export const WRONG_LINES = [3, 6, 12, 13, 14, 15, 16, 17, 18, 19, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37];

const ARROW = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/**
 * One day, from the morning after a night to the next night or the end.
 * @param {object} kit the helpers of mafia.js
 * @param {object} start rules state right after resolveNight
 * @param {{ onNight: (state: object) => void, onOver: (state: object) => void }} then
 */
export function openDay(kit, start, { onNight, onOver }) {
  const { shell, pack, parts, t, p, seats, name, el, drawn, add, labelled, head, button, faceName, random, countTag, showTurn, showPass, nameButton, noteIn, leave, line, doc } = kit;
  let state = start, clue = null;
  const day = state.round + 1, noon = t(`noon.${day}`);
  const living = () => seats.filter(seat => !state.out.some(gone => gone.id === seat));
  const namesOf = ids => ids.map(name).join(', ');
  const clueBox = () => {
    const box = drawn('div', 'clue', CLUE_ART);
    return add(box, el('p', '', t(`clue.${clue.kind}`, { names: namesOf(clue.ids) })));
  };
  const showOpen = (title, count, paint) => shell.show({ title, tag: countTag(count), onBack: leave(() => showOpen(title, count, paint)), paint });

  /* Frames 45, 52 and 55. */
  function showMorning() {
    const { night, out } = morning(state), over = state.phase === 'over';
    if (!over) ({ state, clue } = drawClue(state, random));
    const alive = living();
    const kind = out ? 'gone' : night === 1 ? 'first' : 'saved';
    showOpen(t(`morning.${day}`), alive.length, (body, foot, screen) => {
      // the mockup's four of six: seats 1, 5, 4 and 6
      const picked = [0, 4, 3, 5].map(at => seats[at]).filter(seat => alive.includes(seat));
      const front = [...picked, ...alive.filter(seat => !picked.includes(seat))].slice(0, 4);
      const [art, label] = {
        first: () => [safeScene(front.map(faceName)), 'art.safe'],
        gone: () => [goneScene(), 'art.gone'],
        saved: () => [savedScene(), 'art.saved'],
      }[kind]();
      add(body, labelled(drawn('div', 'scene scene--day', art), t(label)),
        head(t(`${kind}.head`, { name: out && name(out.id) }), t(`${kind}.sub`)));
      if (clue) add(body, clueBox());
      add(foot, over ? button(screen, 'btn', t('go.end'), () => onOver(state))
        : button(screen, 'btn', t('day.start'), () => vote(showTrust)));
    });
  }

  /** Everyone still in gets the phone once; `ask` paints a choice and passes on that person's ballot. */
  function vote(ask) {
    const voters = living(), ballots = {};
    const turn = at => {
      const seat = voters[at], place = { among: voters, night: false };
      showPass(noon, seat, () => ask(seat, { ...place, back: () => turn(at) }, ballot => {
        ballots[seat] = ballot;
        if (at + 1 < voters.length) return turn(at + 1);
        state = resolveVote(state, ballots);
        drum();
      }), place);
    };
    const drum = () => showDrum({
      shell, pack: parts, title: noon, line: t('drum.line'), openLabel: t('drum.open'), onBack: leave(drum), doc,
      onOpen: state.phase === 'revote' ? showTie : showResult,
    });
    turn(0);
  }

  const grid = (screen, targets, choose) => add(el('div', targets.length > 4 ? 'names names--3' : 'names'),
    ...targets.map(to => nameButton(screen, to, targets.length > 4, () => choose(to))));

  /* Frame 46. */
  function showTrust(seat, place, done) {
    showTurn(noon, seat, (body, foot, screen) => {
      const ask = head(t('ask.trust'));
      add(body, drawn('div', 'art', trustArt(84)), ask,
        grid(screen, dayTargets(state, seat), to => showSuspect(seat, place, to, done)));
      if (!clue) return;
      const again = button(screen, 'quiet', t('clue.again'), () => {
        again.remove();
        const box = clueBox();
        add(body, box);
        box.setAttribute('tabindex', '-1');
        focusIfLost(doc, box);
      });
      add(foot, again);
    }, place);
  }

  /* Frame 47. The trusted name looks like the others; a tap on it only says to choose another. */
  function showSuspect(seat, place, trust, done) {
    showTurn(noon, seat, (body, foot, screen) => {
      const ask = head(t('ask.suspect')), note = noteIn(ask);
      add(body, drawn('div', 'art', doubtArt(84)), ask,
        grid(screen, dayTargets(state, seat), to => (to === trust ? note(t('same.person')) : done({ trust, suspect: to }))));
      add(foot, button(screen, 'quiet', t('suspect.none'), () => done({ trust, suspect: null })));
    }, { ...place, back: () => showTrust(seat, place, done) });
  }

  const showTie = () => vote(showAgain);

  /* Frame 53, once at most. The tied players vote too and see the same screen as everyone. */
  function showAgain(seat, place, done) {
    const { tied } = state, first = state.votes.at(-1).ballots;
    const each = Object.values(first).filter(({ suspect }) => suspect === tied[0]).length;
    showTurn(noon, seat, (body, foot, screen) => {
      const ask = head(t(`tie.head.${each}`), t('tie.sub')), note = noteIn(ask);
      const choose = to => (to === seat ? note(t('tie.self')) : done({ suspect: to }));
      add(body, ask, tied.length > 2 ? grid(screen, tied, choose) : add(el('div', 'two'), ...tied.map(to => {
        const tile = button(screen, 'tile tile--tall', '', () => choose(to));
        tile.innerHTML = face(faceName(to), { width: 112 });
        return add(tile, el('b', '', name(to)));
      })));
      add(foot, button(screen, 'quiet', t('suspect.none'), () => done({ suspect: null })));
    }, place);
  }

  const outLine = (mafia, seat) => {
    const numbers = mafia ? CAUGHT_LINES : WRONG_LINES;
    return line(mafia ? 'day-out-caught' : 'day-out-wrong', pack.buckets['day-out'].items.filter(({ n }) => numbers.includes(n)))
      .text.replace('{name}', name(seat));
  };

  /* Frame 49, and the days on which nobody is out. */
  function showResult() {
    const { out, ballots } = state.votes.at(-1), voters = Object.keys(ballots).length, over = state.phase === 'over';
    // the same public answer as in the morning: mafia or not
    const mafia = out !== null && morning({ ...state, nights: [{ night: day - 1, out }] }).out.mafia;
    const sub = out === null ? t('nobody.sub') : mafia && !over ? t('out.left') : outLine(mafia, out);
    const top = tiedIn(ballots);
    const paintResult = () => showOpen(noon, voters, (body, foot, screen) => {
      if (out !== null) {
        body.className = 'body body--mid';
        const chosenBy = seats.filter(seat => ballots[seat]?.suspect === out);
        add(body, labelled(drawn('div', 'art', outArt(faceName(out), mafia)), t(mafia ? 'art.out.mafia' : 'art.out', { name: name(out) })),
          head(t(mafia ? 'out.mafia' : 'out.other', { name: name(out) }), sub),
          add(el('div', 'votes'), add(el('span', 'faces'), ...chosenBy.map(seat => person(seat, 36))),
            el('b', '', t('votes', { n: chosenBy.length }))));
      } else if (top.length) {
        body.className = 'body body--mid';
        add(body, labelled(drawn('div', 'art', pairArt(faceName(top[0]), faceName(top[1]))), t('art.tie', { a: name(top[0]), b: name(top[1]) })),
          head(t('tie.again'), sub));
      } else {
        add(body, labelled(drawn('div', 'scene scene--day', safeScene(living().slice(0, 4).map(faceName))), t('art.safe')),
          head(t('nobody.head'), sub));
      }
      add(foot, over ? button(screen, 'btn', t('go.end'), () => onOver(state))
        : button(screen, 'btn', t('go.night', { n: t(`times.${state.round}`) }), () => onNight(state)),
      button(screen, 'quiet', t('votes.show'), () => showBallots(ballots, voters, paintResult)));
    });
    paintResult();
  }

  /** The names that share the most taps, when it is more than one. */
  function tiedIn(ballots) {
    const got = seats.map(seat => Object.values(ballots).filter(({ suspect }) => suspect === seat).length);
    const most = Math.max(...got);
    return most ? seats.filter((_, at) => got[at] === most) : [];
  }

  const person = (seat, width) => labelled(drawn('span', '', face(faceName(seat), { width })), t('person', { name: name(seat) }));

  /* Only after a tap: who suspected whom. Whom they trusted stays with them. */
  function showBallots(ballots, voters, back) {
    shell.show({
      title: noon, tag: countTag(voters), onBack: back,
      paint(body, foot, screen) {
        const list = el('div', 'flows');
        for (const seat of seats.filter(id => ballots[id])) {
          const { suspect } = ballots[seat];
          add(list, add(el('div', 'flow'), person(seat, 46), ...(suspect === null ? [el('span', '', t('votes.none'))]
            : [drawn('span', '', ARROW), person(suspect, 46)])));
        }
        add(body, head(t('votes.head')), list);
        add(foot, button(screen, 'btn', t('votes.back'), back));
      },
    });
  }

  showMorning();
}
