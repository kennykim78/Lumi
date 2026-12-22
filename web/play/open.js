/* Wire-in of the group play (job W). app.js imports this only when v2Play is on and the language is ko.
 * Owns the entry button's words and visibility, and one play screen over the room. Memory only. */
import { loadPlayPack } from './pack.js';
import { mountShell } from './shell.js';
import { openLobby, lobbyText } from './screens/lobby.js';
import { openBomb } from './screens/bomb.js';
import { toPartyRosterMembers } from '../ui/partyRoster.js';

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
    const [lobbyPack, bombPack, penaltyPack] = await Promise.all(['lobby', 'bomb', 'penalty'].map(name => loadPlayPack(name)));
    opening = false;
    // A pack that did not load leaves the room as it is; the next tap tries again.
    if (disposed || !lobbyPack || !bombPack || !from.isConnected) return;
    const list = players();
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
    const bomb = setup => openBomb({
      shell: current, pack: bombPack, penaltyPack, players: list, order: setup.order, close: setup.close, flags,
      onBack: lobby.showList, onOtherGame: lobby.showList,
    });
    lobby = openLobby({ shell: current, pack: lobbyPack, players: list, games: { bomb }, flags, onInvite });
  }

  function dispose() {
    disposed = true;
    shell?.dispose();
    restore();
  }

  return { entry, open, dispose };
}
