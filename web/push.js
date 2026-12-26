// Push messages of the Android app (flag v2Push). The app's shim gives window.YeonaPush; a browser has none and
// nothing happens. Called right after a room is made or an invite link is issued, so the permission question of the
// phone comes at that moment and never at first start. The app asks once; after a refusal token() only rejects.
// `place` tells the app which page a tap on the message opens, and for how many hours; it stays on the phone.
// The page does not keep the token. Every failure is silent: the room and the link work without it.
import { apiUrl } from './apiBase.js';
import { flag } from './flags.js';
import { getRoom } from './roomClient.js';

const TIMEOUT_MS = 18000;
const ROOM_HOURS = 6;
const INVITE_HOURS = 24 * 30;

async function register(place, target) {
  if (!flag('v2Push') || typeof globalThis.YeonaPush?.token !== 'function') return false;
  try {
    const token = await globalThis.YeonaPush.token(place);
    if (typeof token !== 'string' || !token) return false;
    const { seat, ...body } = await target();
    const res = await fetch(apiUrl('../api/push.php', import.meta.url), {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, token }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.ok) seat?.keep(); else if (res.status === 404) seat?.drop();
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * The host of a room hears that a friend came in or picked a card. create does not answer the member id, get does.
 * Without a route (a room that has no page of its own) a tap only opens the app.
 */
export function pushForRoom(roomId, route) {
  return register(route ? { about: roomId, route, hours: ROOM_HOURS } : undefined, async () => {
    const { hostId } = await getRoom(roomId);
    if (!hostId) throw new Error('no_host');
    const { deviceKey } = await import('./play/table.js'); // brings the game rules, so not at start-up
    const seat = deviceKey(roomId);
    return { roomId, memberId: hostId, key: seat.key, seat };
  });
}

/** The sender of an invite hears that the friend entered a birthday. */
export function pushForPerson(ownerId, personId) {
  const route = `#/people/${encodeURIComponent(personId)}`;
  return register({ about: personId, route, hours: INVITE_HOURS }, async () => ({ ownerId, personId }));
}

/**
 * "Delete my data": the phone gives its token back to Google, so no message arrives for what was deleted here. The
 * server drops the dead token at its next try. Not behind the flag: a token may be left from before.
 */
export function pushForget() {
  if (typeof globalThis.YeonaPush?.forget !== 'function') return;
  globalThis.YeonaPush.forget().catch(() => {});
}
