/* A guest of the party room (frame 167) goes into the balloon the host started, with no tap.
 * join.js imports this only when v2Play and v2PlayInvite are on and the language is ko. */
import { openTable, deviceKey } from './table.js';

const RETRY_MS = 5000;

/**
 * @param {object} options
 * @param {HTMLElement} options.slot the room screen; the game is added over it
 * @param {string} options.memberId
 * @param {() => { id: string, members: object[], hostId?: string }} options.room latest room snapshot
 * @param {() => Promise<object>} options.reload reads the room again
 * @returns {{ inGame: () => boolean, stop: () => void }}
 */
export function watchBalloon({ slot, memberId, room, reload }) {
  let table = null, view = null, opening = false, stopped = false;
  let left = 0; // the game this phone went back from: it does not pull the guest in again
  let retry = null; // at most one waits, however many calls of enter() failed

  function listen() {
    const { id } = room();
    const device = deviceKey(id);
    const mine = table = openTable({
      roomId: id, memberId, key: device.key, onAnswer: device.keep,
      seats: () => mine.info().seats,
      // No play file, or this phone may not play: asking again cannot help.
      onError: ({ status }) => {
        if (status === 404) device.drop();
        if (status >= 400 && status < 500 && status !== 429) mine.stop();
      },
    });
    mine.subscribe(enter);
  }

  /* A file or the room that does not load leaves the room screen as it is; tried again a little later. */
  function enter() {
    check().catch(() => {
      if (!stopped) retry ??= setTimeout(() => { retry = null; enter(); }, RETRY_MS);
    });
  }

  async function check() {
    const { game, seat, seats, running } = table.info();
    if (stopped || opening || view || !running || seat < 0 || game === left) return;
    opening = true;
    table.fresh();
    try {
      let now = room();
      if (!seats.every(one => now.members.some(member => member.id === one))) now = await reload();
      const { joinBalloon } = await import('./open.js');
      view = await joinBalloon({
        slot, room: now, memberId, table, wanted: () => !stopped,
        // A new table: it reads the game from the start and keeps nothing of the one just left.
        onExit: () => { view = null; left = table.info().game; table.stop(); if (!stopped) listen(); },
      });
    } finally {
      opening = false;
    }
  }

  listen();
  return {
    inGame: () => !!view,
    stop() {
      stopped = true;
      clearTimeout(retry);
      table.stop();
      view?.dispose();
      view = null;
    },
  };
}
