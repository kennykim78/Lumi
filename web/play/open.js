/* Wire-in of the group play (job W). app.js imports this only when v2Play is on and the language is ko.
 * Owns the entry button's words and visibility, and one play screen over the room. Memory only. */
import { loadPlayPack } from './pack.js';
import { mountShell, ensurePlayStyles, loadAllSheets, useSheet, gameSheetInUse } from './shell.js';
import { openLobby, lobbyText } from './screens/lobby.js';
import { openBomb } from './screens/bomb.js';
import { openNunchi } from './screens/nunchi.js';
import { openGauge } from './screens/gauge.js';
import { openTogether } from './screens/together.js';
import { openMind } from './screens/mind.js';
import { openMafia } from './screens/mafia.js';
import { openIdealType } from './screens/ideal-type.js';
import { openSurpriseBox } from './screens/surprise-box.js';
import { computeBoard } from '../boardView.js';
import { openEnding } from './screens/ending.js';
import { buildEnding } from './ending.js';
import { toPartyRosterMembers } from '../ui/partyRoster.js';
import { loadEnginePack, loadFortunePack } from '../contentClient.js';
import { getLanguage, t } from '../i18nClient.js';
import { face, setRoomPlaces } from './art/base.js';
import { todayISO } from '../ui/birthField.js';
import { flag } from '../flags.js';
import { isSoundOn } from '../settingsStore.js';

const MIN_PLAYERS = 2;
/* How many games fill() builds; fewer on the list means a file is still missing. */
/* The two card files have no time limit of their own; after this the games run without the shared ending. */
const CARD_WAIT_MS = 8000;
/* The list does not wait longer than this for a sheet; a late one still applies when it arrives. */
const SHEET_WAIT_MS = 3000;
/* The list opens with what is here after this; a slower file joins it when it arrives. */
const PACK_WAIT_MS = 3000;
/* A game is there: the bomb alone, or the shared parts with any other game. */
const hasGame = ([packs]) => !!packs[1] || (!!packs[6] && [3, 4, 7, 9, 10, 11, 12].some(i => packs[i]));
const WORDS_RETRY_MS = [2000, 6000, 18000];

const within = (load, fallback, ms) => new Promise(resolve => {
  const timer = setTimeout(() => resolve(fallback), ms);
  load.then(resolve, () => resolve(fallback)).finally(() => clearTimeout(timer));
});

/** The waiting rooms' names, equal ones numbered: a secret must reach the right person. */
const seatNames = (members, hostId) => toPartyRosterMembers(members, hostId).map(({ name }) => name);

const seatedPeople = ({ members, hostId }) => seatNames(members, hostId)
  .map((name, i) => ({ id: members[i].id, name, birth: members[i].birth, birthHour: members[i].birthHour }));

const cardPacks = () => [
  within(loadEnginePack(getLanguage()), { chemistry: [] }, CARD_WAIT_MS),
  within(loadFortunePack(getLanguage()), { fragments: [] }, CARD_WAIT_MS),
];

/** The two seats the board ranks highest (players with a birthday only), or null. */
function bestPair(id, playing, board) {
  const known = playing.filter(p => /^\d{4}-\d{2}-\d{2}$/.test(p.birth ?? ''))
    .map(p => ({ id: p.id, nickname: p.name, birth: p.birth, ...(p.birthHour != null ? { birthHour: p.birthHour } : {}) }));
  const top = known.length > 1 ? computeBoard({ id, members: known }, board).ranking[0] : null;
  return top ? [top.aId, top.bId].map(memberId => playing.findIndex(p => p.id === memberId)) : null;
}

