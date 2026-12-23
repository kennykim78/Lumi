/* Mafia game on one phone, frames 30-44, 50, 51 and 54 of the approved mockup: start, roles, nights.
 * The day is in mafia-day.js, the end in mafia-end.js.
 * Memory only. Words come from content/ko/_play/mafia.json (`ui`) and parts.json.
 * The role table is read in two places only, both on a private screen: the holder's own role, and what
 * the detective learns about the one name they chose. Every role gets the same screens and taps. */
import { blocked, createGame, nightTargets, resolveNight, roleCounts } from '../rules/mafia.js';
import { createDraw } from '../draw.js';
import { createLines } from '../lines.js';
import { face, prop, FACE_NAMES } from '../art/base.js';
import { cardBack } from '../art/parts.js';
import { lobbyText } from './lobby.js';
import { receiveText, whoTag } from './handover.js';
import { focusIfLost, HOLD_OPEN_MS, coverOnHide, onVisibility } from './hold.js';
import { openSheet } from './sheet.js';
import { dealArt, hidingScene, nightScene, roleArt, RULE_ART } from './mafia-art.js';
import { openDay } from './mafia-day.js';
import { openMafiaEnd } from './mafia-end.js';
import { keepAwake } from './awake.js';

export const SCENE_MS = 3000;
const HOLD_KEYS = [' ', 'Enter'];
/* What citizens answer at night, and the doctor on the first night. */
const QUESTIONS = ['trust', 'together', 'thanks', 'imagine', 'tonight'];

const faceName = seat => FACE_NAMES[seat % FACE_NAMES.length];
const cardArt = cardBack().replace('width="66" height="88"', 'width="178" height="237"');
function ensureStyles(doc) {
  if (!doc?.head || doc.querySelector('link[data-play-style="play-mafia.css"]')) return;
  const link = doc.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('../../../public/assets/play-mafia.css', import.meta.url).href;
  link.setAttribute('data-play-style', 'play-mafia.css');
  doc.head.appendChild(link);
}

/**
 * @param {object} options
 * @param {object} options.shell mounted play shell
 * @param {object} options.pack loaded mafia pack
 * @param {object} options.parts loaded parts pack
 * @param {{ name: string }[]} options.players 4 to 8, one phone
 * @param {number[]} [options.order] seat order as player indexes (lobby setup.order)
 * @param {() => void} [options.onBack] back on frame 30; without it the shell closes
 * @param {() => void} [options.onOtherGame] "another game" on frame 58; without it the shell closes
 * @param {object} [options.ending] the shared ending (job A6), all optional: cards, pairTitle(seat),
 *   pairLine(seat, other), onNext(seat, done, back), paint(box, seat, redo, mark), as in bomb.js
 */
