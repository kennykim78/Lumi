import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FRIEND_KINDS, TALK_LEVELS, GUESS, friendRules, friendScore, friendSet, diceFaces, friendKey, throwDice, restoreFriend, friendPackReady } from './friendTalk.js';
import { judgePair } from '../engine/judge.js';
import { pairScore } from '../engine/relation-judgment.js';
import { toBand } from '../engine/score.js';
import { hashSeed, rng } from '../engine/seed.js';
import { loadFriendTalkPack, _resetV2Cache } from './v2Pack.js';
import { inspect, loadBaseline } from '../tools/copy-plain.mjs';

const pack = JSON.parse(readFileSync(new URL('../content/ko/_talk/friend-talk.json', import.meta.url), 'utf8'));
const paired = judgePair({ birth: '1990-05-17', hour: 10 }, { birth: '1985-12-24' }, '2026-12-21', null);

test('all answers select pack keys without changing score, bands or traces', () => {
  const original = structuredClone(paired), expected = Math.round(pairScore(paired.relation).value);
  for (const kind of [...FRIEND_KINDS, null]) for (const talk of [...TALK_LEVELS, null]) for (const guess of [...GUESS, null]) {
    const model = friendRules({ kind, talk, guess }, paired);
    assert.deepEqual(friendScore(paired), { value: expected, band: toBand(expected) });
    for (const key of ['meaning', 'guess', 'talkLine', 'faceWhy', 'guessReply']) if (model[key]) assert.equal(typeof pack[model[key]], 'string', model[key]);
    assert.deepEqual(model.order, guess !== 'no' && talk > 2 ? ['aToB', 'bToA'] : ['bToA', 'aToB']);
    assert.equal(model.guess, `guess.${paired.relation.directional.aToB.band}`);
    assert.equal(diceFaces(kind, paired).length, 6);
    for (const key of diceFaces(kind, paired)) assert.ok(pack[key]);
  }
  assert.deepEqual(paired, original);
});
test('score rounds, clamps and preserves null; missing score uses the weaker direction band', () => {
  const fake = (count, value) => ({ relation: { natal: { aToB: { count, total: 8 }, bToA: { count, total: 8 } }, directional: { aToB: { value, band: 'good' }, bToA: { value, band: 'good' } } } });
  assert.equal(friendScore(fake(100, 10)).value, 100);
  assert.equal(friendScore(fake(-100, -100)).value, 0);
  assert.equal(friendScore(fake(3, 1)).value, 50);
  const partial = structuredClone(paired); partial.relation.natal.aToB = null;
  const d = partial.relation.directional;
  assert.deepEqual(friendScore(partial), { value: null, band: d.aToB.value <= d.bToA.value ? d.aToB.band : d.bToA.band });
  partial.relation.directional = { aToB: null, bToA: null };
  assert.deepEqual(friendScore(partial), { value: null, band: null });
  assert.equal(friendRules({}, partial).guess, 'guess.unknown');
});
test('dice use only the new pair/day namespace; restore drops invalid or private data', () => {
  const random = rng(hashSeed('friendDice:pair:2026-12-21'));
  assert.deepEqual(throwDice('pair', '2026-12-21'), [Math.floor(random() * 6), Math.floor(random() * 6)]);
  const outputs = new Set();
  for (let day = 1; day <= 28; day++) { const dice = throwDice('pair', `2026-12-${day}`); outputs.add(dice.join(',')); assert.ok(dice.every(n => n >= 0 && n <= 5)); }
  assert.ok(outputs.size > 10);
  const bad = restoreFriend({ step: 'keep', kind: 'bad', talk: '2', guess: true, dice: [6, -1], keep: 3, msg: 9, name: 'private' });
  assert.deepEqual(bad, { step: 'dice', kind: null, talk: null, guess: null, dice: null, keep: null, msg: null });
  const saved = { step: 'result', kind: 'new', talk: 0, guess: 'no', dice: [0, 5], keep: 1, msg: 0 };
  const restored = restoreFriend(saved); restored.dice[0] = 3; assert.equal(saved.dice[0], 0);
});
test('wording sets take turns by day; six dice jobs are stable for one day and pair and change across days', () => {
  assert.notEqual(friendSet('2026-12-21'), friendSet('2026-12-22'));
  assert.equal(friendSet('2026-12-31'), friendSet('2027-01-02'));
  const old = ['kind.new.face1', 'face.1', 'face.2', 'face.3', 'face.4', 'face.5'];
  assert.deepEqual(diceFaces('new', paired), old);
  const seen = new Set();
  for (let day = 1; day <= 28; day++) {
    const daily = { pairId: 'pair', when: `2026-12-${String(day).padStart(2, '0')}` };
    const faces = diceFaces('new', paired, daily);
    assert.deepEqual(diceFaces('new', paired, daily), faces);
    assert.equal(new Set(faces).size, 6); assert.equal(faces[0], friendKey('kind.new.face1', daily.when));
    for (const key of faces) { assert.ok(pack[key], key); seen.add(key); }
  }
  assert.equal(seen.size, 42);
  assert.equal(restoreFriend({ set: 'b' }).set, 'b');
  assert.equal('set' in restoreFriend({ set: 'z' }), false);
  for (const key of Object.keys(pack).filter(key => key.startsWith('b.') && !key.startsWith('b.answer.'))) {
    assert.notEqual(pack[key], pack[key.slice(2)], key);
  }
});
test('Korean pack is plain polite copy; name and score slots have no fixed particles', () => {
  assert.equal(friendPackReady(pack), true);
  const today = (from, to, step) => friendRules({}, { relation: { flowStep: { from, to, step }, directional: {}, natal: {}, current: {}, why: {} } }).today;
  assert.deepEqual([today('neutral', 'smooth', 1), today('good', 'good', 1), today('smooth', 'smooth', 0), today('neutral', 'caution', -1)],
    ['today.up', 'today.even', 'today.even', 'today.down']);
  for (const key of Object.keys(pack)) assert.equal(friendPackReady({ ...pack, [key]: null }), false, key);
  for (const [key, sentence] of Object.entries(pack)) {
    // Short labels in the approved mocks: bar title, slider ends, the fold title and the five element names.
    const label = key === 'title' || key === 'fold.more' || /^(end|element)\./.test(key);
    assert.deepEqual(inspect(sentence, label ? 'label' : 'sentence',loadBaseline().lexicon), [], key);
    assert.doesNotMatch(sentence, /\}(?:은|는|이|가|을|를|과|와)|·/);
  }
  for (const name of ['민수', '지훈', 'Alex', '7', '<img>']) for (const index of [0, 1, 2]) {
    assert.ok(pack[`msg.${index}`].replace('{name}', name).startsWith(`${name}, `));
  }
});
test('friend pack caches each locale, failed load retries without private URL fields', async () => {
  _resetV2Cache(); const original = globalThis.fetch, calls = [];
  try {
    globalThis.fetch = async url => { calls.push(String(url)); return { ok: false }; };
    assert.equal(await loadFriendTalkPack('ko'), null);
    globalThis.fetch = async url => { calls.push(String(url)); return { ok: true, json: async () => JSON.parse(readFileSync(url, 'utf8')) }; };
    const vi = await loadFriendTalkPack('vi');
    assert.equal(friendPackReady(vi), true); assert.notDeepEqual(vi, pack);
    assert.doesNotMatch(JSON.stringify(vi), /\p{Script=Hangul}/u);
    // Both languages also read the result chart words (mock 2026-12-23-2200_result-friend).
    const words = JSON.parse(readFileSync(new URL('../content/ko/_talk/friend-result.json', import.meta.url), 'utf8'));
    assert.deepEqual(await loadFriendTalkPack('ko'), { ...words, ...pack }); assert.deepEqual(await loadFriendTalkPack('vi'), vi);
    assert.equal(calls.length, 6);
    assert.ok(calls[2].endsWith('/content/vi/_talk/friend-talk.json'));
    assert.ok(calls[3].endsWith('/content/vi/_talk/friend-result.json'));
    assert.ok(calls[4].endsWith('/content/ko/_talk/friend-talk.json'));
    assert.ok(calls[5].endsWith('/content/ko/_talk/friend-result.json'));
    assert.ok(calls.every(url => !new URL(url).search));
  } finally { globalThis.fetch = original; _resetV2Cache(); }
});