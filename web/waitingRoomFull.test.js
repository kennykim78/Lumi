import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { joinWaitingHtml } from './screens/join-waiting.js';
import { roomWaitingHtml } from './screens/room-waiting.js';

const cap = Number(/const\s+PARTY_MAX_MEMBERS\s*=\s*(\d+)/.exec(readFileSync(new URL('../api/room.php', import.meta.url), 'utf8'))[1]);
const people = (n) => Array.from({ length: n }, (_, i) => ({ name: 'p' + i, isHost: i === 0 }));
const open = (html) => html.includes('data-role="waitingRow"');

test('a full room has no open seat in either waiting room; one short of full has one', () => {
  for (const html of [(n) => joinWaitingHtml({ members: people(n) }), (n) => roomWaitingHtml({ members: people(n), code: '123456' })]) {
    assert.equal(open(html(cap - 1)), true);
    assert.equal(open(html(cap)), false);
  }
});