export function openMafia({ shell, pack, parts, players, order = null, onBack = null, onOtherGame = null, ending = {},
  random = Math.random, storage, seed, doc = document }) {
  const words = { ...pack.ui.label, ...pack.ui.sentence };
  const t = (key, vars = {}) => {
    if (!Object.hasOwn(words, key)) throw new Error(`play mafia: no text "${key}"`);
    return words[key].replace(/\{(\w+)\}/g, (_, name) => String(vars[name]));
  };
  const p = lobbyText(parts);
  const seats = order ? [...order] : players.map((_, index) => index);
  const name = seat => players[seat].name;
  const total = seats.length;
  let state = null, taps = {}, asked = {}, draw = null, lines = null;

  ensureStyles(doc);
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
    node.addEventListener('click', () => { if (shell.current === screen) fn(); });
    return node;
  };
  const receive = seat => receiveText(p, name(seat));
  const rolePicture = (role, className) => labelled(drawn('span', className, className === 'disc'
    ? roleArt(role, 190, 209) : roleArt(role, 92, 101)), t(`role.${role}`));
  /** One size and one ground for every private card. `mark` is a small face before the text. */
  const card = (picture, heading, text, mark = '') => {
    const line = el('p');
    if (mark) add(line, drawn('span', '', mark));
    return add(el('div', 'rcard'), picture, el('h3', '', heading), add(line, el('span', '', text)));
  };

  const countTag = n => shell.countTag(n, t('count', { n }));
  /** A name to choose. A name the rules refuse looks like the others; `fn` decides. */
  const nameButton = (screen, to, crowded, fn) => {
    const choice = button(screen, 'name', '', fn);
    choice.innerHTML = face(faceName(to), { width: crowded ? 52 : 60, delay: (2.67 + to * 0.73).toFixed(2) });
    return add(choice, el('b', '', name(to)));
  };
  /** Says once, under the question, why that name cannot be chosen. */
  const noteIn = ask => {
    let said = false;
    return text => {
      if (said) return;
      said = true;
      // no live role: the reason is private and must not be read out by itself
      add(ask, el('p', '', text));
    };
  };

  let resume = null, over = false;
  /** Back to the start page, which then offers this same screen again. */
  const leave = again => () => { resume = again; showStart(); };

  /** A turn screen, dark unless `night` is false. `seat` puts whose turn it is in the header (its place `among`
   * those who take part); without it there is no header. `back` on a private screen is the one that passes the
   * phone, so nobody else opens it again. */
  function showTurn(title, seat, paint, { among = seats, night = true, back = null } = {}) {
    const tag = seat === null ? null
      : whoTag({ doc, t: p, name: name(seat), seat, at: among.indexOf(seat) + 1, total: among.length });
    shell.show({
      title, tag, night, onBack: back ?? leave(() => showTurn(title, seat, paint, { among, night })),
      paint(body, foot, screen) {
        if (seat === null) shell.root.className += ' pm-bare';
        paint(body, foot, screen);
      },
    });
  }

  /* Frames 30 and 31. */
  function showStart() {
    const again = resume;
    shell.show({
      title: t('title'), tag: countTag(total), onBack,
      paint(body, foot, screen) {
        body.className = 'body body--mid mafia-game';
        const intro = head(t('start.head'), t('start.sub'));
        const how = button(screen, 'quiet', t('how.button'), () => {
          const list = el('ol', 'how');
          for (const key of ['roles', 'night', 'day']) {
            const line = el('span', '', t(`how.${key}`));
            if (key === 'night') add(line, el('br'), el('small', '', t('how.night.first')));
            add(list, add(el('li'), drawn('span', '', RULE_ART[key]), line));
          }
          const counts = roleCounts(total);
          counts.citizen = total - counts.mafia - counts.detective - counts.doctor;
          const table = el('div', 'rolecount');
          for (const [role, n] of Object.entries(counts)) {
            if (n) add(table, add(el('span'), drawn('span', '', roleArt(role, 62, 68)), el('b', '', t(`role.${role}`)), el('small', '', t('count', { n }))));
          }
          // frame 31 keeps only the picture behind the sheet
          const behind = [...foot.children];
          intro.remove();
          foot.replaceChildren();
          const cover = close => shell.cover(() => { add(body, intro); foot.replaceChildren(...behind); close(); });
          openSheet({ shell: { cover }, doc, body, opener: how, title: t('how'), content: [list, table], done: t('how.done') });
        });
        add(body, add(el('div', 'art'), rolePicture('mafia', 'disc')), intro);
        add(foot, button(screen, 'btn', t('start.button'), start),
          ...(again ? [button(screen, 'quiet', p('resume'), again)] : []), how);
      },
    });
  }

  function start() {
    over = false;
    state = createGame({ players: seats, onePhone: true }, random);
    draw = createDraw({ pack, buckets: QUESTIONS, ...(storage && { storage }), ...(seed !== undefined && { seed }) });
    lines = createLines({ game: pack.game, storage, seed });
    showScene('night', nightScene(), () => showScene('hide',
      // the mockup's four of six; four players are all four seats
      hidingScene([1, 4, 0, 2].map(at => faceName(seats[at] ?? seats[3]))), showDeal));
  }

  /* Frames 32 and 33: on after 3 seconds, or at once with a tap. */
  function showScene(key, art, next) {
    showTurn(t('title'), null, (body, foot, screen) => {
      const go = () => { if (shell.current === screen) next(); };
      add(body, labelled(drawn('div', 'scene', art), t(`art.${key}`)), head(t(`scene.${key}`)));
      body.addEventListener('click', go);
      add(foot, button(screen, 'quiet', t('scene.skip'), showDeal));
      // the scene waits while the phone is away and gets its full time again on return
      let run = 0;
      const arm = () => { const mine = ++run; screen.later(() => { if (mine === run) go(); }, SCENE_MS); };
      onVisibility(doc, shell, screen, hidden => { if (hidden) run++; else arm(); });
      arm();
    });
  }

  /* Frame 34. */
  function showDeal() {
    const [first] = seats;
    showTurn(t('title'), null, (body, foot, screen) => {
      body.className = 'body body--mid';
      add(body, labelled(drawn('div', 'art', dealArt(total)), t('art.deal', { cards: t(`cards.${total}`) })),
        head(t('deal.head'), t('deal.sub', { name: name(first) })));
      add(foot, button(screen, 'btn', receive(first), () => showRole(0)));
    });
  }

  /* The phone goes to the next person: frame 6, in the night colours at night. `news` is for everyone. */
  function showPass(title, seat, next, { news = '', ...place } = {}) {
    showTurn(title, seat, (body, foot, screen) => {
      body.className = 'body body--mid';
      const words = head(p('turn.head', { name: name(seat) }), p('turn.give'));
      if (news) add(words, el('p', '', news));
      add(body, drawn('div', 'art m-hide', prop('handover')), words);
      add(foot, button(screen, 'btn', receive(seat), next));
    }, place);
  }

  function roleCard(seat) {
    const role = state.roles[seat], picture = labelled(drawn('span', 'pm-role', roleArt(role, 172, 189)), t(`role.${role}`));
    if (role !== 'mafia') return card(picture, t(`role.${role}`), t(`role.${role}.text`));
    const partner = seats.find(other => other !== seat && state.roles[other] === 'mafia');
    return partner === undefined ? card(picture, t('role.mafia'), t('role.mafia.alone'))
      : card(picture, t('role.mafia'), t('role.mafia.text', { name: name(partner) }), face(faceName(partner), { width: 30 }));
  }

  /* Frames 35-39. As in hold.js: the card is built only while it is open and goes when the finger does. */
  function showRole(at) {
    const seat = seats[at];
    showTurn(t('title'), seat, (body, foot, screen) => {
      body.className = 'body body--mid';
      let held = null, isOpen = false, run = 0, seen = false;
      const live = () => !shell.disposed && shell.current === screen;
      const finish = () => {
        if (!live()) return;
        close();
        if (at + 1 < total) passRole(at + 1);
        else startNight();
      };
      const done = el('button', 'btn', p('hold.done'));
      done.type = 'button';
      // A second finger sends no click, so the press counts too.
      done.addEventListener('pointerdown', finish);
      done.addEventListener('click', finish);

      function close() {
        held = null;
        run++;
        if (!isOpen) return;
        isOpen = false;
        paintClosed();
        focusIfLost(doc, body.querySelector('button'));
      }
      function open() {
        if (!live() || isOpen) return false;
        isOpen = seen = true;
        body.replaceChildren(roleCard(seat));
        foot.replaceChildren(done);
        focusIfLost(doc, body.querySelector('h3'));
        return true;
      }
      function paintClosed() {
        const press = drawn('button', 'hold hold--card', cardArt);
        press.type = 'button';
        add(press, el('b', '', t('hold.press')));
        press.addEventListener('pointerdown', event => {
          if (event.button > 0 || held !== null) return;
          event.preventDefault();
          if (open()) held = event.pointerId;
        });
        press.addEventListener('keydown', event => {
          if (!HOLD_KEYS.includes(event.key) || held !== null) return;
          event.preventDefault();
          if (open()) held = event.key;
        });
        press.addEventListener('contextmenu', event => event.preventDefault());
        body.replaceChildren(press);
        const timed = button(screen, 'quiet', p('hold.timed'), () => {
          if (!open()) return;
          const mine = ++run;
          screen.later(() => { if (mine === run) close(); }, HOLD_OPEN_MS);
        });
        foot.replaceChildren(...(seen ? [done, timed] : [timed]));
      }

      // The pressed button leaves the screen on opening, so the release is heard on the page.
      const release = event => { if (held !== null && event.pointerId === held) close(); };
      const listeners = {
        pointerup: release,
        pointercancel: release,
        keyup: event => { if (held !== null && event.key === held) close(); },
        visibilitychange: () => close(),
      };
      for (const [type, fn] of Object.entries(listeners)) doc.addEventListener(type, fn);
      screen.onCleanup(() => {
        for (const [type, fn] of Object.entries(listeners)) doc.removeEventListener(type, fn);
      });
      paintClosed();
    }, { back: () => passRole(at) });
  }
  const passRole = at => showPass(t('title'), seats[at], () => showRole(at));

  const nightTitle = () => t(`night.${state.round}`);
  const isOut = seat => state.out.some(gone => gone.id === seat);

  function startNight() {
    taps = {};
    asked = {};
    passNight(0,state.round === 1 ? lines('first-night', pack.buckets['first-night'].items).text : '');
  }
  const passNight = (at, news, next = () => showPick(at)) => showPass(nightTitle(), seats[at], next, { news });

  /** What this person is asked tonight. */
  function askFor(seat) {
    if (isOut(seat)) return head(t('ask.out'), t('ask.out.sub'));
    const role = state.roles[seat], first = state.round === 1;
    if (role === 'detective') return head(t('ask.detective'));
    if (role === 'mafia') return head(t(first ? 'ask.mafia.first' : 'ask.mafia'));
    if (role === 'doctor' && !first) return head(t('ask.doctor'));
    if (!asked[seat]) {
      [asked[seat]] = draw.pick(1);
      draw.mark(asked[seat]);
    }
    return head(asked[seat].text);
  }

  /* Frames 40-42, 50, 51, 54. One tap on a name and the screen goes on. */
  function showPick(at) {
    const seat = seats[at], targets = nightTargets(state, seat), crowded = targets.length > 4;
    showTurn(nightTitle(), seat, (body, foot, screen) => {
      coverOnHide(doc, shell, screen, () => passNight(at));
      const art = el('div', 'art');
      if (isOut(seat)) art.innerHTML = face(faceName(seat), { width: 96 });
      else add(art, rolePicture(state.roles[seat], 'disc disc--s'));
      const ask = askFor(seat), note = noteIn(ask);
      add(body, art, ask, add(el('div', crowded ? 'names names--3' : 'names'),
        ...targets.map(to => nameButton(screen, to, crowded, () => {
          // only the person holding the phone reads why
          if (blocked(state, seat).includes(to)) return note(t(`blocked.${state.roles[seat]}`));
          taps[seat] = to;
          showPicked(at, to);
        }))));
    }, { back: () => passNight(at) });
  }

  /* Frame 43 for the detective, frame 44 for everyone else. The choice stays: Back never asks again. */
  function showPicked(at, to) {
    const seat = seats[at], checks = !isOut(seat) && state.roles[seat] === 'detective';
    showTurn(nightTitle(), seat, (body, foot, screen) => {
      coverOnHide(doc, shell, screen, () => passNight(at, '', () => showPicked(at, to)));
      body.className = 'body body--mid';
      const picture = drawn('span', '', face(faceName(to), { width: 120 }));
      add(body, checks
        ? card(picture, t(state.roles[to] === 'mafia' ? 'check.mafia' : 'check.clear'), t('check.text', { name: name(to) }))
        : card(picture, t('done.head'), t('done.text', { name: name(to) })));
      add(foot, button(screen, 'btn', p('hold.done'), () => (at + 1 < total ? passNight(at + 1) : endNight())));
    }, { back: () => passNight(at, '', () => showPicked(at, to)) });
  }

  function endNight() {
    openDay(kit, resolveNight(state, taps, random), {
      onNight(next) { state = next; startNight(); },
      onOver: done => { over = true; openMafiaEnd(kit, done, { ending, onOtherGame }); },
    });
  }

  const kit = { shell, pack, parts, t, p, seats, name, faceName, random, doc, el, drawn, add, labelled, head,
    button, countTag, nameButton, noteIn, showTurn, showPass, showStart: fresh, leave, line: (bucket, items) => lines(bucket, items) };

  /* From outside and from "once more" it is a new game. */
  function fresh() { resume = null; showStart(); }
  /** Opened again from the list: true when a paused game was still here. A finished one is not offered. */
  function reopen() {
    if (!resume || over) return false;
    showStart();
    return true;
  }

  showStart();
  return { showStart: fresh, reopen };
}
