/* Wire-in of the group play (job W). app.js imports this only when v2Play is on and the language is ko.
 * Owns the entry button's words and visibility, and one play screen over the room. Memory only. */
import { loadPlayPack } from './pack.js';
import { mountShell } from './shell.js';
import { openLobby, lobbyText } from './screens/lobby.js';
import { openBomb } from './screens/bomb.js';
import { openNunchi } from './screens/nunchi.js';
import { openGauge } from './screens/gauge.js';
import { openTogether } from './screens/together.js';
import { openMind } from './screens/mind.js';
import { computeBoard } from '../boardView.js';
import { openEnding } from './screens/ending.js';
import { buildEnding } from './ending.js';
import { toPartyRosterMembers } from '../ui/partyRoster.js';
import { loadEnginePack, loadFortunePack } from '../contentClient.js';
import { getLanguage } from '../i18nClient.js';
import { todayISO } from '../ui/birthField.js';

const MIN_PLAYERS = 2;

/**
 * @param {object} options
 * @param {HTMLElement} options.slot the room screen; the play is added to it
 * @param {() => { members: object[], hostId?: string }} options.room latest room snapshot
 * @param {object} options.flags v2Play* flags
 * @param {() => void} [options.onInvite]
 */
export function playEntry({ slot, room, flags, onInvite }) {
  let shell = null, shown = [], opening = false, disposed = false, words = null;
  const players = () => toPartyRosterMembers(room().members, room().hostId).map(({ name }) => ({ name }));
  const restore = () => {
    shown.forEach(node => { node.hidden = false; });
    shown = [];
    shell = null;
  };

  /** Call on every room update: it touches the button only. */
  async function entry(button) {
    words ??= await loadPlayPack('lobby');
    if (disposed) return;
    if (!words) return;
    button.textContent = lobbyText(words)('enter');
    button.hidden = players().length < MIN_PLAYERS;
  }

  /** @param {HTMLElement[]} cover nodes hidden while the play is up */
  async function open(cover, from) {
    if (disposed || opening || shell || players().length < MIN_PLAYERS) return;
    opening = true;
    const [[lobbyPack, bombPack, penaltyPack, nunchiPack, gaugePack, endingPack, parts, togetherPack, togetherWords, mindPack], board, fortune] = await Promise.all([
      Promise.all(['lobby', 'bomb', 'penalty', 'nunchi', 'gauge', 'ending', 'parts', 'together', 'together-screens', 'guess-my-mind'].map(name => loadPlayPack(name))),
      loadEnginePack(getLanguage()),
      loadFortunePack(getLanguage()),
    ]);
    opening = false;
    // A pack that did not load leaves the room as it is; the next tap tries again.
    if (disposed || !lobbyPack || !bombPack || !from.isConnected) return;
    // Who plays is fixed here: the games and the ending count the same people by the same index.
    const { id, members, hostId } = room();
    const people = toPartyRosterMembers(members, hostId)
      .map(({ name }, i) => ({ id: members[i].id, name, birth: members[i].birth, birthHour: members[i].birthHour }));
    const list = people.map(({ name }) => ({ name }));
    // Without cards to draw from, a game ends on its own page. An empty board must not be computed: it is cached.
    const canEnd = !!endingPack && !!parts && board.chemistry.length > 0 && fortune.fragments.length > 0;
    shown = cover.filter(node => !node.hidden);
    shown.forEach(node => { node.hidden = true; });
    const host = document.createElement('div');
    host.className = 'screen-bleed';
    slot.appendChild(host);
    const current = shell = mountShell({
      host, backLabel: lobbyText(lobbyPack)('back'),
      onExit: () => { host.remove(); restore(); from.focus(); },
    });
    current.onCleanup(() => host.remove());
    let lobby = null;
    /** The two seats the board ranks highest (players with a birthday only), or null. */
    const bestPair = () => {
      const known = people.filter(p => /^\d{4}-\d{2}-\d{2}$/.test(p.birth ?? ''))
        .map(p => ({ id: p.id, nickname: p.name, birth: p.birth, ...(p.birthHour != null ? { birthHour: p.birthHour } : {}) }));
      const top = known.length > 1 ? computeBoard({ id, members: known }, board).ranking[0] : null;
      return top ? [top.aId, top.bId].map(memberId => people.findIndex(p => p.id === memberId)) : null;
    };
    /** Opens one game with the shared ending plugged into it. */
    const play = (openGame, own) => setup => {
      let game = null, ending = {};
      if (canEnd) {
        const data = buildEnding({ room: { id }, players: people, date: todayISO(), packs: { board, fortune }, order: setup.order });
        const shared = openEnding({
          shell: current, pack: endingPack, parts, ending: data, auto: false, again: { run: () => game.showStart() },
        });
        ending = {
          cards: shared.count,
          pairTitle: seat => lobbyText(endingPack)('person.title', { name: list[seat].name }),
          onNext: (seat, done, back) => shared.showCards(seat, { done, back }),
          paint: shared.paint,
          best: seat => data.people[seat].best?.seat ?? null,
          roles: data.people.map(person => person.role),
          pair: bestPair(),
        };
      }
      game = openGame({
        shell: current, players: list, order: setup.order, flags, ending,
        onBack: lobby.showList, onOtherGame: lobby.showList, ...own(setup),
      });
    };
    const games = { bomb: play(openBomb, setup => ({ pack: bombPack, penaltyPack, close: setup.close })) };
    if (nunchiPack && parts) games.noticeCard = play(openNunchi, () => ({ pack: nunchiPack, parts }));
    if (gaugePack && parts) games.mindGauge = play(openGauge, () => ({ pack: gaugePack, parts }));
    if (togetherPack && togetherWords && parts) {
      games.decide = play(openTogether, () => ({ pack: togetherPack, words: togetherWords, parts }));
    }
    if (mindPack && parts) {
      // The gathered page leads on to picking what to do, with the same people in the same seats.
      games.mindMatch = play(openMind, setup => ({
        pack: mindPack, parts, onDecide: games.decide ? () => games.decide(setup) : null,
      }));
    }
    lobby = openLobby({ shell: current, pack: lobbyPack, players: list, games, flags, onInvite });
  }

  function dispose() {
    disposed = true;
    shell?.dispose();
    restore();
  }

  return { entry, open, dispose };
}
