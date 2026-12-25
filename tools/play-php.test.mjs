/**
 * api/play.php against the play contract of the mock (tools/mock-api.mjs): reply keys, round keys, error codes, caps.
 * Sees the PHP source text and the mock running. Does not run PHP or a database — that is the manual check
 * tools/real-php-play.mjs.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import { handleMockApi } from './mock-api.mjs';
import { SHORT_SECS } from '../web/play/rules/balloon-log.js';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const php = read('api/play.php');
const mock = read('tools/mock-api.mjs');
const mockPlay = mock.slice(mock.indexOf('─  play.php  ─'), mock.indexOf('export async function handleMockApi'));
const sorted = list => [...new Set(list)].sort();
const part = (src, from, to) => {
  const a = src.indexOf(from), b = src.indexOf(to, a + from.length);
  assert.ok(a >= 0 && b > a, `not found in the source: ${from}`);
  return src.slice(a, b);
};

async function call(file, body, action = '') {
  let status = 0;
  let payload = null;
  const res = { writeHead(s) { status = s; return res; }, setHeader() {}, end(s) { payload = JSON.parse(s || '{}'); } };
  const req = Readable.from([Buffer.from(JSON.stringify(body))]);
  req.method = 'POST';
  await handleMockApi(req, res, new URL(`http://x/api/${file}?action=${action}`));
  return { status, body: payload };
}

test('PHP and the mock reply with the same keys, before a game, in an open round and in a closed one', async () => {
  const view = part(php, 'function play_view(', '\nfunction ');
  const literals = [...view.matchAll(/return \[([\s\S]*?)\];/g)].map(m => sorted([...m[1].matchAll(/'(\w+)' =>/g)].map(k => k[1])));
  assert.equal(literals.length, 2, 'play_view has two replies');

  const made = (await call('room.php', { birth: '1990-11-03', nickname: 'a', kind: 'party' }, 'create')).body;
  const a = (await call('room.php', { roomId: made.roomId }, 'get')).body.hostId;
  const b = (await call('room.php', { roomId: made.roomId, birth: '1991-01-01', nickname: 'b' }, 'join')).body.memberId;
  const phone = (id, extra = {}) => call('play.php', { roomId: made.roomId, memberId: id, key: (id === a ? 'a' : 'b').repeat(32), game: 1, since: 0, ...extra });
  const none = (await phone(a)).body;
  const open = (await phone(a, { start: { seats: [a, b], rules: 1 } })).body;
  await phone(a, { open: { n: 0, wait: [0, 1], need: 2, secs: 60 }, move: { n: 0, value: 'go' } });
  const done = (await phone(b, { move: { n: 0, value: 'go' } })).body;
  for (const reply of [none, open, done]) for (const keys of literals) assert.deepEqual(sorted(Object.keys(reply)), keys);

  const pushed = part(php, "$play['rounds'][] = [", '];');
  const closed = part(php, 'function play_closed(', 'return $round;');
  const phpRound = sorted([
    ...[...pushed.matchAll(/'(\w+)' =>/g)].map(m => m[1]),
    ...[...closed.matchAll(/\$round\['(\w+)'\] = /g)].map(m => m[1]),
  ].filter(key => !closed.includes(`unset($round['${key}'])`)));
  assert.deepEqual(phpRound, sorted(Object.keys(done.rounds[0])));
});

test('PHP refuses with the same statuses and codes as the mock', () => {
  const mockPairs = [
    ...[...mockPlay.matchAll(/return \[(\d{3}), '(\w+)'\]/g)].map(m => `${m[1]} ${m[2]}`),
    ...[...mockPlay.matchAll(/send\(res, (\d{3}), \{ error: '(\w+)' \}\)/g)].map(m => `${m[1]} ${m[2]}`),
  ];
  const phpPairs = [
    ...[...php.matchAll(/return \[(\d{3}), '(\w+)'\]/g)].map(m => `${m[1]} ${m[2]}`),
    ...[...php.matchAll(/return \[(\d{3}), \['error' => '(\w+)'\]\]/g)].map(m => `${m[1]} ${m[2]}`),
    ...[...php.matchAll(/json_out\(\['error' => '(\w+)'\], (\d{3})\)/g)].map(m => `${m[2]} ${m[1]}`),
  ].filter(pair => pair !== '404 not_found'); // PHP only: a database without the two columns
  assert.ok(mockPairs.length > 8, 'nothing read from the mock');
  assert.deepEqual(sorted(phpPairs), sorted(mockPairs));
});

test('the caps are the same and the key is stored only as a hash', () => {
  for (const name of ['PLAY_BODY_MAX', 'PLAY_ROUNDS_MAX', 'PLAY_POLL_MS']) {
    const theirs = mockPlay.match(new RegExp(`\\b${name} = (\\d+)`));
    const ours = php.match(new RegExp(`const ${name} = (\\d+);`));
    assert.ok(theirs && ours, name);
    assert.equal(ours[1], theirs[1], name);
  }
  assert.match(php, /hash\('sha256', \$key\)/);
  assert.doesNotMatch(php, /error_log/);
  assert.doesNotMatch(php, /\btime\(\)|microtime|strtotime|new DateTime/, 'deadlines use the database clock');
});

test('the shortest round is the shortest the client opens, on PHP and on the mock', () => {
  assert.match(php, new RegExp(`play_int\\(\\$in->open->secs \\?\\? null, ${SHORT_SECS}, 60\\)`));
  assert.match(mockPlay, new RegExp(`isInt\\(secs, ${SHORT_SECS}, 60\\)`));
});