/** The shared ending of one game. Without cards to draw from, a game ends on its own page. */
function endingFor({ shell, id, playing, names, order, endingPack, parts, board, fortune, again }) {
  // An empty board must not be computed: it is cached.
  if (!endingPack || !parts || !board.chemistry.length || !fortune.fragments.length) return {};
  const data = buildEnding({ room: { id }, players: playing, date: todayISO(), packs: { board, fortune }, order });
  const shared = openEnding({ shell, pack: endingPack, parts, ending: data, auto: false, again: { run: again } });
  return {
    cards: shared.count,
    pairTitle: seat => lobbyText(endingPack)('person.title', { name: names[seat].name }),
    onNext: (seat, done, back) => shared.showCards(seat, { done, back }),
    paint: shared.paint,
    tieLine: shared.tieLine,
    bondLine: shared.bondLine,
    best: seat => data.people[seat].best?.seat ?? null,
    roles: data.people.map(person => person.role),
    pair: bestPair(id, playing, board),
  };
}

/**
 * A guest's way into the balloon the host started: the running page, over the room screen.
 * @param {object} options
 * @param {HTMLElement} options.slot the room screen
 * @param {{ id: string, members: object[], hostId?: string }} options.room
 * @param {string} options.memberId
 * @param {object} options.table from table.js, already holding the running game
 * @param {() => void} options.onExit
 * @param {() => boolean} options.wanted asked once the files are here
 * @returns {Promise<{ dispose: () => void } | null>} null when it could not be opened
 */
export async function joinBalloon({ slot, room, memberId, table, onExit, wanted }) {
  ensurePlayStyles();
  const [{ openBalloon }, words, pack, parts, endingPack, board, fortune] = await Promise.all([
    import('./screens/balloon.js'),
    loadPlayPack('lobby'), loadPlayPack('balloon'), loadPlayPack('parts'), loadPlayPack('ending'), ...cardPacks(),
    within(loadAllSheets(document), false, SHEET_WAIT_MS),
  ]);
  const { seats } = table.info();
  const people = seatedPeople(room);
  const playing = seats.map(seat => people.find(person => person.id === seat));
  const me = seats.indexOf(memberId);
  if (!words || !pack || !parts || me < 0 || playing.includes(undefined) || !slot.isConnected || !wanted()) return null;
  const names = playing.map(({ name }) => ({ name }));
  setRoomPlaces(playing.map(person => people.indexOf(person)));

  const beside = [...(slot.parentNode?.children ?? [])].filter(node => node !== slot && !node.hidden);
  beside.forEach(node => { node.hidden = true; });
  // Held by style: the room screen toggles `hidden` itself while it polls.
  const kept = [...slot.children].map(node => [node, node.style.display]);
  kept.forEach(([node]) => { node.style.display = 'none'; });
  const host = document.createElement('div');
  host.className = 'screen-bleed';
  slot.appendChild(host);
  const restore = () => {
    host.remove();
    beside.forEach(node => { node.hidden = false; });
    kept.forEach(([node, display]) => { node.style.display = display; });
  };
  const shell = mountShell({ host, backLabel: lobbyText(words)('back'), onExit: () => { restore(); onExit(); } });
  let game = null;
  const ending = endingFor({
    shell, id: room.id, playing, names, order: playing.map((_, i) => i), endingPack, parts, board, fortune,
    again: () => game.showStart(),
  });
  game = openBalloon({ shell, pack, parts, players: names, me, table, ending, guest: true });
  game.join();
  return { dispose() { shell.dispose(); restore(); } };
}

/**
 * @param {object} options
 * @param {HTMLElement} options.slot the room screen; the play is added to it
 * @param {() => { members: object[], hostId?: string }} options.room latest room snapshot
 * @param {object} options.flags v2Play* flags
 * @param {() => void} [options.onInvite]
 */
