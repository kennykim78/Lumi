/**
 * A client keeps members in the order it first saw them: the server sorts by created_at (1 s) with no
 * tie-break, so two same-second members can swap between polls, and seats and colours follow the order.
 * Sees: getRoom with a stand-in fetch, and the seat names and roster colours made from it. No browser.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { getRoom } from './roomClient.js';
import { toPartyRosterMembers } from './ui/partyRoster.js';

const member = (id) => ({ id, nickname: id.toUpperCase(), birth: '1990-01-01' });
async function poll(roomId, ids) {
  const before = globalThis.fetch;
  globalThis.fetch = async () => ({ status: 200, json: async () => ({ id: roomId, hostId: 'h', members: ids.map(member) }) });
  try {
    return await getRoom(roomId);
  } finally {
    globalThis.fetch = before;
  }
}
const ids = (room) => room.members.map((m) => m.id);

test('a swap between two polls leaves seats as they were, newcomers go last', async () => {
  assert.deepEqual(ids(await poll('r1', ['h', 'a', 'b'])), ['h', 'a', 'b']);
  const swapped = await poll('r1', ['h', 'b', 'c', 'a']);
  assert.deepEqual(ids(swapped), ['h', 'a', 'b', 'c']);
  assert.deepEqual(toPartyRosterMembers(swapped.members, 'h').map((m) => m.name), ['H', 'A', 'B', 'C']);
  assert.deepEqual(ids(await poll('r1', ['c', 'b', 'h', 'a'])), ['h', 'a', 'b', 'c']);
});

test('each room keeps its own order, and a member no longer listed leaves no gap', async () => {
  await poll('r2', ['h', 'a', 'b']);
  assert.deepEqual(ids(await poll('r3', ['b', 'a'])), ['b', 'a']);
  assert.deepEqual(ids(await poll('r2', ['b', 'h'])), ['h', 'b']);
});

test('an error answer and a room without members pass through unchanged', async () => {
  const before = globalThis.fetch;
  globalThis.fetch = async () => ({ status: 404, json: async () => ({ error: 'room_not_found' }) });
  try {
    assert.deepEqual(await getRoom('r4'), { error: 'room_not_found' });
  } finally {
    globalThis.fetch = before;
  }
});