export function playEntry({ slot, room, flags, onInvite }) {
  let shell = null, shown = [], kept = [], opening = false, disposed = false, words = null;
  // A game is on from its start until the list is back; `ended` waits for that (the room expired).
  let running = false, ended = null;
  // Takes the room's current people into the list that is up (set by fill()).
  let follow = null;
  const players = () => seatNames(room().members, room().hostId).map(name => ({ name }));
  const seated = () => seatedPeople(room());
  const restore = () => {
    shown.forEach(node => { node.hidden = false; });
    kept.forEach(([node, display]) => { node.style.display = display; });
    kept = [];
    shown = [];
    shell = null;
  };

  const retrying = new WeakMap();
  // The server has no play file, or will not take this phone: not asked again in this room.
  let noPlay = false;

  /** Call on every room update: it touches the button, and the game list while that is up. */
  async function entry(button) {
    follow?.();
    words ??= await loadPlayPack('lobby');
    if (disposed) return;
    if (!words) return retry(button);
    button.textContent = lobbyText(words)('enter');
    button.hidden = players().length < MIN_PLAYERS;
  }

  /* The game board asks only once and reads the room no more, so a failed load is asked for again here,
   * at the last interval until it loads or the button is gone. One chain per button. */
  function retry(button) {
    const chain = retrying.get(button) ?? { at: 0, waiting: false };
    retrying.set(button, chain);
    if (chain.waiting) return;
    chain.waiting = true;
    setTimeout(() => {
      chain.waiting = false;
      if (!disposed && button.isConnected) entry(button);
    }, WORDS_RETRY_MS[Math.min(chain.at++, WORDS_RETRY_MS.length - 1)]);
  }

  /** @param {HTMLElement[]} cover nodes hidden while the play is up */
  async function open(cover, from) {
    if (disposed || opening || shell || players().length < MIN_PLAYERS) return;
    opening = true;
    ensurePlayStyles();
    // Not `disabled`: the button would lose focus, and leaving the play gives focus back to it.
    from.setAttribute('aria-busy', 'true');
    try {
      await start(cover, from);
    } finally {
      opening = false;
      from.removeAttribute('aria-busy');
    }
  }

  function load() {
    // Close-friend files are asked for only when that switch can be shown at all.
    const closePack = name => (flags.v2PlayClose ? loadPlayPack(`${name}.close`) : null);
    // Every sheet now, so a game opened after the network is gone still has its own.
    const sheets = within(loadAllSheets(document), false, SHEET_WAIT_MS);
    const packs = ['lobby', 'bomb', 'penalty', 'nunchi', 'gauge', 'ending', 'parts', 'together', 'together-screens', 'guess-my-mind', 'mafia', 'ideal-type', 'surprise-box'].map(name => loadPlayPack(name));
    const close = ['guess-my-mind', 'ideal-type', 'bomb'].map(closePack);
    const cards = cardPacks();
    const soon = (request, fallback) => request && within(request, fallback, PACK_WAIT_MS);
    return {
      early: Promise.all([
        Promise.all(packs.map(request => soon(request, null))),
        Promise.all(close.map(request => soon(request, null))),
        soon(cards[0], { chemistry: [] }),
        soon(cards[1], { fragments: [] }),
        sheets,
      ]),
      all: Promise.all([Promise.all(packs), Promise.all(close), ...cards, sheets]),
    };
  }

  async function start(cover, from) {
    const { early, all } = load();
    let loaded = await early;
    // Nothing to play yet: a failure page is only right once every file has answered.
    if (!hasGame(loaded)) loaded = await all;
    // `words` is the lobby pack; the entry button is hidden until it is here.
    if (disposed || !words || !from.isConnected) return;
    // The games and the ending count the same people by the same index; only the list takes newcomers in.
    const { id } = room();
    const people = seated();
    const list = people.map(({ name }) => ({ name }));
    // A play screen is the whole page: what stands beside the room (the resumed room's title and prompt) goes too.
    const beside = [...(slot.parentNode?.children ?? [])].filter(node => node !== slot);
    shown = [...cover, ...beside].filter(node => !node.hidden);
    shown.forEach(node => { node.hidden = true; });
    const host = document.createElement('div');
    host.className = 'screen-bleed';
    // The rest of the room screen (the offline banner) toggles `hidden` itself while polling, so it is held by style.
    kept = [...slot.children].map(node => [node, node.style.display]);
    kept.forEach(([node]) => { node.style.display = 'none'; });
    slot.appendChild(host);
    const current = shell = mountShell({
      host, backLabel: lobbyText(words)('back'),
      onExit: () => { host.remove(); restore(); running = false; if (ended) finish(); else from.focus(); },
    });
    current.onCleanup(() => host.remove());
    const arrive = fill(current, { id, people, list }, loaded);
    all.then(arrive);
  }

  /** No game could be loaded: say so and offer another try. Back returns to the room. */
  function showFailure(shell, table) {
    shell.show({
      title: lobbyText(words)('enter'),
      paint(body, foot, screen) {
        body.className = 'body body--mid';
        const [art, box, text, sub] = ['div', 'div', 'h3', 'p'].map(tag => document.createElement(tag));
        art.className = 'art';
        art.innerHTML = face('cloud', { width: 120 });
        box.className = 'h';
        text.textContent = lobbyText(words)('failed.head');
        sub.textContent = lobbyText(words)('failed.text');
        box.append(text, sub);
        body.append(art, box);
        const again = document.createElement('button');
        again.type = 'button';
        again.className = 'btn';
        again.textContent = t('offline.retry');
        again.addEventListener('click', async () => {
          again.disabled = true;
          const loaded = await load().all;
          if (shell.current === screen && !shell.disposed) fill(shell, table, loaded);
        });
        foot.append(again);
      },
    });
  }

  /** The list of games over the room, from whatever loaded. */
  function fill(current, { id, people, list }, loaded) {
    let lobbyPack, bombPack, penaltyPack, nunchiPack, gaugePack, endingPack, parts, togetherPack, togetherWords,
      mindPack, mafiaPack, idealPack, boxPack, mindClose, idealClose, bombClose, board, fortune;
    // A file that is already here is never replaced by the gap a slower or failed one leaves.
    const take = ([packs, close, nextBoard, nextFortune]) => {
      const keep = (next, old) => next.map((pack, i) => pack ?? old[i]);
      [lobbyPack, bombPack, penaltyPack, nunchiPack, gaugePack, endingPack, parts, togetherPack, togetherWords, mindPack, mafiaPack, idealPack, boxPack] =
        keep(packs, [lobbyPack, bombPack, penaltyPack, nunchiPack, gaugePack, endingPack, parts, togetherPack, togetherWords, mindPack, mafiaPack, idealPack, boxPack]);
      [mindClose, idealClose, bombClose] = keep(close, [mindClose, idealClose, bombClose]);
      if (!board?.chemistry.length) board = nextBoard;
      if (!fortune?.fragments.length) fortune = nextFortune;
    };
    take(loaded);
    let lobby = null;
    // The balloon (a phone each, over play.php): its files and what the server told when the list opened.
    let balloon = null, hostTable = null;
    current.onCleanup(() => hostTable?.stop());
    /* One instance per game while this play is up, so a paused game is not lost on the way through the list. */
    const kept = {};
    /* The bomb's sound switch outlives its instance, for as long as this play is up. */
    /* Until the switch is used, the settings row (approved page p4, sound and vibration) decides. */
    let bombMuted = null;
    /* The close-friend mode is one for the evening: turned off anywhere, it is off in every game after that,
     * and another game paused with those questions is not offered again. Turning it on stays where it was done. */
    const closeOff = from => {
      lobby.closeOff();
      for (const [name, last] of Object.entries(kept)) {
        if (name === from || !last.close) continue;
        last.game.discard?.();
        delete kept[name];
      }
    };
    /** Opens one game with the shared ending plugged into it. bySeat: the game's players are numbered by seat. */
    const play = (openGame, own, uses = [], bySeat = false) => setup => {
      loadAllSheets(document); // asks again for one that failed
      // The ids in seat order: the same numbers can mean other people after someone joined or left.
      const seating = (setup.order ?? people.map((_, i) => i)).map(i => people[i].id);
      const present = JSON.stringify(people.map(person => person.id));
      const keyOf = chosen => JSON.stringify([chosen.phones, seating, ...uses.map(option => chosen[option])]);
      const key = keyOf(setup);
      /* The game's own switch: its paused game stays its own under the lobby's new setting. */
      const onClose = on => {
        const mine = kept[openGame.name];
        mine.close = on;
        if (on) return;
        mine.key = keyOf({ ...setup, close: false });
        closeOff(openGame.name);
      };
      // Fewer seats than people ("who plays"): the game and its ending know only them, in the order picked.
      const some = setup.order && (bySeat || setup.order.length < people.length) ? setup.order : null;
      setRoomPlaces(some);
      const last = kept[openGame.name];
      if (last?.key === key && last.game.reopen()) {
        useSheet(last.sheet);
        running = true;
        return;
      }
      // After a join or a leave a paused round stays on offer on the new start page, with its own people.
      const earlier = last && last.present !== present ? last.game.handOff?.(() => game.showStart()) : null;
      const carried = !!earlier?.();
      if (!carried) last?.game.discard?.();
      // Copies: a paused round keeps its own people when someone joins the room.
      const playing = some ? some.map(i => people[i]) : [...people];
      const names = some ? some.map(i => list[i]) : [...list];
      const order = some ? some.map((_, i) => i) : setup.order;
      let game = null;
      const ending = endingFor({
        shell: current, id, playing, names, order, endingPack, parts, board, fortune, again: () => game.showStart(),
      });
      game = openGame({
        shell: current, players: names, order, flags, ending,
        onBack: lobby.showList, onOtherGame: lobby.showList, onClose, earlier, ...own(setup),
      });
      kept[openGame.name] = { key, present, game, sheet: gameSheetInUse(), close: (uses.includes('close') && setup.close) || (carried && last.close) };
      running = true;
    };
    const games = {};
    // A gathered page leads on to picking what to do, with the same people in the same seats.
    const decide = setup => (games.decide ? () => games.decide(setup) : null);
    /* The seat order: the running game's, else the picked people sorted by id. The host always has a seat. */
    const balloonOrder = setup => {
      const { hostId } = room();
      const ids = (setup.order ?? people.map((_, i) => i)).map(i => people[i].id);
      if (!ids.includes(hostId)) ids[ids.length - 1] = hostId;
      const live = hostTable?.info() ?? balloon.server;
      const running = live.running && live.seats.includes(hostId)
        && live.seats.every(seat => people.some(person => person.id === seat));
      return (running ? live.seats : ids.sort()).map(seat => people.findIndex(person => person.id === seat));
    };
    const addGames = () => {
      if (balloon && parts) {
        games.balloon ??= setup => {
          const order = balloonOrder(setup);
          play(balloon.openBalloon, setup => {
            const seats = order.map(i => people[i].id);
            hostTable?.stop();
            hostTable = balloon.table(() => seats);
            return { pack: balloon.pack, parts, me: seats.indexOf(room().hostId), table: hostTable, onDecide: decide(setup) };
          }, [], true)({ ...setup, order });
        };
      }
      if (bombPack) {
        games.bomb ??= play(openBomb, setup => ({
          pack: bombPack, parts, penaltyPack, close: setup.close, closePack: bombClose,
          muted: bombMuted ?? (flag('v2Sound') === true && !isSoundOn()), onMute: value => { bombMuted = value; },
        }), ['close']);
      }
      if (nunchiPack && parts) games.noticeCard ??= play(openNunchi, setup => ({ pack: nunchiPack, parts, onDecide: decide(setup) }));
      if (gaugePack && parts) games.mindGauge ??= play(openGauge, setup => ({ pack: gaugePack, parts, onDecide: decide(setup) }));
      if (togetherPack && togetherWords && parts) {
        games.decide ??= play(openTogether, () => ({ pack: togetherPack, words: togetherWords, parts }));
      }
      if (mindPack && parts) {
        games.mindMatch ??= play(openMind, setup => ({ pack: mindPack, parts, close: setup.close ? mindClose : null, mood: setup.mood, onDecide: decide(setup) }), ['mood', 'close']);
      }
      if (mafiaPack && parts) games.mafia ??= play(openMafia, () => ({ pack: mafiaPack, parts }));
      if (idealPack && parts) {
        games.idealType ??= play(openIdealType, setup => ({ pack: idealPack, parts, close: setup.close, closePack: idealClose }), ['close']);
      }
      if (boxPack && parts) {
        games.surpriseBox ??= play(openSurpriseBox, setup => ({ pack: boxPack, parts, onDecide: decide(setup) }));
      }
    };
    addGames();
    if (!Object.keys(games).length) {
      showFailure(current, { id, people, list });
      return;
    }
    /* Coming back to the list asks again for files that failed (loaded ones are kept); the list does not wait. */
    const lacking = () => [lobbyPack, bombPack, penaltyPack, nunchiPack, gaugePack, endingPack, parts, togetherPack, togetherWords,
      mindPack, mafiaPack, idealPack, boxPack, ...(flags.v2PlayClose ? [mindClose, idealClose, bombClose] : [])].some(pack => !pack)
      || !board.chemistry.length || !fortune.fragments.length;
    let asking = false;
    const askAgain = async () => {
      if (asking || !lacking()) return;
      asking = true;
      const { early, all } = load();
      arrive(await early);
      asking = false;
      all.then(arrive);
    };
    const arrive = next => {
      if (current.disposed) return;
      const had = Object.keys(games).length;
      take(next);
      addGames();
      if (Object.keys(games).length > had) lobby.refresh();
    };
    lobby = openLobby({ shell: current, pack: lobbyPack ?? words, players: list, games, flags, onInvite, onCloseOff: () => closeOff(),
      onReturn: () => { running = false; if (ended) finish(); else { follow(); askAgain(); } } });
    follow = () => {
      if (current.disposed || !lobby.listed()) return;
      const now = seated(), seat = new Map(now.map((person, i) => [person.id, i]));
      if (now.length < MIN_PLAYERS || (now.length === people.length && people.every((person, i) => now[i].id === person.id))) return;
      const at = people.map(person => seat.get(person.id) ?? -1);
      people.splice(0, people.length, ...now);
      list.splice(0, list.length, ...now.map(({ name }) => ({ name })));
      lobby.reseat(at);
    };
    follow();
    if (flags.v2PlayInvite) offerBalloon();
    return arrive;

    /* One question to play.php. Without an answer the list stays as it is. */
    async function offerBalloon() {
      const { hostId } = room();
      if (noPlay || !hostId) return;
      try {
        const { openTable, deviceKey } = await import('./table.js');
        const device = deviceKey(id);
        const open = (seats, more) => openTable({ roomId: id, memberId: hostId, key: device.key, seats, onAnswer: device.keep,
          onError: error => { if (error.status === 404) device.drop(); }, ...more });
        const probe = open(() => [], { poll: () => ({ stop() {} }) });
        await probe.sync();
        const [pack, screen] = await Promise.all([loadPlayPack('balloon'), import('./screens/balloon.js')]);
        if (!pack || current.disposed) return;
        balloon = { pack, openBalloon: screen.openBalloon, server: probe.info(), table: seats => open(seats) };
        addGames();
        lobby.refresh();
      } catch (error) {
        if (error.status >= 400 && error.status < 500 && error.status !== 429) noPlay = true;
      }
    }
  }

  function dispose() {
    disposed = true;
    shell?.dispose();
    restore();
  }

  function finish() {
    const then = ended;
    ended = null;
    dispose();
    then();
  }
  /** The room is gone: `then` runs now, or once the running game has been left. */
  function end(then) {
    if (disposed) return;
    ended = then;
    if (!shell || !running) finish();
  }

  return { entry, open, dispose, end };
}
